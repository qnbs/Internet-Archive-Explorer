import { z } from 'zod';
import type { OpenRouterExchange, OpenRouterSignInReturn } from '@/types/openRouter';
import { getOAuthRedirectUri } from '@/utils/oauthUrl';
import { AiError } from '../errors';

const ATTEMPT_KEY = 'iae-openrouter-sign-in';
const CLAIMS_KEY = 'iae-openrouter-sign-in-claims';
const MAX_AGE_MS = 5 * 60 * 1000;
const CALLBACK_PARAM = 'openrouter_callback';
const STATE_PREFIX = 'iae-openrouter-';
const CALLBACK_FIELDS = [CALLBACK_PARAM, 'code', 'state', 'error', 'error_description'] as const;
const nonce = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const timestamp = z.number().int().nonnegative();
const signInState = z.string().regex(/^iae-openrouter-[A-Za-z0-9_-]{43}$/);
const attemptSchema = z.object({
  verifier: nonce,
  state: signInState,
  callback: z.url(),
  returnTo: z.url(),
  startedAt: timestamp,
});
type Attempt = z.infer<typeof attemptSchema>;
const claimsSchema = z.record(nonce, timestamp);

function base64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function randomText() {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

async function sha256(value: string) {
  return base64Url(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))),
  );
}

function withoutCallbackFields(url: URL) {
  const cleaned = new URL(url);
  for (const field of CALLBACK_FIELDS) cleaned.searchParams.delete(field);
  return cleaned;
}

function callbackUrl() {
  const callback = new URL(getOAuthRedirectUri());
  callback.searchParams.set(CALLBACK_PARAM, '1');
  return callback;
}

function matchesAppPath(url: URL, callback: URL) {
  return url.origin === callback.origin && url.pathname === callback.pathname;
}

function isFresh(startedAt: number, now = Date.now()) {
  const age = now - startedAt;
  return age >= 0 && age < MAX_AGE_MS;
}

export function discardOpenRouterAttempt() {
  try {
    window.sessionStorage.removeItem(ATTEMPT_KEY);
  } catch {
    // Sign-in is unavailable if the browser blocks tab storage.
  }
}

export function canSignInWithOpenRouter() {
  const { protocol } = window.location;
  return (
    window.isSecureContext && !!navigator.locks && (protocol === 'https:' || protocol === 'http:')
  );
}

export async function prepareOpenRouterSignIn(signal: AbortSignal) {
  if (!canSignInWithOpenRouter()) throw new AiError('UNAVAILABLE');
  const callback = callbackUrl();
  const returnTo = withoutCallbackFields(new URL(window.location.href));
  if (!matchesAppPath(returnTo, callback)) {
    throw new AiError('UNAVAILABLE');
  }
  const startedAt = Date.now();
  const verifier = randomText();
  const state = STATE_PREFIX + randomText();
  const challenge = await sha256(verifier);
  if (signal.aborted) throw new AiError('CANCELLED');

  const attempt: Attempt = {
    verifier,
    state,
    callback: callback.href,
    returnTo: returnTo.href,
    startedAt,
  };
  try {
    window.sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify(attempt));
  } catch {
    throw new AiError('UNAVAILABLE');
  }
  const authorization = new URL('https://openrouter.ai/auth');
  authorization.search = new URLSearchParams({
    callback_url: callback.href,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    key_label: 'Archive Explorer',
    state,
  }).toString();
  return authorization;
}

function takeAttempt() {
  try {
    const raw = window.sessionStorage.getItem(ATTEMPT_KEY);
    window.sessionStorage.removeItem(ATTEMPT_KEY);
    return attemptSchema.parse(JSON.parse(raw ?? 'null'));
  } catch {
    return undefined;
  }
}

const absent = z.tuple([]);
const appMarker = z.tuple([z.literal('1')]);
const declinedWithoutState = z.object({
  markers: appMarker,
  errors: z.tuple([z.literal('access_denied')]),
  states: absent,
  codes: absent,
});
const optionalMarker = z.union([absent, appMarker]);
const declinedWithState = declinedWithoutState.extend({
  markers: optionalMarker,
  states: z.tuple([signInState]),
});
const successfulCallback = z.object({
  markers: optionalMarker,
  errors: absent,
  states: z.tuple([signInState]),
  codes: z.tuple([z.string().regex(/^\S{1,2048}$/)]),
});

function isDeclinedResponse(fields: unknown, state: string) {
  if (declinedWithoutState.safeParse(fields).success) return true;
  const declined = declinedWithState.safeParse(fields);
  return declined.success && declined.data.states[0] === state;
}

function responseKind(params: URLSearchParams, attempt: Attempt): OpenRouterSignInReturn {
  const fields = {
    markers: params.getAll(CALLBACK_PARAM),
    errors: params.getAll('error'),
    states: params.getAll('state'),
    codes: params.getAll('code'),
  };
  if (isDeclinedResponse(fields, attempt.state)) return { kind: 'declined' };
  const parsed = successfulCallback.safeParse(fields);
  if (!parsed.success) return { kind: 'invalid' };
  const {
    codes: [code],
    states: [state],
  } = parsed.data;
  if (state !== attempt.state) return { kind: 'invalid' };
  return {
    kind: 'exchange',
    code,
    verifier: attempt.verifier,
    state,
    startedAt: attempt.startedAt,
  };
}

function readReturn(current: URL, callback: URL, attempt: Attempt | undefined) {
  const invalid = { result: { kind: 'invalid' } as const, resume: current };
  if (!attempt) return invalid;
  if (!isFresh(attempt.startedAt)) return invalid;
  if (attempt.callback !== callback.href) return invalid;
  const returnTo = new URL(attempt.returnTo);
  if (![current, returnTo].every((url) => matchesAppPath(url, callback))) return invalid;
  return { result: responseKind(current.searchParams, attempt), resume: returnTo };
}

/** Capture provider returns once, before the router and settings see the authorization code. */
export function takeOpenRouterReturn(): OpenRouterSignInReturn | undefined {
  const current = new URL(window.location.href);
  const params = current.searchParams;
  const isReturn =
    params.getAll(CALLBACK_PARAM).includes('1') ||
    params.getAll('state').some((state) => state.startsWith(STATE_PREFIX));
  if (!isReturn) {
    discardOpenRouterAttempt();
    return;
  }

  const attempt = takeAttempt();
  const { result, resume } = canSignInWithOpenRouter()
    ? readReturn(current, callbackUrl(), attempt)
    : { result: { kind: 'invalid' } as const, resume: current };
  try {
    window.history.replaceState(window.history.state, '', withoutCallbackFields(resume));
    return result;
  } catch {
    return { kind: 'invalid' };
  }
}

function registerClaim(id: string, startedAt: number) {
  const now = Date.now();
  if (!isFresh(startedAt, now)) throw new AiError('NO_ACCESS');
  const saved = window.localStorage.getItem(CLAIMS_KEY);
  const claims = claimsSchema.parse(JSON.parse(saved ?? '{}'));
  const active = new Map(Object.entries(claims).filter(([, started]) => isFresh(started, now)));
  if (active.has(id)) throw new AiError('NO_ACCESS');
  active.set(id, startedAt);
  window.localStorage.setItem(CLAIMS_KEY, JSON.stringify(Object.fromEntries(active)));
}

/** A browser can clone sessionStorage when duplicating a tab. Serialize redemption across copies. */
export async function claimOpenRouterReturn(attempt: OpenRouterExchange, signal: AbortSignal) {
  try {
    const id = await sha256(attempt.state);
    await navigator.locks.request(CLAIMS_KEY, { signal }, () =>
      registerClaim(id, attempt.startedAt),
    );
  } catch (error) {
    if (signal.aborted) throw new AiError('CANCELLED');
    if (error instanceof AiError) throw error;
    throw new AiError('UNAVAILABLE');
  }
}

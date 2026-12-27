import { createHash, webcrypto } from 'node:crypto';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  authorization,
  connectFromOpenRouterReturn,
  connectionAtom,
  disconnect,
} from '@/services/ai/openrouter/connection';
import {
  claimOpenRouterReturn,
  prepareOpenRouterSignIn,
  takeOpenRouterReturn,
} from '@/services/ai/openrouter/signIn';
import { defaultSettings, settingsAtom } from '@/store/settings';

const base = '/Internet-Archive-Explorer/';
const original = `${base}?view=scriptorium&q=reading&item=fixture#note`;
const attemptKey = 'iae-openrouter-sign-in';
const requestLock = vi.fn(async (_name, _options, callback: () => void) => callback());
const signal = () => new AbortController().signal;
const store = getDefaultStore();
const syntheticKey = () => 'sk-or-v1-' + '0'.repeat(64);

beforeEach(() => {
  window.history.replaceState({ route: 'fixture' }, '', original);
  vi.stubEnv('BASE_URL', base);
  vi.stubGlobal('crypto', webcrypto);
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('navigator', { locks: { request: requestLock } });
  sessionStorage.clear();
  localStorage.clear();
  store.set(settingsAtom, { ...defaultSettings, enableAiFeatures: true, aiProvider: 'openrouter' });
});

afterEach(() => {
  disconnect();
  store.set(settingsAtom, defaultSettings);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  sessionStorage.clear();
  localStorage.clear();
});

async function signIn() {
  const authorization = await prepareOpenRouterSignIn(signal());
  const callback = new URL(authorization.searchParams.get('callback_url') ?? '');
  callback.searchParams.set('state', authorization.searchParams.get('state') ?? '');
  callback.searchParams.set('code', 'fixture-authorization-code');
  return { authorization, callback };
}

function load(url: URL) {
  window.history.replaceState(window.history.state, '', url);
}

it('prepares S256, binds the Pages callback, and consumes it before restoring the app URL', async () => {
  const { authorization, callback } = await signIn();
  const verifier = JSON.parse(sessionStorage.getItem(attemptKey) ?? '{}').verifier;
  expect(authorization.origin + authorization.pathname).toBe('https://openrouter.ai/auth');
  expect(authorization.searchParams.get('code_challenge_method')).toBe('S256');
  expect(authorization.searchParams.get('code_challenge')).toBe(
    createHash('sha256').update(verifier).digest('base64url'),
  );
  expect(authorization.href).not.toContain(verifier);
  expect(authorization.href).not.toContain('reading');
  expect(callback.pathname).toBe(base);

  load(callback);
  expect(takeOpenRouterReturn()).toMatchObject({ kind: 'exchange', verifier });
  expect(window.location.href).toBe(window.location.origin + original);
  expect(window.history.state).toEqual({ route: 'fixture' });
  expect(sessionStorage.getItem(attemptKey)).toBeNull();
  load(callback);
  expect(takeOpenRouterReturn()).toEqual({ kind: 'invalid' });
  expect(window.location.search).toBe('');
});

it('leaves a Google callback and unrelated query parameters intact', () => {
  const url = `${base}?code=google-code&state=google-state&view=settings`;
  window.history.replaceState(null, '', url);
  expect(takeOpenRouterReturn()).toBeUndefined();
  expect(window.location.pathname + window.location.search).toBe(url);
});

it('uses the provider-specific state when the callback marker is absent', async () => {
  const { callback } = await signIn();
  callback.searchParams.delete('openrouter_callback');
  load(callback);
  expect(takeOpenRouterReturn()).toMatchObject({ kind: 'exchange' });
  expect(window.location.href).toBe(window.location.origin + original);
});

it('cleans a declined callback without exchanging any code', async () => {
  const { callback } = await signIn();
  callback.searchParams.delete('state');
  callback.searchParams.delete('code');
  callback.searchParams.set('error', 'access_denied');
  load(callback);
  expect(takeOpenRouterReturn()).toEqual({ kind: 'declined' });
  expect(window.location.href).toBe(window.location.origin + original);
});

it.each([true, false])(
  'recognizes a declined callback when the exact state is present and the marker is %s',
  async (marker) => {
    const { callback } = await signIn();
    if (!marker) callback.searchParams.delete('openrouter_callback');
    callback.searchParams.delete('code');
    callback.searchParams.set('error', 'access_denied');
    load(callback);
    expect(takeOpenRouterReturn()).toEqual({ kind: 'declined' });
    expect(window.location.href).toBe(window.location.origin + original);
  },
);

it('leaves a provider denial without an identifying marker or state alone', async () => {
  await signIn();
  const url = `${base}?error=access_denied&view=settings`;
  window.history.replaceState(null, '', url);
  expect(takeOpenRouterReturn()).toBeUndefined();
  expect(window.location.pathname + window.location.search).toBe(url);
});

it.each([
  (url: URL) => url.searchParams.set('state', 'google-state'),
  (url: URL) => url.searchParams.set('openrouter_callback', '0'),
  (url: URL) => url.searchParams.append('state', url.searchParams.get('state') ?? ''),
  (url: URL) => url.searchParams.append('code', 'second-code'),
  (url: URL) => url.searchParams.set('error', 'access_denied'),
  (url: URL) => url.searchParams.delete('code'),
])('an invalid callback restores the validated local view %#', async (change) => {
  const { callback } = await signIn();
  change(callback);
  callback.searchParams.set('q', 'untrusted-callback-value');
  load(callback);
  expect(takeOpenRouterReturn()).toEqual({ kind: 'invalid' });
  expect(window.location.href).toBe(window.location.origin + original);
  expect(sessionStorage.getItem(attemptKey)).toBeNull();
});

it('cleans a callback on a different path without performing a local redirect', async () => {
  const { callback } = await signIn();
  callback.pathname = '/other-app/';
  callback.searchParams.set('q', 'preserve');
  load(callback);
  expect(takeOpenRouterReturn()).toEqual({ kind: 'invalid' });
  expect(window.location.pathname + window.location.search).toBe('/other-app/?q=preserve');
});

it.each(['https://outside.example/other/', 'malformed', 'stale'])(
  'rejects an invalid pending attempt %s',
  async (value) => {
    const { callback } = await signIn();
    const attempt = JSON.parse(sessionStorage.getItem(attemptKey) ?? '{}');
    if (value === 'stale') attempt.startedAt = Date.now() - 10 * 60 * 1000;
    else attempt.returnTo = value;
    sessionStorage.setItem(attemptKey, JSON.stringify(attempt));
    load(callback);
    expect(takeOpenRouterReturn()).toEqual({ kind: 'invalid' });
    expect(window.location.origin).toBe(callback.origin);
    expect(window.location.search).toBe('');
  },
);

it('rejects a return without an attempt in this tab', async () => {
  const { callback } = await signIn();
  sessionStorage.clear();
  load(callback);
  expect(takeOpenRouterReturn()).toEqual({ kind: 'invalid' });
});

it('admits only one redemption across copied tabs and never persists a verifier', async () => {
  const { callback } = await signIn();
  const copied = sessionStorage.getItem(attemptKey) ?? '';
  load(callback);
  const originalReturn = takeOpenRouterReturn();
  sessionStorage.setItem(attemptKey, copied);
  load(callback);
  const copiedReturn = takeOpenRouterReturn();
  if (originalReturn?.kind !== 'exchange' || copiedReturn?.kind !== 'exchange')
    throw new Error('Missing fixture return');

  const results = await Promise.allSettled([
    claimOpenRouterReturn(originalReturn, signal()),
    claimOpenRouterReturn(copiedReturn, signal()),
  ]);
  expect(results.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
  expect(JSON.stringify(localStorage)).not.toContain(originalReturn.verifier);
  expect(JSON.stringify(localStorage)).not.toContain(originalReturn.state);
});

it('stays on this page if browser storage is unavailable or the action is cancelled', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Unavailable');
  });
  await expect(prepareOpenRouterSignIn(signal())).rejects.toMatchObject({ code: 'UNAVAILABLE' });
  const controller = new AbortController();
  controller.abort();
  await expect(prepareOpenRouterSignIn(controller.signal)).rejects.toMatchObject({
    code: 'CANCELLED',
  });
  expect(sessionStorage.getItem(attemptKey)).toBeNull();
  expect(window.location.href).toBe(window.location.origin + original);
});

async function exchangeFixture() {
  const { callback } = await signIn();
  load(callback);
  const result = takeOpenRouterReturn();
  if (result?.kind !== 'exchange') throw new Error('Missing fixture return');
  return result;
}

it('separately redeems and verifies the key before installing it in memory', async () => {
  const attempt = await exchangeFixture();
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ key: syntheticKey() }))
    .mockResolvedValueOnce(Response.json({ data: { usage: 0, limit: 1 } }));
  vi.stubGlobal('fetch', fetcher);
  expect(store.get(connectionAtom)).toBeNull();
  const result = await connectFromOpenRouterReturn(attempt, signal());
  expect(result.info).toEqual({ usage: 0, limit: 1 });
  expect(store.get(connectionAtom)).toEqual({ session: result.session, method: 'sign-in' });
  expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
    'https://openrouter.ai/api/v1/auth/keys',
    'https://openrouter.ai/api/v1/key',
  ]);
  const [, exchange] = fetcher.mock.calls[0];
  expect(exchange).toMatchObject({
    method: 'POST',
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  expect(new Headers(exchange?.headers).has('Authorization')).toBe(false);
  expect(JSON.parse(String(exchange?.body))).toEqual({
    code: attempt.code,
    code_verifier: attempt.verifier,
    code_challenge_method: 'S256',
  });
  expect(new Headers(fetcher.mock.calls[1][1]?.headers).get('Authorization')).toBe(
    authorization().Authorization,
  );
  expect(JSON.stringify(localStorage) + JSON.stringify(sessionStorage)).not.toContain(
    syntheticKey(),
  );
});

it('ignores a key alongside an exchange error and does not replay the redeemed attempt', async () => {
  const attempt = await exchangeFixture();
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ key: syntheticKey(), error: 'failed' }));
  vi.stubGlobal('fetch', fetcher);
  await expect(connectFromOpenRouterReturn(attempt, signal())).rejects.toMatchObject({
    code: 'INVALID_FORMAT',
  });
  await expect(connectFromOpenRouterReturn(attempt, signal())).rejects.toMatchObject({
    code: 'NO_ACCESS',
  });
  expect(fetcher).toHaveBeenCalledOnce();
  expect(store.get(connectionAtom)).toBeNull();
});

it('ignores an exchange that completes after switching away and back', async () => {
  const attempt = await exchangeFixture();
  let finish!: (response: Response) => void;
  const fetcher = vi.fn<typeof fetch>().mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  vi.stubGlobal('fetch', fetcher);
  const pending = connectFromOpenRouterReturn(attempt, signal());
  const cancelled = expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
  await vi.waitFor(() => expect(fetcher).toHaveBeenCalledOnce());
  store.set(settingsAtom, (prev) => ({ ...prev, aiProvider: 'gemini' }));
  store.set(settingsAtom, (prev) => ({ ...prev, aiProvider: 'openrouter' }));
  finish(Response.json({ key: syntheticKey() }));
  await cancelled;
  expect(fetcher).toHaveBeenCalledOnce();
  expect(store.get(connectionAtom)).toBeNull();
});

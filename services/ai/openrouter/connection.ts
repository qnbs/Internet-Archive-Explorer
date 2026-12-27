import { atom, getDefaultStore } from 'jotai';
import { z } from 'zod';
import { settingsAtom } from '@/store/settings';
import { generation, invalidateAiSession } from '../credentials';
import { AiError } from '../errors';
import { requestJson } from '../http';
import { claimOpenRouterReturn, type SignInReturn } from './signIn';

const limits = z.object({
  usage: z.number().nonnegative(),
  limit: z.number().nonnegative().nullable(),
  limit_remaining: z.number().nonnegative().nullable().optional(),
  limit_reset: z.string().nullable().optional(),
});
export type KeyLimits = z.infer<typeof limits>;
type Connection = { session: number; method: 'key' | 'sign-in' };
export const connectionAtom = atom<Connection | null>(null);
export const openRouterUsageKey = ['openrouter', 'usage'] as const;
let sequence = 0;
let activeKey = '';
let check: AbortController | undefined;

/** A previous worker may still control this tab after an update. Do not send a key to it. */
async function checkWorker(signal: AbortSignal) {
  const worker = navigator.serviceWorker?.controller;
  if (!worker) return;
  const channel = new MessageChannel();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancel: () => void = () => undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      cancel = () => reject(new AiError('CANCELLED'));
      timer = setTimeout(() => reject(new AiError('UNAVAILABLE')), 2000);
      signal.addEventListener('abort', cancel, { once: true });
      channel.port1.onmessage = (event) => {
        if (event.data === 'PRIVATE_FETCH_BYPASS') resolve();
      };
      worker.postMessage({ type: 'CHECK_PRIVATE_FETCH' }, [channel.port2]);
    });
    if (worker !== navigator.serviceWorker.controller) throw new AiError('UNAVAILABLE');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
    channel.port1.close();
  }
}

function replaceKey(value: string, connection: Connection | null) {
  activeKey = value;
  getDefaultStore().set(connectionAtom, connection);
  invalidateAiSession();
}
export function disconnect() {
  check?.abort();
  replaceKey('', null);
}
export function authorization() {
  if (!activeKey) throw new AiError('NO_API_KEY');
  return { Authorization: 'Bearer ' + activeKey };
}

function watchConnection(cancel: () => void) {
  const store = getDefaultStore();
  const isSelected = () => {
    const settings = store.get(settingsAtom);
    return settings.enableAiFeatures === true && settings.aiProvider === 'openrouter';
  };
  if (!isSelected()) throw new AiError('DISABLED');
  return store.sub(settingsAtom, () => {
    if (!isSelected()) cancel();
  });
}

function normalizeKey(value: string) {
  const key = value.trim();
  if (!/^sk-or-v1-[a-zA-Z0-9_-]{32,256}$/.test(key)) throw new AiError('INVALID_KEY');
  return key;
}
async function establishConnection(
  caller: AbortSignal,
  method: Connection['method'],
  verify: (signal: AbortSignal) => Promise<{ key: string; info: KeyLimits }>,
) {
  if (caller.aborted) throw new AiError('CANCELLED');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const unsubscribe = watchConnection(cancel);
  check?.abort();
  check = controller;
  const credentials = generation.signal;
  credentials.addEventListener('abort', cancel, { once: true });
  caller.addEventListener('abort', cancel, { once: true });
  try {
    const { key, info } = await verify(controller.signal);
    if (controller.signal.aborted) throw new AiError('CANCELLED');
    const session = ++sequence;
    credentials.removeEventListener('abort', cancel);
    replaceKey(key, { session, method });
    return { session, info };
  } finally {
    unsubscribe();
    caller.removeEventListener('abort', cancel);
    credentials.removeEventListener('abort', cancel);
    if (check === controller) check = undefined;
  }
}

export async function connect(value: string, caller: AbortSignal) {
  const key = normalizeKey(value);
  return establishConnection(caller, 'key', async (signal) => ({
    key,
    info: await verifyKey(key, signal),
  }));
}

export function connectFromOpenRouterReturn(
  attempt: Extract<SignInReturn, { kind: 'exchange' }>,
  caller: AbortSignal,
) {
  return establishConnection(caller, 'sign-in', async (signal) => {
    await checkWorker(signal);
    await claimOpenRouterReturn(attempt, signal);
    const reply = await requestJson('https://openrouter.ai/api/v1/auth/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        code: attempt.code,
        code_verifier: attempt.verifier,
        code_challenge_method: 'S256',
      }),
    });
    const parsed = z.object({ key: z.string(), error: z.null().optional() }).safeParse(reply);
    if (!parsed.success) throw new AiError('INVALID_FORMAT');
    const key = normalizeKey(parsed.data.key);
    if (signal.aborted) throw new AiError('CANCELLED');
    return { key, info: await verifyKey(key, signal) };
  });
}

async function verifyKey(key: string, signal: AbortSignal) {
  await checkWorker(signal);
  if (signal.aborted) throw new AiError('CANCELLED');
  const answer = await requestJson('https://openrouter.ai/api/v1/key', {
    method: 'GET',
    headers: { Authorization: 'Bearer ' + key },
    signal,
  });
  const parsed = z.object({ data: limits, error: z.null().optional() }).safeParse(answer);
  if (!parsed.success) throw new AiError('INVALID_FORMAT');
  return parsed.data.data;
}

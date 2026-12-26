import { atom, getDefaultStore } from 'jotai';
import { z } from 'zod';
import { settingsAtom } from '@/store/settings';
import { invalidateAiSession } from '../credentials';
import { AiError } from '../errors';
import { requestJson } from '../http';

const limits = z.object({
  usage: z.number().nonnegative(),
  limit: z.number().nonnegative().nullable(),
  limit_remaining: z.number().nonnegative().nullable().optional(),
  limit_reset: z.string().nullable().optional(),
});
export type KeyLimits = z.infer<typeof limits>;
export const connectionAtom = atom<number | null>(null);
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

function replaceKey(value: string, session: number | null) {
  activeKey = value;
  getDefaultStore().set(connectionAtom, session);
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
export async function connect(value: string, caller: AbortSignal) {
  const key = normalizeKey(value);
  if (caller.aborted) throw new AiError('CANCELLED');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const unsubscribe = watchConnection(cancel);
  check?.abort();
  check = controller;
  caller.addEventListener('abort', cancel, { once: true });
  try {
    const info = await verifyKey(key, controller.signal);
    if (controller.signal.aborted) throw new AiError('CANCELLED');
    const session = ++sequence;
    replaceKey(key, session);
    return { session, info };
  } finally {
    unsubscribe();
    caller.removeEventListener('abort', cancel);
    if (check === controller) check = undefined;
  }
}

async function verifyKey(key: string, signal: AbortSignal) {
  await checkWorker(signal);
  if (signal.aborted) throw new AiError('CANCELLED');
  const answer = await requestJson('https://openrouter.ai/api/v1/key', {
    method: 'GET',
    headers: { Authorization: 'Bearer ' + key },
    signal,
  });
  const parsed = z.object({ data: limits }).safeParse(answer);
  if (!parsed.success) throw new AiError('INVALID_FORMAT');
  return parsed.data.data;
}

import { getDefaultStore } from 'jotai';
import { onGeminiApiKeyChange } from '@/services/geminiApiKeyStorage';
import { getStoredOAuthTokenMeta } from '@/services/geminiAuthStorage';
import { settingsAtom } from '@/store/settings';
import { generation, invalidateAiSession } from './credentials';
import { AiError } from './errors';
import { type ProviderId, selectedRoute, selection } from './registry';

onGeminiApiKeyChange(invalidateAiSession);

function watchSettings(provider: ProviderId, model: string, cancel: () => void) {
  const store = getDefaultStore();
  return store.sub(settingsAtom, () => {
    const current = store.get(settingsAtom);
    const next = selection(current);
    if (current.enableAiFeatures !== true) return cancel();
    if (next?.provider !== provider || next.model !== model) cancel();
  });
}

function resolveRoute() {
  const store = getDefaultStore();
  const settings = store.get(settingsAtom);
  if (settings.enableAiFeatures !== true) throw new AiError('DISABLED');
  const { provider, model } = selectedRoute(settings);

  // Resolve expired or malformed OAuth storage before binding the credential generation.
  if (provider === 'gemini') getStoredOAuthTokenMeta();
  return { provider, model };
}
export function bindRequest(caller?: AbortSignal) {
  const { provider, model } = resolveRoute();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const session = generation.signal;
  if (caller?.aborted) throw new AiError('CANCELLED');
  session.addEventListener('abort', cancel, { once: true });
  caller?.addEventListener('abort', cancel, { once: true });
  const unsubscribe = watchSettings(provider, model, cancel);
  return {
    provider,
    model,
    signal: controller.signal,
    release() {
      unsubscribe();
      session.removeEventListener('abort', cancel);
      caller?.removeEventListener('abort', cancel);
    },
  };
}

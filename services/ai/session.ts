import { getDefaultStore } from 'jotai';
import { onGeminiApiKeyChange } from '@/services/geminiApiKeyStorage';
import { getStoredOAuthTokenMeta } from '@/services/geminiAuthStorage';
import { resolveGeminiModel, settingsAtom } from '@/store/settings';
import { generation, invalidateAiSession } from './credentials';
import { AiError } from './errors';

onGeminiApiKeyChange(invalidateAiSession);

function watchSettings(model: string, cancel: () => void) {
  const store = getDefaultStore();
  return store.sub(settingsAtom, () => {
    const current = store.get(settingsAtom);
    if (current.enableAiFeatures !== true || resolveGeminiModel(current.geminiModel) !== model)
      cancel();
  });
}

export function bindRequest(caller?: AbortSignal) {
  const store = getDefaultStore();
  const settings = store.get(settingsAtom);
  if (settings.enableAiFeatures !== true) throw new AiError('DISABLED');
  const model = resolveGeminiModel(settings.geminiModel);
  const controller = new AbortController();
  const cancel = () => controller.abort();
  // Resolve expired or malformed OAuth storage before binding the credential generation.
  getStoredOAuthTokenMeta();
  const session = generation.signal;
  if (caller?.aborted) throw new AiError('CANCELLED');
  session.addEventListener('abort', cancel, { once: true });
  caller?.addEventListener('abort', cancel, { once: true });
  const unsubscribe = watchSettings(model, cancel);
  return {
    model,
    signal: controller.signal,
    release() {
      unsubscribe();
      session.removeEventListener('abort', cancel);
      caller?.removeEventListener('abort', cancel);
    },
  };
}

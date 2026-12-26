import { atom } from 'jotai';
import { credentialRevisionAtom } from '@/services/ai/credentials';
import { connectionAtom } from '@/services/ai/openrouter/connection';
import { selection } from '@/services/ai/registry';
import { getValidAccessToken } from '@/services/geminiAuthStorage';
import { hasGeminiApiKeyAtom } from './geminiApiKey';
import { settingsAtom } from './settings';

export const aiSelectionAtom = atom((get) => selection(get(settingsAtom)));
export const aiReadyAtom = atom((get) => {
  get(credentialRevisionAtom);
  if (!get(settingsAtom).enableAiFeatures) return false;
  const route = get(aiSelectionAtom);
  if (!route?.model) return false;
  if (route.provider === 'openrouter') return !!get(connectionAtom);
  return get(hasGeminiApiKeyAtom) || !!getValidAccessToken();
});

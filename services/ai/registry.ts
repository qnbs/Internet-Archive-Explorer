import { resolveGeminiModel } from '@/store/settings';
import type { AppSettings } from '@/types';
import { AiError } from './errors';
import { geminiProvider } from './providers/gemini';
import { openRouterProvider } from './providers/openrouter';
import type { AiProvider } from './types';

export const adapters = { gemini: geminiProvider, openrouter: openRouterProvider } satisfies Record<
  string,
  AiProvider
>;
export type ProviderId = keyof typeof adapters;

export function selection(settings: AppSettings) {
  const provider = settings.aiProvider === undefined ? 'gemini' : settings.aiProvider;
  if (provider === 'gemini')
    return { provider, model: resolveGeminiModel(settings.geminiModel) } as const;
  if (provider === 'openrouter')
    return {
      provider,
      model: typeof settings.openRouterModel === 'string' ? settings.openRouterModel : '',
    } as const;
  return null;
}
export function selectedRoute(settings: AppSettings) {
  const selected = selection(settings);
  if (!selected?.model) throw new AiError('MODEL_NOT_FOUND');
  return selected;
}

import type { QueryClient } from '@tanstack/react-query';
import { getDefaultStore } from 'jotai';
import { toastAtom } from '@/store/toast';
import type { OpenRouterSignInReturn } from '@/types/openRouter';
import { AiError } from '../errors';
import { connectFromOpenRouterReturn, openRouterUsageKey } from './connection';

export async function completeOpenRouterSignIn(
  result: OpenRouterSignInReturn,
  queryClient: QueryClient,
) {
  const store = getDefaultStore();
  if (result.kind !== 'exchange') {
    store.set(toastAtom, {
      type: 'error',
      i18nKey:
        result.kind === 'declined'
          ? 'settings:provider.signInDeclined'
          : 'settings:provider.signInInvalid',
    });
    return;
  }

  const controller = new AbortController();
  const cancel = () => controller.abort();
  window.addEventListener('pagehide', cancel, { once: true });
  try {
    const { session, info } = await connectFromOpenRouterReturn(result, controller.signal);
    queryClient.setQueryData([...openRouterUsageKey, session], info);
    store.set(toastAtom, { type: 'success', i18nKey: 'settings:provider.signInConnected' });
  } catch (error) {
    if (error instanceof AiError && ['CANCELLED', 'DISABLED'].includes(error.code)) return;
    store.set(toastAtom, { type: 'error', i18nKey: 'settings:provider.signInFailed' });
  } finally {
    window.removeEventListener('pagehide', cancel);
  }
}

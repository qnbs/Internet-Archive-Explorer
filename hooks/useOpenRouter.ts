import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { useToast } from '@/contexts/ToastContext';
import { AiError } from '@/services/ai/errors';
import { fetchCatalog } from '@/services/ai/openrouter/catalog';
import {
  connect,
  connectionAtom,
  disconnect,
  type KeyLimits,
  openRouterUsageKey,
} from '@/services/ai/openrouter/connection';
import { formatAiError } from '@/utils/aiErrorMessage';
import { useAiOperation } from './useAiOperation';
import { useLanguage } from './useLanguage';

function useFailureToast() {
  const { t } = useLanguage();
  const { addToast } = useToast();
  return (error: unknown) => {
    if (error instanceof AiError && error.code === 'CANCELLED') return;
    addToast(formatAiError(error, t), 'error');
  };
}

export function useOpenRouterCatalog() {
  const report = useFailureToast();
  const catalog = useQuery({
    queryKey: ['openrouter', 'public-catalog'],
    queryFn: ({ signal }) => fetchCatalog(signal),
    enabled: false,
    retry: false,
    networkMode: 'always',
    gcTime: 0,
  });
  async function refresh() {
    const result = await catalog.refetch({ cancelRefetch: false });
    if (result.error) report(result.error);
  }
  return {
    list: catalog.data ?? [],
    time: catalog.dataUpdatedAt,
    pending: catalog.isFetching,
    failure: catalog.error,
    refresh,
  };
}

export function useOpenRouterAccess() {
  const client = useQueryClient();
  const connection = useAtomValue(connectionAtom);
  const usage = useQuery<KeyLimits>({
    queryKey: [...openRouterUsageKey, connection?.session ?? null],
    queryFn: skipToken,
    gcTime: 0,
  });
  function forget() {
    disconnect();
    client.removeQueries({ queryKey: openRouterUsageKey });
  }
  return { connected: connection !== null, method: connection?.method, limits: usage.data, forget };
}

export function useVerifyOpenRouter() {
  const client = useQueryClient();
  const { run, pending, cancel, failure } = useAiOperation();
  const report = useFailureToast();
  // Keep the draft out of Query keys, mutation variables, retries and devtools.
  function verify(draft: string, clear: () => void) {
    return run(
      async (signal) => {
        try {
          return await connect(draft, signal);
        } catch (error) {
          if (!signal.aborted) report(error);
          throw error;
        }
      },
      ({ session, info }) => {
        client.removeQueries({ queryKey: openRouterUsageKey, type: 'inactive' });
        client.setQueryData([...openRouterUsageKey, session], info);
        clear();
      },
    );
  }
  return { verify, pending, cancel, failure };
}

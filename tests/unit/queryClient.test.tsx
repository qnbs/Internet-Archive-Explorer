import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DailyTrail } from '@/components/home/DailyTrail';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { queryClient } from '@/services/queryClient';
import { getCachedSearchEntry } from '@/services/searchCache';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));
vi.mock('@/services/searchCache', async (load) => ({
  ...(await load<typeof import('@/services/searchCache')>()),
  getCachedSearchEntry: vi.fn(),
}));

beforeEach(() => {
  queryClient.clear();
  onlineManager.setOnline(false);
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
});
afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('says that there is no connection instead of claiming that nothing was found', async () => {
  render(
    <QueryClientProvider client={queryClient}>
      <DailyTrail />
    </QueryClientProvider>,
  );
  expect(await screen.findByText('common:serviceErrors.archiveNetwork')).toBeTruthy();
  expect(screen.queryByText('common:noResultsFound')).toBeNull();
});

const Finds = () => (
  <p>
    {useArchivalItems('collection:prelinger')
      .items.map(({ title }) => title)
      .join()}
  </p>
);

it('shows finds that were stored earlier', async () => {
  vi.mocked(getCachedSearchEntry).mockResolvedValue({
    cachedAt: 1,
    data: {
      response: {
        numFound: 1,
        start: 0,
        docs: [{ identifier: 'a', title: 'Stored film', mediatype: 'movies' }],
      },
    },
  } as unknown as Awaited<ReturnType<typeof getCachedSearchEntry>>);
  render(
    <QueryClientProvider client={queryClient}>
      <Finds />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(screen.getByText('Stored film')).toBeTruthy());
});

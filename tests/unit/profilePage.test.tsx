import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileAbout } from '@/components/uploader/ProfileAbout';
import { useUploaderStats } from '@/hooks/useUploaderStats';
import { useUploaderTabCounts } from '@/hooks/useUploaderTabCounts';
import { getItemCount, getItemMetadata, searchArchive } from '@/services/archiveService';
import { loadProfileHoldings } from '@/services/profileUploads';
import { MediaType } from '@/types';
import { similarProfiles, uploaderProfile } from '@/utils/curatedProfiles';
import { showsUploads } from '@/utils/profileUtils';

const navigateToProfile = vi.fn();
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ addToast: vi.fn() }) }));
vi.mock('@/hooks/useNavigation', () => ({ useNavigation: () => ({ navigateToProfile }) }));
vi.mock('@/services/archiveService', async (original) => ({
  ...(await original<typeof import('@/services/archiveService')>()),
  getItemCount: vi.fn(),
  getItemMetadata: vi.fn(),
  searchArchive: vi.fn(),
}));

const PARTS = 'collection:("etree") AND mediatype:collection';
const music = uploaderProfile('etree');

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  navigateToProfile.mockReset();
  vi.mocked(getItemMetadata).mockReset();
  vi.mocked(searchArchive).mockReset();
  vi.mocked(getItemCount)
    .mockReset()
    .mockImplementation(async (query) => (query === PARTS ? 9370 : 5));
});

describe('a collection as a profile', () => {
  it('offers the collections within, and counts them only once', async () => {
    const page = renderHook(
      () => ({ tabs: useUploaderTabCounts(music), stats: useUploaderStats(music) }),
      { wrapper },
    );
    // Whoever prefers that tab waits until it is known.
    expect(page.result.current.tabs).toEqual({
      visibleTabs: ['uploads', 'about'],
      isLoading: true,
    });
    await waitFor(() =>
      expect(page.result.current.tabs).toEqual({
        visibleTabs: ['uploads', 'about', 'collections'],
        isLoading: false,
      }),
    );
    expect(page.result.current.stats.stats?.collections).toBe(9370);
    expect(vi.mocked(getItemCount).mock.calls.filter(([query]) => query === PARTS)).toHaveLength(1);
  });

  it('has no such tab if there are none', async () => {
    vi.mocked(getItemCount).mockResolvedValue(0);
    const tabs = renderHook(() => useUploaderTabCounts(music), { wrapper });
    await waitFor(() => expect(tabs.result.current.isLoading).toBe(false));
    expect(tabs.result.current.visibleTabs).toEqual(['uploads', 'about']);
  });

  it('shows them after another try if counting failed', async () => {
    vi.mocked(getItemCount).mockRejectedValue(new Error('busy'));
    const page = renderHook(
      () => ({ tabs: useUploaderTabCounts(music), stats: useUploaderStats(music) }),
      { wrapper },
    );
    await waitFor(() => expect(page.result.current.stats.error).toBeTruthy());
    vi.mocked(getItemCount).mockResolvedValue(3);
    await act(async () => void (await page.result.current.stats.refetch()));
    await waitFor(() => expect(page.result.current.tabs.visibleTabs).toContain('collections'));
  });

  it('calls uploads only what an account uploaded', () => {
    const creator = { name: 'Verne', searchIdentifier: 'Verne', type: 'creator' as const };
    expect([music, creator, uploaderProfile('Jason Scott')].some(showsUploads)).toBe(false);
    expect(
      [uploaderProfile('@brewster'), uploaderProfile('carl@media.org')].every(showsUploads),
    ).toBe(true);
  });

  it('lists them by how often they are visited, not by an uploader of that name', async () => {
    await loadProfileHoldings(music, MediaType.Collection, { page: 1, limit: 12 });
    expect(vi.mocked(searchArchive).mock.calls[0].slice(0, 3)).toEqual([PARTS, 1, ['-downloads']]);
    await loadProfileHoldings(music, MediaType.Web, { page: 1, limit: 12 });
    expect(vi.mocked(searchArchive).mock.calls[1][0]).toContain('mediatype:web');
  });
});

describe('about a profile', () => {
  it('lets the collection speak, and leads on to others like it', async () => {
    vi.mocked(getItemMetadata).mockResolvedValue({
      metadata: { identifier: 'etree', description: '<p>A <b>community</b><script>x</script></p>' },
    } as never);
    const { container } = render(<ProfileAbout profile={music} />, { wrapper });
    expect(await screen.findByText('community')).toBeTruthy();
    expect(container.querySelector('script')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Netlabels' }));
    expect(navigateToProfile.mock.calls[0][0].searchIdentifier).toBe('netlabels');
    expect(screen.queryByRole('button', { name: 'Live Music Archive' })).toBeNull();
  });

  it('says that the text is missing, and still leads on', async () => {
    vi.mocked(getItemMetadata).mockRejectedValue(new Error('busy'));
    render(<ProfileAbout profile={music} />, { wrapper });
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'common:loadFailed' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'common:retry' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Netlabels' })).toBeTruthy();
  });

  it('asks for no text of an account', () => {
    render(<ProfileAbout profile={uploaderProfile('@brewster')} />, { wrapper });
    expect(getItemMetadata).not.toHaveBeenCalled();
    expect(similarProfiles(uploaderProfile('bitsavers'))).toEqual([]);
  });
});

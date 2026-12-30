import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileAbout } from '@/components/uploader/ProfileAbout';
import { useUploaderStats } from '@/hooks/useUploaderStats';
import { useUploaderTabCounts } from '@/hooks/useUploaderTabCounts';
import { getItemCount, getItemMetadata, searchArchive } from '@/services/archiveService';
import { loadProfileHoldings } from '@/services/profileUploads';
import { MediaType } from '@/types';
import { similarProfiles, uploaderProfile } from '@/utils/curatedProfiles';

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
  it('counts and offers the collections within', async () => {
    const tabs = renderHook(() => useUploaderTabCounts(music), { wrapper });
    expect(tabs.result.current).toEqual({ visibleTabs: ['uploads', 'about'], isLoading: false });
    await waitFor(() =>
      expect(tabs.result.current.visibleTabs).toEqual(['uploads', 'about', 'collections']),
    );
    const stats = renderHook(() => useUploaderStats(music), { wrapper });
    await waitFor(() => expect(stats.result.current.stats?.collections).toBe(9370));
  });

  it('has no such tab if there are none', async () => {
    vi.mocked(getItemCount).mockResolvedValue(0);
    const tabs = renderHook(() => useUploaderTabCounts(music), { wrapper });
    await waitFor(() => expect(getItemCount).toHaveBeenCalledWith(PARTS));
    expect(tabs.result.current.visibleTabs).toEqual(['uploads', 'about']);
  });

  it('lists them by how often they are visited, not by an uploader of that name', async () => {
    await loadProfileHoldings(music, MediaType.Collection, { page: 1, limit: 12 });
    expect(vi.mocked(searchArchive).mock.calls[0].slice(0, 3)).toEqual([PARTS, 1, ['-downloads']]);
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
    expect(screen.getByRole('button', { name: 'common:retry' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Netlabels' })).toBeTruthy();
  });

  it('asks for no text of an account', () => {
    render(<ProfileAbout profile={uploaderProfile('@brewster')} />, { wrapper });
    expect(getItemMetadata).not.toHaveBeenCalled();
    expect(similarProfiles(uploaderProfile('bitsavers'))).toEqual([]);
  });
});

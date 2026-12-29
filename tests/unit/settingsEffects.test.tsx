import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppearanceManager } from '@/components/AppearanceManager';
import { Modal } from '@/components/ui/Modal';
import { useExplorerSearch } from '@/hooks/useExplorerSearch';
import { useItemDetail } from '@/hooks/useItemDetail';
import { useUploaderUploads } from '@/hooks/useUploaderUploads';
import {
  changeFacetsAtom,
  facetsAtom,
  leaveSearchAtom,
  searchQueryAtom,
  startSearchAtom,
  typeSearchAtom,
} from '@/store/search';
import { defaultSettings, settingsAtom } from '@/store/settings';
import { type AppSettings, type ArchiveItemSummary, MediaType, type Profile } from '@/types';
import { leavePage } from '@/utils/leavePage';

vi.mock('@/services/archiveService', () => ({
  getItemMetadata: vi.fn(() => new Promise(() => undefined)),
  getItemPlainText: vi.fn(() => new Promise(() => undefined)),
  searchArchive: vi.fn(async () => ({ response: { numFound: 0, start: 0, docs: [] } })),
}));
vi.mock('@/services/searchCache', () => ({
  buildSearchCacheKey: (...parts: unknown[]) => JSON.stringify(parts),
  getCachedSearchEntry: vi.fn(async () => undefined),
  setCachedSearchResult: vi.fn(async () => undefined),
}));
vi.mock('@/utils/leavePage', () => ({ leavePage: vi.fn() }));

const { searchArchive } = await import('@/services/archiveService');
const store = getDefaultStore();
const choose = (settings: Partial<AppSettings>) =>
  store.set(settingsAtom, { ...defaultSettings, ...settings });

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

const profile = {
  name: 'Somebody',
  searchIdentifier: 'somebody@example.org',
  type: 'uploader',
} as Profile;

const find = (mediatype: MediaType): ArchiveItemSummary => ({
  identifier: `find-${mediatype}`,
  title: 'A find',
  publicdate: '2019-01-01',
  mediatype,
});

beforeEach(() => {
  localStorage.clear();
  client.clear();
  vi.clearAllMocks();
  choose({});
  act(() => store.set(leaveSearchAtom));
});

describe('appearance settings', () => {
  const root = document.documentElement;

  it('scales the whole page, not only text without a size of its own', () => {
    choose({ fontSize: 'lg' });
    render(<AppearanceManager />);
    expect(root.classList.contains('text-large')).toBe(true);
    act(() => choose({ fontSize: 'sm' }));
    expect(root.classList.contains('text-large')).toBe(false);
    expect(root.classList.contains('text-small')).toBe(true);
  });

  it('switches the denser layout and the stronger contrast on and off', () => {
    choose({ layoutDensity: 'compact', highContrastMode: true });
    render(<AppearanceManager />);
    expect([...root.classList]).toEqual(expect.arrayContaining(['compact', 'high-contrast']));
    act(() => choose({}));
    expect(root.className).not.toMatch(/compact|high-contrast/);
  });
});

describe('links to other websites', () => {
  const press = (link: ReactNode, init = {}) => {
    render(
      <>
        <AppearanceManager />
        {link}
      </>,
    );
    return !fireEvent.click(screen.getByRole('link'), { button: 0, ...init });
  };
  const archive = (
    <a href="https://archive.org/details/nasa" target="_blank" rel="noopener">
      Archive
    </a>
  );

  it('open in a new tab unless somebody chose otherwise', () => {
    expect(press(archive)).toBe(false);
    expect(leavePage).not.toHaveBeenCalled();
  });

  it('open in the same tab on request', () => {
    choose({ openLinksInSameTab: true });
    expect(press(archive)).toBe(true);
    expect(leavePage).toHaveBeenCalledTimes(1);
  });

  it('do so inside a dialog, too', () => {
    choose({ openLinksInSameTab: true });
    const inDialog = (
      <Modal title="Details" onClose={() => undefined}>
        {archive}
      </Modal>
    );
    expect(press(inDialog)).toBe(true);
    expect(leavePage).toHaveBeenCalledTimes(1);
  });

  it('still open in a new tab with the control key', () => {
    choose({ openLinksInSameTab: true });
    expect(press(archive, { ctrlKey: true })).toBe(false);
    expect(leavePage).not.toHaveBeenCalled();
  });
});

describe('search settings', () => {
  const lastSearch = () => vi.mocked(searchArchive).mock.lastCall;

  it('uses the chosen order and number of finds', async () => {
    choose({ searchSort: 'newest', resultsPerPage: 60 });
    store.set(searchQueryAtom, 'moon');
    renderHook(() => useExplorerSearch(), { wrapper });
    await waitFor(() => expect(searchArchive).toHaveBeenCalled());
    expect(lastSearch()?.[2]).toEqual(['-publicdate']);
    expect(lastSearch()?.[4]).toBe(60);
  });

  it('lets an order in the search win over the setting', async () => {
    choose({ searchSort: 'newest' });
    store.set(searchQueryAtom, 'moon');
    store.set(facetsAtom, (old) => ({ ...old, sort: 'relevance' }));
    renderHook(() => useExplorerSearch(), { wrapper });
    await waitFor(() => expect(searchArchive).toHaveBeenCalled());
    expect(lastSearch()?.[2]).toEqual([]);
  });

  const pickFilmsFrom1950 = () => {
    store.set(typeSearchAtom, 'moon');
    store.set(changeFacetsAtom, { mediaType: new Set([MediaType.Movies]), yearStart: 1950 });
    store.set(leaveSearchAtom);
  };

  it('brings the last kinds and years back with the next search, not on the start page', () => {
    choose({ rememberFilters: true });
    pickFilmsFrom1950();
    expect(store.get(facetsAtom).mediaType.size).toBe(0);
    store.set(typeSearchAtom, 's');
    expect([...store.get(facetsAtom).mediaType]).toEqual([MediaType.Movies]);
    expect(store.get(facetsAtom).yearStart).toBe(1950);
  });

  it('brings them back for a search from the command palette, too', () => {
    choose({ rememberFilters: true });
    act(() => {
      store.set(changeFacetsAtom, { mediaType: new Set([MediaType.Audio]) });
      store.set(startSearchAtom, 'whales');
    });
    expect(store.get(searchQueryAtom)).toBe('whales');
    expect([...store.get(facetsAtom).mediaType]).toEqual([MediaType.Audio]);
  });

  it('keeps nothing without the setting, and a removed filter stays away', () => {
    choose({ rememberFilters: true });
    store.set(changeFacetsAtom, {});
    choose({});
    pickFilmsFrom1950();
    choose({ rememberFilters: true });
    store.set(typeSearchAtom, 's');
    expect(store.get(facetsAtom).mediaType.size).toBe(0);
    store.set(changeFacetsAtom, { yearStart: 1950 });
    store.set(changeFacetsAtom, { yearStart: undefined });
    store.set(leaveSearchAtom);
    store.set(typeSearchAtom, 's');
    expect(store.get(facetsAtom).yearStart).toBeUndefined();
  });

  it('remembers the order of a profile only if asked to', () => {
    const open = () => renderHook(() => useUploaderUploads(profile, 'all'), { wrapper }).result;
    const first = open();
    act(() => first.current.setSort('publicdate'));
    expect(open().current.sort).toBe('downloads');
    act(() => choose({ rememberSort: true }));
    const second = open();
    act(() => second.current.setSort('publicdate'));
    act(() => second.current.toggleSortDirection());
    const third = open();
    expect([third.current.sort, third.current.sortDirection]).toEqual(['publicdate', 'asc']);
  });
});

describe('the first tab of a find', () => {
  const firstTab = (mediatype: MediaType) =>
    renderHook(() => useItemDetail(find(mediatype)), { wrapper }).result.current.activeTab;

  it('is the chosen one', () => {
    choose({ defaultDetailTabAll: 'files' });
    expect(firstTab(MediaType.Audio)).toBe('files');
    expect(firstTab(MediaType.Texts)).toBe('files');
  });

  it('is the AI tab only for texts and only while AI is on', () => {
    choose({ defaultAiTab: 'ai', defaultDetailTabAll: 'related' });
    expect(firstTab(MediaType.Texts)).toBe('ai');
    expect(firstTab(MediaType.Audio)).toBe('related');
    choose({ defaultAiTab: 'ai', enableAiFeatures: false });
    expect(firstTab(MediaType.Texts)).toBe('description');
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactElement } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { ArchivePicture } from '@/components/uploader/ArchivePicture';
import { MediaShare } from '@/components/uploader/MediaShare';
import { ProfileHeader } from '@/components/uploader/ProfileHeader';
import type { UploadsOrder } from '@/hooks/useUploaderUploads';
import UploaderDetailView from '@/pages/UploaderDetailView';
import UploaderHubView from '@/pages/UploaderHubView';
import { uploaderFavoritesAtom } from '@/store/favorites';
import { uploaderHubSearchQueryAtom } from '@/store/search';
import { setSettingAtom } from '@/store/settings';
import { MediaType, type Profile, type UploaderStats, type UploaderTab } from '@/types';

const navigateToProfile = vi.fn();
const tabs = vi.hoisted(() => ({
  current: { visibleTabs: [] as UploaderTab[], isLoading: false },
}));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    language: 'en',
    t: (key: string, values?: { name?: string }) => (values?.name ? `${key} ${values.name}` : key),
  }),
}));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ addToast: vi.fn() }) }));
vi.mock('@/hooks/useNavigation', () => ({ useNavigation: () => ({ navigateToProfile }) }));
vi.mock('@/hooks/useUploaderStats', () => ({
  useUploaderStats: () => ({ stats: null, isLoading: false }),
}));
vi.mock('@/hooks/useUploaderTabCounts', () => ({ useUploaderTabCounts: () => tabs.current }));
vi.mock('@/hooks/useSearchAndGo', () => ({ useSearchAndGo: () => vi.fn() }));
vi.mock('@/components/uploader/UploadsTab', () => ({
  UploadsTab: ({ order }: { order: UploadsOrder }) => (
    <>
      <p>uploads</p>
      <button type="button" onClick={() => order.setSort('publicdate')}>
        by {order.sort}
      </button>
    </>
  ),
}));
vi.mock('@/components/uploader/UploaderCollections', () => ({
  UploaderCollections: () => <p>collections</p>,
}));
vi.mock('@/components/uploader/UploaderReviewsTab', () => ({
  UploaderReviewsTab: () => <p>reviews</p>,
}));

const ada: Profile = { name: 'Ada', searchIdentifier: '@ada', type: 'uploader' };
const stats: UploaderStats = {
  total: 1300,
  movies: 0,
  audio: 1200,
  texts: 1,
  image: 0,
  software: 0,
  collections: 2,
  favorites: 3,
  reviews: 0,
};

let store = createStore();
const show = (view: ReactElement) => render(<Provider store={store}>{view}</Provider>);
const button = (name: string | RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  localStorage.clear();
  store = createStore();
  navigateToProfile.mockReset();
  tabs.current = { visibleTabs: ['uploads', 'collections'], isLoading: false };
});

it('offers only the media somebody has uploaded, with their numbers', () => {
  const onPick = vi.fn();
  render(<MediaShare stats={stats} isLoading={false} active="all" onPick={onPick} />);
  expect(screen.queryByRole('button', { name: /movies/ })).toBeNull();
  fireEvent.click(button(/audio.*1,200/));
  expect(onPick).toHaveBeenCalledWith(MediaType.Audio);
});

it('does not hide any medium and claims no numbers when counting failed', () => {
  const onRetry = vi.fn();
  show(<ProfileHeader profile={ada} stats={null} isLoading={false} onRetry={onRetry} />);
  expect(screen.queryByText('0')).toBeNull();
  expect(screen.getByRole('alert').textContent).toBe('uploaderDetail:stats.failed');
  fireEvent.click(button('common:retry'));
  expect(onRetry).toHaveBeenCalledOnce();
  render(<MediaShare stats={null} isLoading={false} active="all" onPick={vi.fn()} />);
  expect(button(/software/).textContent).not.toMatch(/\d/);
});

it('follows somebody and stops again', () => {
  show(<ProfileHeader profile={ada} stats={stats} isLoading={false} onRetry={vi.fn()} />);
  const follow = button(/^uploaderProfileCard:follow/);
  fireEvent.click(follow);
  expect(store.get(uploaderFavoritesAtom)).toEqual(['@ada']);
  expect(follow.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(follow);
  expect(store.get(uploaderFavoritesAtom)).toEqual([]);
});

it('knows somebody by the old name as well', () => {
  store.set(uploaderFavoritesAtom, ['jakej@archive.org']);
  const old: Profile = { name: 'jakej', searchIdentifier: 'jakej@archive.org', type: 'uploader' };
  show(<ProfileHeader profile={old} stats={stats} isLoading={false} onRetry={vi.fn()} />);
  const follow = button('uploaderProfileCard:following');
  expect(follow.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(follow);
  expect(store.get(uploaderFavoritesAtom)).toEqual([]);
});

it('stays on the tab somebody opened while others are still being counted', () => {
  tabs.current.isLoading = true;
  const view = show(<UploaderDetailView profile={ada} onBack={vi.fn()} />);
  expect(screen.getByText('uploads')).toBeTruthy();
  fireEvent.click(screen.getByRole('tab', { name: /collections/ }));
  tabs.current = { visibleTabs: ['uploads', 'collections', 'reviews'], isLoading: false };
  view.rerender(
    <Provider store={store}>
      <UploaderDetailView profile={ada} onBack={vi.fn()} />
    </Provider>,
  );
  expect(screen.getByText('collections')).toBeTruthy();
});

it('takes the focus when a profile replaces the page it was opened from', () => {
  const view = show(<button type="button">open</button>);
  button('open').focus();
  view.rerender(
    <Provider store={store}>
      <UploaderDetailView profile={ada} onBack={vi.fn()} />
    </Provider>,
  );
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
});

it('leaves the focus alone on a page that has just been opened by a link', () => {
  vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } });
  show(<UploaderDetailView profile={ada} onBack={vi.fn()} />);
  expect(document.activeElement).toBe(document.body);
  vi.unstubAllGlobals();
});

it('keeps the chosen order while another tab is open', () => {
  show(<UploaderDetailView profile={ada} onBack={vi.fn()} />);
  fireEvent.click(button('by downloads'));
  fireEvent.click(screen.getByRole('tab', { name: /collections/ }));
  fireEvent.click(screen.getByRole('tab', { name: /uploads/ }));
  expect(button('by publicdate')).toBeTruthy();
});

it('opens the preferred tab as soon as it is known to exist, or else the first', () => {
  store.set(setSettingAtom, { key: 'defaultUploaderDetailTab', value: 'reviews' });
  tabs.current.isLoading = true;
  const view = show(<UploaderDetailView profile={ada} onBack={vi.fn()} />);
  expect(screen.queryByRole('tab')).toBeNull();
  const again = () =>
    view.rerender(
      <Provider store={store}>
        <UploaderDetailView profile={ada} onBack={vi.fn()} />
      </Provider>,
    );
  tabs.current = { visibleTabs: ['uploads', 'reviews'], isLoading: false };
  again();
  expect(screen.getByText('reviews')).toBeTruthy();
  tabs.current = { visibleTabs: ['uploads'], isLoading: false };
  again();
  expect(screen.getByText('uploads')).toBeTruthy();
});

it('finds profiles by the search at the top and leads back from an empty list', () => {
  store.set(uploaderHubSearchQueryAtom, 'Cleveland');
  show(<UploaderHubView />);
  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(1);
  fireEvent.click(screen.getByRole('link', { name: 'Cleveland Museum of Art' }));
  expect(navigateToProfile).toHaveBeenCalledOnce();
});

it('takes the search back when nobody fits', () => {
  store.set(uploaderHubSearchQueryAtom, 'nobody of that name');
  show(<UploaderHubView />);
  expect(screen.getByText('uploaderHub:noResults.profiles')).toBeTruthy();
  fireEvent.click(button('uploaderHub:guide.reset'));
  expect(store.get(uploaderHubSearchQueryAtom)).toBe('');
  expect(screen.getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(5);
});

it('leads to the collections when a search only finds something there', () => {
  store.set(uploaderHubSearchQueryAtom, 'gutenberg');
  show(<UploaderHubView />);
  fireEvent.click(button('uploaderHub:tabs.sources'));
  expect(button(/^Project Gutenberg/).getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByText('uploaderHub:noResults.profiles')).toBeNull();
});

it('narrows the profiles to one category', () => {
  show(<UploaderHubView />);
  fireEvent.click(button(/categories\.music/));
  const names = screen.getAllByRole('heading', { level: 3 }).map((name) => name.textContent);
  expect(names).toEqual(['Aadam Jacobs', 'Live Music Archive', 'Netlabels']);
  expect(button(/categories\.music/).getAttribute('aria-pressed')).toBe('true');
});

it('lists whom somebody follows, and keeps the line after the last star is gone', () => {
  store.set(uploaderFavoritesAtom, ['@somebody', 'prelinger']);
  show(<UploaderHubView />);
  fireEvent.click(button(/categories\.followed/));
  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2);
  const star = button('uploaderProfileCard:followName somebody');
  fireEvent.click(star);
  expect(store.get(uploaderFavoritesAtom)).toEqual(['prelinger']);
  expect(star.isConnected).toBe(true);
});

it('does not offer the followed ones to somebody who follows nobody', () => {
  show(<UploaderHubView />);
  expect(screen.queryByRole('button', { name: /categories\.followed/ })).toBeNull();
});

it('opens what can be done with a collection, and closes it again', () => {
  store.set(uploaderHubSearchQueryAtom, 'nasa');
  show(<UploaderHubView />);
  fireEvent.click(screen.getByRole('tab', { name: 'uploaderHub:tabs.sources' }));
  fireEvent.click(button(/guide\.image/));
  const nasa = button(/^NASA/);
  fireEvent.click(nasa);
  expect(nasa.getAttribute('aria-expanded')).toBe('true');
  expect(button('uploaderHub:guide.browse')).toBeTruthy();
  fireEvent.click(nasa);
  expect(screen.queryByRole('button', { name: 'uploaderHub:guide.browse' })).toBeNull();
});

it('never asks for a picture that is the temple of the archive', () => {
  store.set(uploaderHubSearchQueryAtom, 'iacl');
  show(<UploaderHubView />);
  fireEvent.click(screen.getByRole('tab', { name: 'uploaderHub:tabs.sources' }));
  const row = button(/titles\.iacl/);
  expect(row.querySelector('svg')).toBeTruthy();
  expect(row.querySelector('img')).toBeNull();
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('uploaderHub:guide.texts');
});

it('shows an object until the picture has come, or if there is none', () => {
  const show = (identifier: string) =>
    render(
      <ArchivePicture identifier={identifier}>
        <i>object</i>
      </ArchivePicture>,
    );
  const { container, unmount } = show('prelinger');
  expect(screen.getByText('object')).toBeTruthy();
  fireEvent.load(container.querySelector('img') as HTMLImageElement);
  expect(screen.queryByText('object')).toBeNull();
  unmount();
  expect(show('').container.querySelector('img')).toBeNull();
  expect(screen.getByText('object')).toBeTruthy();
});

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EmulatorModal } from '@/components/EmulatorModal';
import { Header } from '@/components/Header';
import { ToastProvider } from '@/contexts/ToastContext';
import RecRoomView from '@/pages/RecRoomView';
import { searchArchive } from '@/services/archiveService';
import { activeViewAtom, modalAtom } from '@/store/app';
import { addLibraryItemAtom } from '@/store/favorites';
import { gameFiltersAtom, randomGameAtom, recentGamesAtom } from '@/store/games';
import { type ArchiveItemSummary, MediaType } from '@/types';
import { GAME_DECADES } from '@/utils/games';

vi.mock('@/services/archiveService', () => ({ searchArchive: vi.fn() }));
vi.mock('@/services/searchCache', () => ({
  buildSearchCacheKey: () => 'key',
  getCachedSearchEntry: async () => undefined,
  setCachedSearchResult: async () => undefined,
}));
vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string, values?: { title?: string }) =>
    values?.title ? `${key} ${values.title}` : key;
  return { useLanguage: () => ({ language: 'en', t }) };
});

const doom: ArchiveItemSummary = {
  identifier: 'msdos_Doom_1993',
  title: 'Doom',
  publicdate: '',
  year: '1993',
  mediatype: MediaType.Software,
  emulator: 'dosbox',
};
const defender = {
  ...doom,
  identifier: 'arcade_defender',
  title: 'Defender',
  emulator: 'defender',
};

let store = createStore();
const show = (content: ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <Provider store={store}>
        <ToastProvider>{content}</ToastProvider>
      </Provider>
    </QueryClientProvider>,
  );

const setTouchOnly = (isTouch: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: isTouch && /hover: none|portrait/.test(query),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));

/** Everything is on the screen. As in a browser, the report comes a moment later. */
class VisibleObserver {
  constructor(private readonly onChange: (entries: { isIntersecting: boolean }[]) => void) {}
  observe() {
    queueMicrotask(() => act(() => this.onChange([{ isIntersecting: true }])));
  }
  disconnect() {
    // Nothing is observed.
  }
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.stubGlobal('ResizeObserver', VisibleObserver);
  vi.stubGlobal('IntersectionObserver', VisibleObserver);
  localStorage.clear();
  store = createStore();
  store.set(recentGamesAtom, []);
  setTouchOnly(false);
  window.scrollTo = vi.fn();
  vi.mocked(searchArchive).mockReset();
  vi.mocked(searchArchive).mockResolvedValue({
    response: { numFound: 1, start: 0, docs: [doom] },
  });
});

describe('Rec Room', () => {
  it('starts a game from the shelf', async () => {
    show(<RecRoomView />);
    const [card] = await screen.findAllByRole('button', { name: 'recRoom:card.startItem Doom' });
    fireEvent.click(card);
    expect(store.get(modalAtom)).toMatchObject({ type: 'emulator', item: doom });
  });

  it('shows matching games in place of the shelves', async () => {
    show(<RecRoomView />);
    await screen.findAllByRole('button', { name: 'recRoom:card.startItem Doom' });
    vi.mocked(searchArchive).mockClear();
    fireEvent.click(screen.getByRole('radio', { name: 'recRoom:systems.arcade' }));
    await waitFor(() => expect(screen.getByText('recRoom:gamesFound')).toBeTruthy());
    expect(vi.mocked(searchArchive).mock.calls.map(([query]) => query)).toEqual([
      'collection:(internetarcade) AND mediatype:software AND emulator:*',
    ]);
  });

  it('keeps the focus on the page when a shelf opens as a list', async () => {
    show(
      <main id="main-content" tabIndex={-1}>
        <RecRoomView />
      </main>,
    );
    const [showAll] = await screen.findAllByRole('button', { name: 'recRoom:showAll' });
    fireEvent.click(showAll);
    expect(document.activeElement?.id).toBe('main-content');
  });

  it('stops after a failed page until somebody asks for it again', async () => {
    const page = { response: { numFound: 90, start: 0, docs: [doom] } };
    vi.mocked(searchArchive).mockImplementation(async (_query, number) => {
      if (number === 1) return page;
      throw new Error('No connection');
    });
    store.set(gameFiltersAtom, { text: '', system: 'dos', decade: null });
    show(<RecRoomView />);
    const retry = await screen.findByRole('button', { name: 'common:retry' });
    const requests = () =>
      vi.mocked(searchArchive).mock.calls.filter(([, number]) => number === 2).length;
    expect(requests()).toBe(1);
    expect(screen.getByRole('button', { name: 'recRoom:card.startItem Doom' })).toBeTruthy();
    fireEvent.click(retry);
    await waitFor(() => expect(requests()).toBe(2));
  });

  it('shows only saved programs that start here', () => {
    store.set(addLibraryItemAtom, {
      ...doom,
      identifier: 'manual',
      title: 'Manual',
      emulator: undefined,
    });
    show(<RecRoomView />);
    expect(screen.queryByRole('region', { name: 'recRoom:saved' })).toBeNull();
  });

  it('forgets a random game that no longer fits the filters', async () => {
    store.set(activeViewAtom, 'recroom');
    let answer: (value: Awaited<ReturnType<typeof searchArchive>>) => void = () => undefined;
    vi.mocked(searchArchive).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    show(<Header onMenuClick={vi.fn()} onHomeClick={vi.fn()} onOpenCommandPalette={vi.fn()} />);
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'recRoom:surpriseMe' });
    fireEvent.click(button);
    await waitFor(() => expect(button.disabled).toBe(true));
    act(() => store.set(gameFiltersAtom, { text: '', system: 'arcade', decade: null }));
    answer({ response: { numFound: 1, start: 0, docs: [doom] } });
    await waitFor(() => expect(button.disabled).toBe(false));
    expect(store.get(randomGameAtom)).toBeNull();
  });

  it('leads out of an empty result', async () => {
    vi.mocked(searchArchive).mockResolvedValue({ response: { numFound: 0, start: 0, docs: [] } });
    store.set(gameFiltersAtom, { text: 'zzz', system: null, decade: null });
    show(<RecRoomView />);
    fireEvent.click(await screen.findByRole('button', { name: 'recRoom:clearFilters' }));
    expect(store.get(gameFiltersAtom).text).toBe('');
  });

  it('limits the games to a decade and back to all years', () => {
    show(<RecRoomView />);
    const pick = (name: string) => {
      fireEvent.click(screen.getByRole('button', { name: 'recRoom:years' }));
      fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name })[0]);
    };
    pick('recRoom:decade');
    expect(store.get(gameFiltersAtom).decade).toBe(GAME_DECADES[0]);
    pick('recRoom:allYears');
    expect(store.get(gameFiltersAtom).decade).toBeNull();
  });

  it('empties the list of played games', () => {
    store.set(recentGamesAtom, [doom]);
    show(<RecRoomView />);
    fireEvent.click(screen.getByRole('button', { name: 'recRoom:clearRecent' }));
    expect(store.get(recentGamesAtom)).toEqual([]);
  });

  it('searches for games with the one search field and lets chance pick', async () => {
    store.set(activeViewAtom, 'recroom');
    show(<Header onMenuClick={vi.fn()} onHomeClick={vi.fn()} onOpenCommandPalette={vi.fn()} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'doom' } });
    expect(store.get(gameFiltersAtom).text).toBe('doom');
    fireEvent.click(screen.getByRole('button', { name: 'recRoom:surpriseMe' }));
    await waitFor(() => expect(store.get(randomGameAtom)).toEqual(doom));
  });
});

describe('game window', () => {
  it('allows gamepad, sound and full screen, and remembers the game', () => {
    show(<EmulatorModal item={doom} onClose={vi.fn()} />);
    const frame = document.querySelector('iframe') as HTMLIFrameElement;
    expect(frame.getAttribute('allow')).toBe('autoplay; fullscreen; gamepad');
    expect(store.get(recentGamesAtom)).toEqual([doom]);
  });

  it('never hides the frame, because its load event can come long after the game', () => {
    show(<EmulatorModal item={doom} onClose={vi.fn()} />);
    const frame = document.querySelector('iframe') as HTMLIFrameElement;
    expect(frame.className).not.toContain('opacity-0');
    expect(screen.getByText('modals:emulator.loading')).toBeTruthy();
    fireEvent.load(frame);
    expect(screen.queryByText('modals:emulator.loading')).toBeNull();
  });

  it('fits the fixed picture of a DOS game into the window, and shows it unscaled on request', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
    show(<EmulatorModal item={doom} onClose={vi.fn()} />);
    const frame = document.querySelector('iframe') as HTMLIFrameElement;
    expect(frame.style.width).toBe('640px');
    expect(frame.style.transform).toContain('scale(0.5)');
    const button = screen.getByRole('button', { name: 'modals:emulator.originalSize' });
    fireEvent.click(button);
    expect(button.isConnected).toBe(true);
    expect(document.querySelector('iframe')).toBe(frame);
    expect(frame.style.transform).toBe('');
  });

  it('leaves the picture alone if its size is not known', () => {
    show(<EmulatorModal item={defender} onClose={vi.fn()} />);
    expect(document.querySelector('iframe')?.style.transform).toBe('');
    expect(screen.queryByRole('button', { name: 'modals:emulator.originalSize' })).toBeNull();
  });

  it.each([
    [doom, 'modals:emulator.needsKeyboard'],
    [defender, 'modals:emulator.unchecked'],
  ])('says on a phone what the game needs before it loads', (game, note) => {
    setTouchOnly(true);
    show(<EmulatorModal item={game} onClose={vi.fn()} />);
    expect(screen.getByText(note)).toBeTruthy();
    expect(document.querySelector('iframe')).toBeNull();
    expect(store.get(recentGamesAtom)).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'modals:emulator.startAnyway' }));
    expect(document.querySelector('iframe')).toBeTruthy();
  });
});

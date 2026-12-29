import { createStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getItemMetadata } from '@/services/archiveService';
import { activeViewAtom, modalAtom, profileReturnViewAtom, selectedProfileAtom } from '@/store/app';
import { addDialogStep, startAppHistory } from '@/store/appHistory';
import {
  defaultFacets,
  facetsAtom,
  isBrowsingAllAtom,
  searchNavigationPendingAtom,
  searchQueryAtom,
  showResultsAtom,
} from '@/store/search';
import { type ArchiveItemSummary, type ConfirmationOptions, MediaType } from '@/types';
import { leavePage } from '@/utils/leavePage';

vi.mock('@/services/archiveService', () => ({ getItemMetadata: vi.fn() }));

const item = (identifier: string) =>
  ({ identifier, title: identifier, mediatype: 'movies' }) as ArchiveItemSummary;

let store: ReturnType<typeof createStore>;
let stop: () => void;

const open = (address: string) => {
  window.history.pushState(null, '', address);
  store = createStore();
  const view = new URLSearchParams(window.location.search).get('view');
  if (view) store.set(activeViewAtom, view as 'movies');
  stop = startAppHistory(store);
};
/** Everything that happens in one go ends up in one step. */
const settle = () => new Promise((done) => setTimeout(done, 0));
const go = async (steps: number) => {
  await settle();
  const arrived = new Promise((done) => window.addEventListener('popstate', done, { once: true }));
  window.history.go(steps);
  await arrived;
  await settle();
};
const address = () => window.location.search;
/** The steps that this test added. */
const count = async (action: () => void) => {
  await settle();
  const before = window.history.length;
  action();
  await settle();
  return window.history.length - before;
};

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  vi.mocked(getItemMetadata).mockReset();
});
afterEach(() => stop());

describe('pages', () => {
  it('adds a step for every area and goes back through them', async () => {
    open('/');
    for (const view of ['movies', 'audio', 'books'] as const) {
      store.set(activeViewAtom, view);
      await settle();
    }
    expect(address()).toBe('?view=books');
    await go(-1);
    expect(store.get(activeViewAtom)).toBe('audio');
    await go(-1);
    expect(store.get(activeViewAtom)).toBe('movies');
    await go(1);
    expect(store.get(activeViewAtom)).toBe('audio');
    await go(-2);
    expect(store.get(activeViewAtom)).toBe('explore');
    expect(address()).toBe('');
  });

  it('keeps parameters that belong to others and falls back to Discover for unknown areas', async () => {
    open('/?view=settings&return-marker=fixture');
    expect(address()).toBe('?view=settings&return-marker=fixture');
    stop();
    window.history.replaceState(null, '', '/?view=nowhere');
    store = createStore();
    stop = startAppHistory(store);
    expect(store.get(activeViewAtom)).toBe('explore');
    expect(address()).toBe('');
  });

  it('names the area when somebody starts elsewhere, so that back and reload find it', async () => {
    localStorage.setItem('app-settings-v2', JSON.stringify({ defaultView: 'library' }));
    window.history.pushState(null, '', '/');
    store = createStore();
    store.set(activeViewAtom, 'library');
    stop = startAppHistory(store);
    expect(address()).toBe('?view=library');
    store.set(activeViewAtom, 'explore');
    await settle();
    expect(address()).toBe('?view=explore');
    await go(-1);
    expect(store.get(activeViewAtom)).toBe('library');
  });

  it('opens a linked search in Discover, whatever area somebody starts with', () => {
    window.history.pushState(null, '', '/?q=moon');
    store = createStore();
    store.set(activeViewAtom, 'library');
    stop = startAppHistory(store);
    expect(store.get(activeViewAtom)).toBe('explore');
    expect(store.get(searchQueryAtom)).toBe('moon');
  });

  it('brings a profile back', async () => {
    open('/');
    const profile = { name: 'Jason', searchIdentifier: 'jason', type: 'uploader' as const };
    store.set(selectedProfileAtom, profile);
    store.set(activeViewAtom, 'uploaderDetail');
    await settle();
    store.set(selectedProfileAtom, null);
    store.set(activeViewAtom, 'movies');
    await go(-1);
    expect(store.get(activeViewAtom)).toBe('uploaderDetail');
    expect(store.get(selectedProfileAtom)).toEqual(profile);
  });

  it('brings back where a profile was opened from', async () => {
    open('/');
    for (const [from, name] of [
      ['movies', 'a'],
      ['audio', 'b'],
    ] as const) {
      store.set(activeViewAtom, from);
      await settle();
      store.set(profileReturnViewAtom, from);
      store.set(selectedProfileAtom, { name, searchIdentifier: name, type: 'uploader' });
      store.set(activeViewAtom, 'uploaderDetail');
      await settle();
    }
    expect(store.get(profileReturnViewAtom)).toBe('audio');
    await go(-2);
    expect(store.get(selectedProfileAtom)?.name).toBe('a');
    expect(store.get(profileReturnViewAtom)).toBe('movies');
  });

  it('keeps its step when a link leads to a place on the page', async () => {
    open('/?view=movies');
    window.history.pushState(null, '', '#main-content');
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await settle();
    expect(store.get(activeViewAtom)).toBe('movies');
    store.set(activeViewAtom, 'audio');
    await go(-1);
    expect(store.get(activeViewAtom)).toBe('movies');
  });
});

describe('search', () => {
  it('reads search and filters of a link and leaves bad values out', () => {
    open(
      '/?q=moon&mediaType=audio,bogus&availability=free&language=German&yearStart=1900&yearEnd=x&collection=foo&sort=newest',
    );
    expect(store.get(searchQueryAtom)).toBe('moon');
    expect(store.get(facetsAtom)).toEqual({
      mediaType: new Set(['audio']),
      availability: 'free',
      language: 'German',
      yearStart: 1900,
      yearEnd: undefined,
      collection: 'foo',
      sort: 'newest',
    });
    expect(address()).toBe(
      '?q=moon&mediaType=audio&availability=free&language=German&yearStart=1900&collection=foo&sort=newest',
    );
  });

  it('makes one step of a search that is being typed, and a new one after it was sent', async () => {
    open('/');
    const type = (text: string) => () => store.set(searchQueryAtom, text);
    expect(await count(type('m'))).toBe(1);
    expect(await count(type('mo'))).toBe(0);
    expect(await count(type('moon'))).toBe(0);
    expect(address()).toBe('?q=moon');
    expect(await count(() => store.set(showResultsAtom))).toBe(0);
    expect(await count(type('moons'))).toBe(1);
    await go(-1);
    expect(store.get(searchQueryAtom)).toBe('moon');
    await go(-1);
    expect(store.get(searchQueryAtom)).toBe('');
    expect(address()).toBe('');
  });

  it('takes a filter back', async () => {
    open('/?q=moon');
    store.set(facetsAtom, { ...defaultFacets, mediaType: new Set([MediaType.Audio]) });
    await settle();
    expect(address()).toBe('?q=moon&mediaType=audio');
    await go(-1);
    expect(store.get(facetsAtom).mediaType.size).toBe(0);
    expect(store.get(searchQueryAtom)).toBe('moon');
  });

  it('returns from another area to the finds', async () => {
    open('/?q=moon&mediaType=movies');
    store.set(activeViewAtom, 'audio');
    await go(-1);
    expect(address()).toBe('?q=moon&mediaType=movies');
    expect(store.get(searchQueryAtom)).toBe('moon');
  });

  it('starts a search from another area in one step', async () => {
    open('/?view=movies');
    const added = await count(() => {
      store.set(searchQueryAtom, 'sun');
      store.set(searchNavigationPendingAtom, true);
      store.set(activeViewAtom, 'explore');
    });
    expect(added).toBe(1);
    expect(address()).toBe('?q=sun');
    await go(-1);
    expect(store.get(activeViewAtom)).toBe('movies');
  });

  it('keeps a search that was sent when somebody types on', async () => {
    open('/?q=moon');
    store.set(searchQueryAtom, 'sun');
    store.set(searchNavigationPendingAtom, true);
    await settle();
    expect(await count(() => store.set(searchQueryAtom, 'suns'))).toBe(1);
    await go(-1);
    expect(store.get(searchQueryAtom)).toBe('sun');
  });

  it('goes back to all finds in another order', async () => {
    open('/');
    store.set(isBrowsingAllAtom, true);
    for (const sort of ['popular', 'newest'] as const) {
      store.set(facetsAtom, { ...defaultFacets, sort });
      await settle();
    }
    await go(-1);
    expect(store.get(facetsAtom).sort).toBe('popular');
    expect(store.get(isBrowsingAllAtom)).toBe(true);
  });

  it('goes back from all finds to the start page', async () => {
    open('/');
    store.set(showResultsAtom);
    await settle();
    expect(address()).toBe('?browse=all');
    await go(-1);
    expect(store.get(isBrowsingAllAtom)).toBe(false);
    await go(1);
    expect(store.get(isBrowsingAllAtom)).toBe(true);
  });
});

describe('dialogs', () => {
  it('closes the open find before it leaves the page, and opens it again on forward', async () => {
    open('/?view=movies');
    store.set(modalAtom, { type: 'itemDetail', item: item('a') });
    await settle();
    expect(address()).toBe('?view=movies&modal=itemDetail&id=a');
    await go(-1);
    expect(store.get(modalAtom).type).toBe('none');
    expect(address()).toBe('?view=movies');
    await go(1);
    expect(store.get(modalAtom)).toEqual({ type: 'itemDetail', item: item('a') });
    expect(getItemMetadata).not.toHaveBeenCalled();
  });

  it('takes the step away when a dialog is closed by its button', async () => {
    open('/?view=movies');
    store.set(activeViewAtom, 'audio');
    await settle();
    store.set(modalAtom, { type: 'commandPalette' });
    await settle();
    store.set(modalAtom, { type: 'none' });
    await vi.waitFor(() => expect(address()).toBe('?view=audio'));
    await go(-1);
    expect(store.get(activeViewAtom)).toBe('movies');
  });

  it('stays on the page when a dialog closes whose step the browser refused', async () => {
    open('/?view=movies');
    await settle();
    const goBack = vi.spyOn(window.history, 'go');
    const refuse = vi.spyOn(window.history, 'pushState').mockImplementation(() => {
      throw new DOMException('Too many calls', 'SecurityError');
    });
    store.set(modalAtom, { type: 'commandPalette' });
    await settle();
    expect(refuse).toHaveBeenCalled();
    refuse.mockRestore();
    store.set(modalAtom, { type: 'none' });
    await settle();
    expect(goBack).not.toHaveBeenCalled();
    goBack.mockRestore();
    expect(await count(() => store.set(activeViewAtom, 'audio'))).toBe(1);
    expect(address()).toBe('?view=audio');
  });

  it('goes from find to find and back, and closes all at once', async () => {
    open('/?view=movies');
    for (const id of ['a', 'b', 'c']) {
      store.set(modalAtom, { type: 'itemDetail', item: item(id) });
      await settle();
    }
    await go(-1);
    expect(store.get(modalAtom)).toMatchObject({ item: { identifier: 'b' } });
    store.set(modalAtom, { type: 'none' });
    await vi.waitFor(() => expect(address()).toBe('?view=movies'));
    await go(1);
    expect(store.get(modalAtom)).toMatchObject({ item: { identifier: 'a' } });
  });

  it('puts the new page in the place of a dialog that led to it', async () => {
    open('/?view=movies');
    store.set(modalAtom, { type: 'itemDetail', item: item('a') });
    await settle();
    const added = await count(() => {
      store.set(modalAtom, { type: 'none' });
      store.set(activeViewAtom, 'audio');
    });
    expect(added).toBe(0);
    expect(address()).toBe('?view=audio');
    await go(-1);
    expect(store.get(activeViewAtom)).toBe('movies');
    expect(store.get(modalAtom).type).toBe('none');
  });

  it('puts a page below a linked find', async () => {
    vi.mocked(getItemMetadata).mockResolvedValue({
      metadata: { identifier: 'foo', title: 'Foo', mediatype: 'movies' },
      files: [],
    } as never);
    open('/?view=movies&modal=itemDetail&id=foo');
    expect(address()).toBe('?view=movies&modal=itemDetail&id=foo');
    await vi.waitFor(() =>
      expect(store.get(modalAtom)).toMatchObject({ item: { identifier: 'foo' } }),
    );
    await go(-1);
    expect(address()).toBe('?view=movies');
    expect(store.get(modalAtom).type).toBe('none');
  });

  it('tidies up a linked find that does not exist, and dialogs it does not know', async () => {
    vi.mocked(getItemMetadata).mockRejectedValue(new Error('missing'));
    open('/?view=movies&modal=itemDetail&id=gone');
    await vi.waitFor(() => expect(address()).toBe('?view=movies'));
    stop();
    open('/?modal=secret&id=1');
    expect(address()).toBe('');
  });

  /** Opens a link to a find that arrives only when the returned function is called. */
  const openLateFind = () => {
    let answer: (value: never) => void = () => undefined;
    vi.mocked(getItemMetadata).mockReturnValue(
      new Promise((done) => {
        answer = done;
      }),
    );
    open('/?view=movies&modal=itemDetail&id=late');
    return async () => {
      answer({ metadata: { identifier: 'late', title: 'Late', mediatype: 'movies' } } as never);
      await settle();
    };
  };

  it('keeps the find that somebody chose while a linked one was loading', async () => {
    const arrive = openLateFind();
    await settle();
    store.set(modalAtom, { type: 'itemDetail', item: item('chosen') });
    await settle();
    expect(address()).toBe('?view=movies&modal=itemDetail&id=chosen');
    await arrive();
    expect(store.get(modalAtom)).toEqual({ type: 'itemDetail', item: item('chosen') });
    expect(address()).toBe('?view=movies&modal=itemDetail&id=chosen');
  });

  it('does not open a linked find on another page', async () => {
    const arrive = openLateFind();
    await settle();
    store.set(activeViewAtom, 'audio');
    await settle();
    expect(address()).toBe('?view=audio');
    await arrive();
    expect(store.get(modalAtom).type).toBe('none');
    expect(address()).toBe('?view=audio');
  });

  it('does not open a find that arrives after going back', async () => {
    const arrive = openLateFind();
    await go(-1);
    await arrive();
    expect(store.get(modalAtom).type).toBe('none');
    expect(address()).toBe('?view=movies');
  });

  it('cancels a question on back and does not ask it again on forward', async () => {
    open('/?view=library');
    const options = { onCancel: vi.fn(), onConfirm: vi.fn() } as unknown as ConfirmationOptions;
    store.set(modalAtom, { type: 'confirmation', options });
    await settle();
    expect(address()).toBe('?view=library');
    await go(-1);
    expect(options.onCancel).toHaveBeenCalledTimes(1);
    expect(options.onConfirm).not.toHaveBeenCalled();
    expect(store.get(modalAtom).type).toBe('none');
    await go(1);
    expect(store.get(modalAtom).type).toBe('none');
    expect(store.get(activeViewAtom)).toBe('library');
  });

  it('does not call back a page that is being loaded again while its dialog closes', async () => {
    open('/?view=settings');
    const options = { onConfirm: vi.fn() } as unknown as ConfirmationOptions;
    store.set(modalAtom, { type: 'confirmation', options });
    await settle();
    const goBack = vi.spyOn(window.history, 'go');
    // Long ago, so that the next test is not on a page that is being left.
    const clock = vi.spyOn(performance, 'now').mockReturnValue(-1_000_000);
    const reload = vi.fn();
    leavePage(reload);
    store.set(modalAtom, { type: 'none' });
    await settle();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(goBack).not.toHaveBeenCalled();
    goBack.mockRestore();
    clock.mockRestore();
  });

  it('closes the dialogs of a view one by one, the last one first', async () => {
    open('/?view=library');
    const closed: string[] = [];
    const add = (name: string) => {
      const remove = addDialogStep(() => {
        closed.push(name);
        remove();
      });
    };
    add('below');
    await settle();
    add('above');
    await go(-1);
    expect(closed).toEqual(['above']);
    await go(-1);
    expect(closed).toEqual(['above', 'below']);
    expect(store.get(activeViewAtom)).toBe('library');
  });

  it('gives a dialog that refuses to close its step back', async () => {
    open('/?view=scriptorium');
    const close = vi.fn();
    const remove = addDialogStep(close);
    await go(-1);
    expect(close).toHaveBeenCalledTimes(1);
    await new Promise((done) => setTimeout(done, 250));
    await go(-1);
    expect(close).toHaveBeenCalledTimes(2);
    expect(store.get(activeViewAtom)).toBe('scriptorium');
    remove();
  });
});

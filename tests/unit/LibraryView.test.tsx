import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, expect, it, vi } from 'vitest';
import { ModalManager } from '@/components/ModalManager';
import { ToastProvider } from '@/contexts/ToastContext';
import LibraryView from '@/pages/LibraryView';
import { activeViewAtom, modalAtom } from '@/store/app';
import {
  libraryItemsAtom,
  savedSearchesAtom,
  updateLibraryItemNotesAtom,
  userCollectionsAtom,
} from '@/store/favorites';
import { type LibraryItem, MediaType } from '@/types';

const screenSize = vi.hoisted(() => ({ isWide: true }));
vi.mock('@/hooks/useMediaQuery', () => ({
  WIDE_LAYOUT: 'wide',
  SIDE_NAV_LAYOUT: 'side',
  useMediaQuery: () => screenSize.isWide,
}));
vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string, values?: { name?: string }) =>
    values?.name ? `${key} ${values.name}` : key;
  return { useLanguage: () => ({ language: 'en', t }) };
});

const saved = (identifier: string, tags: string[] = []): LibraryItem => ({
  identifier,
  title: identifier,
  publicdate: '',
  mediatype: MediaType.Texts,
  notes: '',
  tags,
  collections: [],
  addedAt: 0,
});

let store = createStore();
const show = () =>
  render(
    <Provider store={store}>
      <ToastProvider>
        <LibraryView />
        <ModalManager />
      </ToastProvider>
    </Provider>,
  );
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  localStorage.clear();
  screenSize.isWide = true;
  store = createStore();
  store.set(libraryItemsAtom, { Emma: saved('Emma', ['novel']), Dracula: saved('Dracula') });
  store.set(userCollectionsAtom, [{ id: 'c', name: 'Trip', itemIdentifiers: ['Emma'] }]);
});

it('leads from an empty library to the finds', () => {
  store.set(libraryItemsAtom, {});
  show();
  press('favorites:library.explore');
  expect(store.get(activeViewAtom)).toBe('explore');
});

it('renames a collection without a mouse pointer over it', () => {
  show();
  press(/^Trip/);
  press('favorites:library.rename');
  const field = screen.getByRole('textbox', { name: 'favorites:modals.newCollectionName' });
  fireEvent.change(field, { target: { value: 'Journey' } });
  press('common:save');
  expect(store.get(userCollectionsAtom)[0].name).toBe('Journey');
  // The field is gone, so the focus goes back to where it came from.
  expect(document.activeElement?.textContent).toBe('favorites:library.rename');
});

it('takes a find out of a collection, but not out of the library', () => {
  show();
  press(/^Trip/);
  press('favorites:library.select');
  fireEvent.click(screen.getByRole('checkbox', { name: /Emma/ }));
  press('favorites:library.takeOut');
  // The shelf is empty now, and the focus is at the text that says so.
  expect(document.activeElement?.textContent).toContain('favorites:library.emptyShelfTitle');
  expect(store.get(userCollectionsAtom)[0].itemIdentifiers).toEqual([]);
  expect(Object.keys(store.get(libraryItemsAtom))).toHaveLength(2);
});

it('goes back to the overview when the open collection is deleted', async () => {
  show();
  press(/^Trip/);
  press('common:delete');
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'common:delete' }));
  expect(store.get(userCollectionsAtom)).toEqual([]);
  expect(await screen.findByRole('region', { name: 'favorites:library.latest' })).toBeTruthy();
});

it('opens the shelves and the details as dialogs on a phone', () => {
  screenSize.isWide = false;
  show();
  press(/^favorites:library.shelfNamed/);
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: /favorites:library.all/ }),
  );
  expect(screen.queryByRole('dialog')).toBeNull();
  press(/^Emma/);
  expect(screen.getByRole('dialog', { name: 'Emma' })).toBeTruthy();
});

it('hands finds without tags to the sorting by AI', () => {
  show();
  press('favorites:library.ai.sortUntagged');
  expect(store.get(modalAtom)).toEqual({ type: 'magicOrganize', itemIds: ['Dracula'] });
});

it('reaches collections on a phone while no find is saved', () => {
  screenSize.isWide = false;
  store.set(libraryItemsAtom, {});
  show();
  press(/^favorites:library.shelfNamed/);
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Trip/ }));
  expect(screen.getByRole('button', { name: 'favorites:library.rename' })).toBeTruthy();
});

it.each([MediaType.Web, MediaType.Collection])(
  'has a shelf for saved finds of the kind %s',
  (mediatype) => {
    store.set(libraryItemsAtom, { site: { ...saved('site'), mediatype } });
    show();
    press(new RegExp(`^favorites:library.kinds.${mediatype}`));
    expect(screen.getByRole('button', { name: /^site/ })).toBeTruthy();
  },
);

it('closes the shelves before it asks for the name of a new collection', () => {
  screenSize.isWide = false;
  show();
  press(/^favorites:library.shelfNamed/);
  fireEvent.click(screen.getByRole('button', { name: 'favorites:library.newCollection' }));
  expect(screen.queryByRole('dialog', { name: 'favorites:library.shelves' })).toBeNull();
  expect(store.get(modalAtom)).toEqual({ type: 'newCollection' });
});

it('keeps the shelf open while looking at the people', () => {
  show();
  press(/^Trip/);
  fireEvent.click(screen.getByRole('tab', { name: 'favorites:library.people' }));
  fireEvent.click(screen.getByRole('tab', { name: 'favorites:library.finds' }));
  expect(screen.getByRole('button', { name: 'favorites:library.rename' })).toBeTruthy();
});

it('gives the focus back to the button after removing some finds', async () => {
  show();
  press(/^favorites:library.all/);
  press('favorites:library.select');
  fireEvent.click(screen.getByRole('checkbox', { name: /Emma/ }));
  press('common:delete');
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'common:delete' }));
  await waitFor(() => expect(document.activeElement?.textContent).toBe('favorites:library.select'));
});

it('keeps a search as a shelf of its own', () => {
  show();
  press(/^favorites:library.all /);
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'emma' } });
  press('favorites:library.searches.keep');
  press(/^emma/);
  expect(screen.getByRole('heading', { level: 2, name: 'emma' })).toBeTruthy();
  expect(screen.getAllByRole('button', { name: /^Emma/ })).toHaveLength(1);
  expect(screen.queryByRole('button', { name: /^Dracula/ })).toBeNull();
  // Looking further in it must not end up as a search of the whole library.
  const keepButton = () =>
    screen.queryByRole('button', { name: 'favorites:library.searches.keep' });
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'novel' } });
  expect(keepButton()).toBeNull();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Emma' } });
  expect(keepButton()).toBeTruthy();
  press('common:delete');
  expect(store.get(savedSearchesAtom)).toEqual([]);
  expect(screen.getByRole('region', { name: 'favorites:library.latest' })).toBeTruthy();
});

it('asks before a tag gets the name of another one', async () => {
  store.set(libraryItemsAtom, {
    Emma: saved('Emma', ['novel']),
    Dracula: saved('Dracula', ['book']),
  });
  show();
  press(/^favorites:library.tagTools.title/);
  fireEvent.click(screen.getAllByRole('button', { name: 'favorites:library.tagTools.rename' })[1]);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'book' } });
  press('common:save');
  expect(store.get(libraryItemsAtom).Emma.tags).toEqual(['novel']);
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'favorites:library.tagTools.merge' }));
  expect(store.get(libraryItemsAtom).Emma.tags).toEqual(['book']);
});

it('keeps the details open while the last note of a shelf gets replaced', () => {
  store.set(libraryItemsAtom, { Emma: { ...saved('Emma'), notes: 'Slow' } });
  show();
  press(/^favorites:library.withNotes/);
  press(/^Emma/);
  act(() => store.set(updateLibraryItemNotesAtom, { id: 'Emma', notes: '' }));
  expect(screen.getByRole('button', { name: 'favorites:library.open' })).toBeTruthy();
});

it('shows a long list bit by bit, but selects all of it', () => {
  let reachEnd = (): void => undefined;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        reachEnd = () => callback([{ isIntersecting: true }]);
      }
      observe = () => undefined;
      disconnect = () => undefined;
    },
  );
  const many = Array.from({ length: 250 }, (_, index) => saved(`find-${index}`));
  store.set(libraryItemsAtom, Object.fromEntries(many.map((item) => [item.identifier, item])));
  show();
  press(/^favorites:library.all /);
  press('favorites:library.select');
  expect(screen.getAllByRole('checkbox')).toHaveLength(100);
  act(() => reachEnd());
  expect(screen.getAllByRole('checkbox')).toHaveLength(200);
  press('common:selectAll');
  press('common:delete');
  vi.unstubAllGlobals();
  const modal = store.get(modalAtom);
  if (modal.type === 'confirmation') act(() => modal.options.onConfirm());
  expect(store.get(libraryItemsAtom)).toEqual({});
});

import { fireEvent, render, screen, within } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AddToCollectionModal } from '@/components/library/AddToCollectionModal';
import { ToastProvider } from '@/contexts/ToastContext';
import { userCollectionsAtom } from '@/store/favorites';

vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ language: 'en', t }) };
});

const NAME = 'favorites:modals.newCollectionName';
const SELECT = 'favorites:bulkActions.selectCollection';
const onClose = vi.fn();
let store: ReturnType<typeof createStore>;

const show = (names: string[]) => {
  store = createStore();
  store.set(
    userCollectionsAtom,
    names.map((name) => ({ id: name, name, itemIdentifiers: [] })),
  );
  render(
    <Provider store={store}>
      <ToastProvider>
        <AddToCollectionModal itemIds={['a', 'b']} onClose={onClose} />
      </ToastProvider>
    </Provider>,
  );
};
const submit = (label: string) => fireEvent.click(screen.getByRole('button', { name: label }));
const pick = (name: string) => {
  fireEvent.click(screen.getByLabelText(SELECT));
  fireEvent.click(
    within(screen.getByRole('group', { name: SELECT })).getByRole('button', { name }),
  );
};
const nameIt = (name: string) =>
  fireEvent.change(screen.getByLabelText(NAME), { target: { value: name } });

describe('AddToCollectionModal', () => {
  beforeEach(() => {
    localStorage.clear();
    onClose.mockClear();
  });

  it('creates the first collection right there', () => {
    show([]);
    expect(screen.queryByLabelText(SELECT)).toBeNull();
    nameIt('  Space  ');
    submit('favorites:bulkActions.createAndAdd');
    expect(store.get(userCollectionsAtom)).toMatchObject([
      { name: 'Space', itemIdentifiers: ['a', 'b'] },
    ]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not create a collection without a name', () => {
    show([]);
    nameIt('   ');
    submit('favorites:bulkActions.createAndAdd');
    expect(store.get(userCollectionsAtom)).toEqual([]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('adds to a chosen collection', () => {
    show(['Space', 'Trains']);
    expect(screen.queryByLabelText(NAME)).toBeNull();
    pick('Trains');
    submit('favorites:bulkActions.addToCollection');
    const [space, trains] = store.get(userCollectionsAtom);
    expect(space.itemIdentifiers).toEqual([]);
    expect(trains.itemIdentifiers).toEqual(['a', 'b']);
  });

  it('offers a new collection next to the ones there are', () => {
    show(['Space']);
    pick('favorites:bulkActions.newCollection');
    nameIt('Trains');
    submit('favorites:bulkActions.createAndAdd');
    expect(store.get(userCollectionsAtom)).toMatchObject([
      { name: 'Space', itemIdentifiers: [] },
      { name: 'Trains', itemIdentifiers: ['a', 'b'] },
    ]);
  });
});

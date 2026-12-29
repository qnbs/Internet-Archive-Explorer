import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import AIArchiveView from '@/pages/AIArchiveView';
import { aiArchiveAtom, deleteAIArchiveEntryAtom } from '@/store/aiArchive';
import { activeViewAtom } from '@/store/app';
import { type AIArchiveEntry, AIGenerationType } from '@/types';

const screenSize = vi.hoisted(() => ({ isWide: true }));
vi.mock('@/hooks/useMediaQuery', () => ({
  WIDE_LAYOUT: 'wide',
  SIDE_NAV_LAYOUT: 'side',
  useMediaQuery: () => screenSize.isWide,
}));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

const made = (id: string, extra: Partial<AIArchiveEntry> = {}): AIArchiveEntry => ({
  id,
  timestamp: 0,
  type: AIGenerationType.Summary,
  content: `Text ${id}`,
  language: 'en',
  tags: [],
  userNotes: '',
  ...extra,
});

let store = createStore();
const show = () =>
  render(
    <Provider store={store}>
      <ToastProvider>
        <AIArchiveView />
      </ToastProvider>
    </Provider>,
  );
/** The texts of the list, in their order. */
const texts = () => screen.queryAllByText(/^"?Text /).map((node) => node.textContent);

beforeEach(() => {
  localStorage.clear();
  screenSize.isWide = true;
  store = createStore();
  store.set(aiArchiveAtom, [
    made('A', { timestamp: 3 }),
    made('B', { timestamp: 2, type: AIGenerationType.Story, tags: ['sea'], language: 'de' }),
    made('C', { timestamp: 1, userNotes: 'whale' }),
  ]);
});

it.each([
  ['kind', /aiArchive:types.story/],
  ['tag', /^sea/],
  ['language', /^Deutsch/],
])('shows only the chosen %s', (_name, button) => {
  show();
  expect(texts()).toHaveLength(3);
  fireEvent.click(screen.getAllByRole('button', { name: button })[0]);
  expect(texts()).toHaveLength(1);
});

it('sorts the oldest first', () => {
  show();
  fireEvent.click(screen.getByRole('button', { name: 'aiArchive:filters.sort' }));
  fireEvent.click(screen.getByRole('button', { name: 'aiArchive:sort.oldest' }));
  expect(texts()[0]).toContain('C');
});

it('finds texts by the own notes', () => {
  show();
  fireEvent.change(screen.getByPlaceholderText('aiArchive:searchPlaceholder'), {
    target: { value: 'WHALE' },
  });
  expect(texts()).toHaveLength(1);
});

it('says so when nothing matches, and leads back to all texts', () => {
  show();
  fireEvent.change(screen.getByPlaceholderText('aiArchive:searchPlaceholder'), {
    target: { value: 'nothing like it' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'aiArchive:showAll' }));
  expect(texts()).toHaveLength(3);
});

it('opens a text as a dialog on a phone', () => {
  screenSize.isWide = false;
  show();
  fireEvent.click(screen.getByRole('button', { name: /Text A/ }));
  expect(within(screen.getByRole('dialog')).getByText('Text A')).toBeTruthy();
});

it('leads from an empty archive to the first story', () => {
  store.set(aiArchiveAtom, []);
  show();
  fireEvent.click(screen.getByRole('button', { name: 'aiArchive:empty.action' }));
  expect(store.get(activeViewAtom)).toBe('storyteller');
});

it('does not open a text again that was filtered away', () => {
  screenSize.isWide = false;
  show();
  fireEvent.click(screen.getByRole('button', { name: /Text A/ }));
  const search = screen.getByPlaceholderText('aiArchive:searchPlaceholder');
  fireEvent.change(search, { target: { value: 'whale' } });
  fireEvent.change(search, { target: { value: '' } });
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('keeps the keyboard in the detail area after deleting a text', () => {
  screenSize.isWide = true;
  show();
  fireEvent.click(screen.getByRole('button', { name: /Text A/ }));
  screen.getByRole('button', { name: 'aiArchive:details.delete' }).focus();
  const [entry] = store.get(aiArchiveAtom).filter(({ content }) => content === 'Text A');
  act(() => store.set(deleteAIArchiveEntryAtom, entry.id));
  expect(document.activeElement?.textContent).toBe('aiArchive:details.select');
});

it('moves the focus to the search field after "show all"', () => {
  show();
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'nothing like this' } });
  fireEvent.click(screen.getByRole('button', { name: 'aiArchive:showAll' }));
  expect(document.activeElement).toBe(search);
});

import { act, fireEvent, render, screen } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LibraryDetailPane } from '@/components/library/LibraryDetailPane';
import { libraryItemsAtom } from '@/store/favorites';
import { type LibraryItem, MediaType } from '@/types';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
}));

vi.mock('@/components/RichTextEditor', () => ({
  RichTextEditor: (props: { value: string; onChange: (value: string) => void }) => (
    <textarea value={props.value} onChange={(e) => props.onChange(e.target.value)} />
  ),
}));

const item = (identifier: string): LibraryItem => ({
  identifier,
  title: identifier,
  publicdate: '2020-01-01',
  mediatype: MediaType.Texts,
  notes: `notes of ${identifier}`,
  tags: [],
  addedAt: 0,
  collections: [],
});

const store = getDefaultStore();
const storedNotes = (id: string) => store.get(libraryItemsAtom)[id]?.notes;
// Extra props keep the test valid for the previous version of the pane.
const pane = (selectedItem: LibraryItem) => {
  const props = { selectedItem, onBack: () => undefined };
  return <LibraryDetailPane {...props} />;
};

describe('LibraryDetailPane notes', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    store.set(libraryItemsAtom, { a: item('a'), b: item('b') });
  });
  afterEach(() => {
    vi.useRealTimers();
    store.set(libraryItemsAtom, {});
  });

  it('never writes the notes of one item into the next one', () => {
    const { rerender } = render(pane(item('a')));
    rerender(pane(item('b')));
    expect(storedNotes('b')).toBe('notes of b');
  });

  it('saves notes that were typed right before closing', () => {
    const { unmount } = render(pane(item('a')));
    fireEvent.change(screen.getAllByRole('textbox').slice(-1)[0], { target: { value: 'new' } });
    unmount();
    expect(storedNotes('a')).toBe('new');
  });

  it('saves notes shortly after typing stops', () => {
    render(pane(item('a')));
    fireEvent.change(screen.getAllByRole('textbox').slice(-1)[0], { target: { value: 'new' } });
    act(() => vi.advanceTimersByTime(1100));
    expect(storedNotes('a')).toBe('new');
  });
});

import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Header } from '@/components/Header';
import { useCommandPaletteShortcut } from '@/hooks/useCommandPaletteShortcut';
import { modalAtom } from '@/store/app';
import { facetsAtom } from '@/store/search';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

const withStore = (store = createStore()) => ({
  store,
  wrapper: ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>,
});

describe('search filters', () => {
  it.each([
    ['Escape', () => fireEvent.keyDown(document, { key: 'Escape' })],
    [
      'the button that shows the finds',
      () => fireEvent.click(screen.getByRole('button', { name: 'searchPopover:showResults' })),
    ],
  ])('close with %s and give the focus back to their button', (_name, close) => {
    render(
      <Header onMenuClick={vi.fn()} onHomeClick={vi.fn()} onOpenCommandPalette={vi.fn()} />,
      withStore(),
    );
    const button = screen.getByRole('button', { name: 'header:filters' });
    fireEvent.click(button);
    screen.getAllByRole('radio')[0].focus();
    close();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});

describe('search filters and a click elsewhere', () => {
  it('keep the text that was just typed', () => {
    const { store, wrapper } = withStore();
    render(<Header onMenuClick={vi.fn()} onHomeClick={vi.fn()} onOpenCommandPalette={vi.fn()} />, {
      wrapper,
    });
    fireEvent.click(screen.getByRole('button', { name: 'header:filters' }));
    const collection = screen.getByLabelText('searchPopover:collection');
    collection.focus();
    fireEvent.change(collection, { target: { value: 'prelinger' } });
    fireEvent.mouseDown(document.body);
    expect(screen.queryByLabelText('searchPopover:collection')).toBeNull();
    expect(store.get(facetsAtom).collection).toBe('prelinger');
  });
});

describe('search filters and the keyboard', () => {
  it('close when the focus moves on', () => {
    const { wrapper } = withStore();
    render(<Header onMenuClick={vi.fn()} onHomeClick={vi.fn()} onOpenCommandPalette={vi.fn()} />, {
      wrapper,
    });
    fireEvent.click(screen.getByRole('button', { name: 'header:filters' }));
    screen.getAllByRole('radio')[0].focus();
    expect(screen.getAllByRole('radio').length).toBeGreaterThan(0);
    act(() => screen.getByRole('button', { name: 'header:openCommandPalette' }).focus());
    expect(screen.queryByRole('radio')).toBeNull();
  });
});

describe('search field', () => {
  it('keeps the focus after it has been cleared', () => {
    render(
      <Header onMenuClick={vi.fn()} onHomeClick={vi.fn()} onOpenCommandPalette={vi.fn()} />,
      withStore(),
    );
    const field = screen.getByRole('searchbox');
    fireEvent.change(field, { target: { value: 'moon' } });
    fireEvent.click(screen.getByRole('button', { name: 'common:clearSearch' }));
    expect((field as HTMLInputElement).value).toBe('');
    expect(document.activeElement).toBe(field);
  });
});

describe('command palette shortcut', () => {
  it.each([{ ctrlKey: true }, { metaKey: true }])('opens with %o and K', (modifier) => {
    const onOpen = vi.fn();
    renderHook(() => useCommandPaletteShortcut(onOpen), withStore());
    fireEvent.keyDown(window, { key: 'k', ...modifier });
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('ignores a plain K and does not replace an open dialog', () => {
    const onOpen = vi.fn();
    const options = withStore();
    options.store.set(modalAtom, { type: 'commandPalette' });
    renderHook(() => useCommandPaletteShortcut(onOpen), options);
    fireEvent.keyDown(window, { key: 'k' });
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(onOpen).not.toHaveBeenCalled();
  });
});

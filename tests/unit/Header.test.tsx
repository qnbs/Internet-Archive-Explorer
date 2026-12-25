import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Header } from '@/components/Header';
import { useCommandPaletteShortcut } from '@/hooks/useCommandPaletteShortcut';
import { modalAtom } from '@/store/app';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

const withStore = (store = createStore()) => ({
  store,
  wrapper: ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>,
});

describe('search filters', () => {
  it('close on Escape and give the focus back to their button', () => {
    render(
      <Header onMenuClick={vi.fn()} onHomeClick={vi.fn()} onOpenCommandPalette={vi.fn()} />,
      withStore(),
    );
    const button = screen.getByRole('button', { name: 'header:filters' });
    fireEvent.click(button);
    screen.getAllByRole('radio')[0].focus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('radio')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('give the focus back when the finds are shown', () => {
    render(
      <Header onMenuClick={vi.fn()} onHomeClick={vi.fn()} onOpenCommandPalette={vi.fn()} />,
      withStore(),
    );
    const button = screen.getByRole('button', { name: 'header:filters' });
    fireEvent.click(button);
    fireEvent.click(screen.getByRole('button', { name: 'searchPopover:showResults' }));
    expect(screen.queryByRole('radio')).toBeNull();
    expect(document.activeElement).toBe(button);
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

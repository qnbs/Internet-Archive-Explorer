import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AREA_GROUPS, BOTTOM_AREAS } from '@/components/navigation/areas';
import { BottomBar } from '@/components/navigation/BottomBar';
import { PhoneMenu } from '@/components/navigation/PhoneMenu';
import { SideNav } from '@/components/navigation/SideNav';
import de from '@/locales/de/sideMenu.json';
import en from '@/locales/en/sideMenu.json';
import type { View } from '@/types';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

// `uploaderDetail` opens from a profile, never from the menu. TypeScript reports a missing view.
const IN_MENU: Record<Exclude<View, 'uploaderDetail'>, true> = {
  explore: true,
  forYou: true,
  library: true,
  myArchive: true,
  uploaderHub: true,
  books: true,
  scriptorium: true,
  movies: true,
  audio: true,
  image: true,
  recroom: true,
  settings: true,
  help: true,
  storyteller: true,
  aiArchive: true,
  webArchive: true,
};

const areas = AREA_GROUPS.flatMap((group) => group.areas);
const viewNames = Object.keys(IN_MENU).sort();

afterEach(() => vi.clearAllMocks());

describe('areas', () => {
  it('lists every view exactly once', () => {
    expect(areas.map(({ view }) => view).sort()).toEqual(viewNames);
    expect(BOTTOM_AREAS).toHaveLength(5);
  });

  it.each([
    ['English', en],
    ['German', de],
  ])('has a name for every area in %s', (_language, texts) => {
    for (const { label } of areas) expect(texts[label as keyof typeof texts]).toBeTruthy();
    for (const { label } of BOTTOM_AREAS) {
      expect(texts.short[label as keyof typeof texts.short]).toBeTruthy();
    }
  });
});

describe('menus', () => {
  it.each([
    ['side navigation', SideNav],
    ['phone menu', PhoneMenu],
  ])('reaches every area from the %s', (_name, Menu) => {
    const onNavigate = vi.fn();
    render(<Menu activeView="movies" onNavigate={onNavigate} onClose={vi.fn()} />);
    for (const { label } of areas) {
      fireEvent.click(screen.getByRole('button', { name: `sideMenu:${label}` }));
    }
    const visited = onNavigate.mock.calls.map(([view]) => view).sort();
    expect(visited).toEqual(viewNames);
    const current = screen.getAllByRole('button', { current: 'page' });
    expect(current.map((button) => button.textContent)).toEqual(['sideMenu:videothek']);
  });

  it('closes the phone menu after a choice and on Escape', () => {
    const onClose = vi.fn();
    render(<PhoneMenu activeView="explore" onNavigate={vi.fn()} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'sideMenu:help' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('closes the phone menu when the side navigation takes over', () => {
    const wide = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    const matchMedia = vi.spyOn(window, 'matchMedia').mockReturnValue(wide as never);
    const onClose = vi.fn();
    render(<PhoneMenu activeView="explore" onNavigate={vi.fn()} onClose={onClose} />);
    expect(onClose).toHaveBeenCalled();
    matchMedia.mockRestore();
  });

  it('marks the current area in the bottom bar', () => {
    render(<BottomBar activeView="recroom" onNavigate={vi.fn()} />);
    const current = screen.getByRole('button', { current: 'page' });
    expect(current.textContent).toBe('sideMenu:short.recRoom');
  });
});

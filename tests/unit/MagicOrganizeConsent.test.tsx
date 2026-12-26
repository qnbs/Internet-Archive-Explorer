import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { expect, it, vi } from 'vitest';
import { MagicOrganizeModal } from '@/components/library/MagicOrganizeModal';
import { organizeLibraryItems } from '@/services/aiService';

const user = vi.hoisted(() => ({ language: 'en' }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ addToast: vi.fn() }) }));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: user.language, t: (key: string) => key }),
}));
vi.mock('@/services/aiService', () => ({
  organizeLibraryItems: vi.fn(() => new Promise(() => undefined)),
}));
vi.mock('@/store/aiAccess', async () => ({ aiReadyAtom: (await import('jotai')).atom(true) }));
vi.mock('@/store/favorites', async () => {
  const { atom } = await import('jotai');
  return {
    libraryItemsAtom: atom({ one: { title: 'Book' } }),
    userCollectionsAtom: atom([]),
    addTagsToItemsAtom: atom(null),
    addItemsToCollectionAtom: atom(null),
    createCollectionAtom: atom(null),
  };
});
it('requires an explicit action and does not resend on re-render or language change', () => {
  const view = () => (
    <StrictMode>
      <MagicOrganizeModal itemIds={['one']} onClose={vi.fn()} />
    </StrictMode>
  );
  const page = render(view());
  expect(organizeLibraryItems).not.toHaveBeenCalled();
  const ask = screen.getByRole('button', { name: 'settings:provider.suggest' });
  act(() => {
    fireEvent.click(ask);
    expect(ask.isConnected).toBe(true);
    fireEvent.click(ask);
  });
  expect(ask.isConnected).toBe(true);
  expect(ask.getAttribute('aria-disabled')).toBe('true');
  user.language = 'de';
  page.rerender(view());
  expect(organizeLibraryItems).toHaveBeenCalledTimes(1);
});

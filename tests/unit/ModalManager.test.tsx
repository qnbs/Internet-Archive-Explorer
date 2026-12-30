import { render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { expect, it, vi } from 'vitest';
import { ModalManager } from '@/components/ModalManager';
import { modalAtom } from '@/store';
import { toastAtom } from '@/store/toast';

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key }) }));
vi.mock('@/hooks/useNavigation', () => ({ useNavigation: () => ({}) }));
vi.mock('@/utils/loadPart', () => ({ loadPart: () => Promise.reject(new Error('gone')) }));

it('closes a dialog that does not load, says so, and keeps the page', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const store = createStore();
  store.set(modalAtom, { type: 'pwaInstall' });
  render(
    <Provider store={store}>
      <p>the page</p>
      <ModalManager />
    </Provider>,
  );
  await waitFor(() => expect(store.get(modalAtom).type).toBe('none'));
  expect(store.get(toastAtom)).toMatchObject({ i18nKey: 'common:hubError.description' });
  expect(screen.getByText('the page')).toBeTruthy();
});

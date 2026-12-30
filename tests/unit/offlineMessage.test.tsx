import { render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import HubErrorBoundary from '@/components/HubErrorBoundary';
import { PartFailed } from '@/components/PartFailed';
import { toastAtom } from '@/store/toast';
import texts from '../../locales/en/common.json';

/** The real texts, so that a missing one is noticed. */
const { hubError } = texts;
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string) => {
      const name = key.replace('common:hubError.', '') as keyof typeof hubError;
      return hubError[name] ?? key;
    },
  }),
}));
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

const goOnline = (isOnline: boolean) =>
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline);
const Broken = () => {
  throw new Error('gone');
};

it.each([
  [false, hubError.offlineTitle, hubError.offline],
  [true, hubError.title, hubError.description],
])('says why an area does not load, online: %s', (isOnline, title, text) => {
  goOnline(isOnline);
  render(
    <HubErrorBoundary>
      <Broken />
    </HubErrorBoundary>,
  );
  expect(screen.getByText(title)).toBeTruthy();
  expect(screen.getByText(text)).toBeTruthy();
  expect(screen.getByRole('button')).toBeTruthy();
});

it.each([
  [false, 'offline'],
  [true, 'description'],
] as const)('says why a dialog does not open, and closes it, online: %s', (isOnline, name) => {
  goOnline(isOnline);
  const store = createStore();
  const onClose = vi.fn();
  render(
    <Provider store={store}>
      <PartFailed onClose={onClose} />
    </Provider>,
  );
  expect(store.get(toastAtom)).toMatchObject({ i18nKey: `common:hubError.${name}` });
  expect(hubError[name]).toBeTruthy();
  expect(onClose).toHaveBeenCalledOnce();
});

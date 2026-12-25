import { fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AIInsightPanel } from '@/components/AIInsightPanel';
import { settingsAtom } from '@/store/settings';
import { AIGenerationType, type Language, MediaType } from '@/types';

const user = vi.hoisted(() => ({ language: 'en' as Language }));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: user.language, t: (key: string) => key }),
}));
vi.mock('@/store/geminiApiKey', async () => {
  const { atom } = await import('jotai');
  return { hasGeminiApiKeyAtom: atom(true) };
});

const items = [{ identifier: 'a', title: 'Detour', publicdate: '', mediatype: MediaType.Movies }];
const generationFn = vi.fn();
const store = createStore();
const panel = () => (
  <Provider store={store}>
    <AIInsightPanel
      buttonLabel="Suggest"
      items={items}
      generationFn={generationFn}
      generationType={AIGenerationType.MoviesInsight}
    />
  </Provider>
);

beforeEach(() => {
  user.language = 'en';
  store.set(settingsAtom, { ...store.get(settingsAtom), autoArchiveAI: false });
  generationFn.mockReset().mockResolvedValue('Two films about guilt.');
});
afterEach(() => vi.useRealTimers());

it('keeps the focus on the button while waiting, and then moves it to the text', async () => {
  let finish = (_text: string) => undefined as void;
  generationFn.mockReturnValue(new Promise<string>((resolve) => (finish = resolve)));
  render(panel());
  const button = screen.getByRole('button', { name: 'Suggest' });
  button.focus();
  fireEvent.click(button);
  fireEvent.click(button);
  expect(document.activeElement).toBe(button);
  expect(generationFn).toHaveBeenCalledTimes(1);

  finish('Two films about guilt.');
  const text = await screen.findByText('Two films about guilt.');
  expect(document.activeElement).toBe(text);
  expect(text.closest('[aria-live="polite"]')).toBeTruthy();
});

it('offers a new text on the next day', async () => {
  const view = render(panel());
  fireEvent.click(screen.getByRole('button', { name: 'Suggest' }));
  await screen.findByText('Two films about guilt.');

  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.now() + 24 * 60 * 60 * 1000);
  view.rerender(panel());
  expect(screen.getByRole('button', { name: 'Suggest' })).toBeTruthy();
});

it('forgets the error message when the language changes', async () => {
  generationFn.mockRejectedValueOnce(new Error('no'));
  const view = render(panel());
  fireEvent.click(screen.getByRole('button', { name: 'Suggest' }));
  expect(await screen.findByRole('alert')).toBeTruthy();

  user.language = 'de';
  view.rerender(panel());
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('button', { name: 'Suggest' })).toBeTruthy();
});

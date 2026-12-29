import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AIToolsTab } from '@/components/AIToolsTab';
import { answerFromText, extractEntities, getSummary } from '@/services/aiService';
import { aiArchiveAtom } from '@/store/aiArchive';
import { defaultSettings, settingsAtom } from '@/store/settings';
import { AIGenerationType, MediaType } from '@/types';
import type { AiOrigin } from '@/types/ai';

const searchAndGo = vi.hoisted(() => vi.fn());
const current = vi.hoisted(() => ({ language: 'en' }));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: current.language, t: (key: string) => key }),
}));
vi.mock('@/hooks/useSearchAndGo', () => ({ useSearchAndGo: () => searchAndGo }));
vi.mock('@/store/aiAccess', async () => {
  const { atom } = await import('jotai');
  return {
    aiReadyAtom: atom(true),
    aiSelectionAtom: atom({ provider: 'gemini', model: 'test' }),
  };
});
vi.mock('@/services/aiService', () => ({
  getSummary: vi.fn(),
  extractEntities: vi.fn(),
  answerFromText: vi.fn(),
}));

const origin = { provider: 'gemini', model: 'test' } as AiOrigin;
const item = { identifier: 'book', title: 'Book', publicdate: '', mediatype: MediaType.Texts };
const longText = 'A long text about a journey around the world. '.repeat(10);
const show = (text = longText) => {
  const onClose = vi.fn();
  const page = render(
    <AIToolsTab
      item={item}
      textContent={text}
      isLoadingText={false}
      textError={null}
      isRetrying={false}
      onRetry={vi.fn()}
      onClose={onClose}
    />,
  );
  return { ...page, onClose };
};
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  const store = getDefaultStore();
  store.set(settingsAtom, { ...defaultSettings, enableAiFeatures: true, autoArchiveAI: true });
  store.set(aiArchiveAtom, []);
});
afterEach(() => {
  cleanup();
  current.language = 'en';
  vi.clearAllMocks();
});

it('shows a stored summary again without asking twice, and writes a new one on request', async () => {
  vi.mocked(getSummary).mockImplementation(async (_text, _language, _tone, onReply) => {
    onReply?.(origin);
    return 'Once around the world.';
  });
  const page = show();
  press('aiTools:summary.start');
  await screen.findByText('Once around the world.');
  page.unmount();

  show();
  expect(screen.getByText('Once around the world.')).toBeTruthy();
  expect(getSummary).toHaveBeenCalledTimes(1);
  press('aiTools:summary.again');
  await waitFor(() => expect(getSummary).toHaveBeenCalledTimes(2));
});

it('stops the request when people cancel or leave', async () => {
  const signals: (AbortSignal | undefined)[] = [];
  vi.mocked(getSummary).mockImplementation((_text, _language, _tone, _onReply, signal) => {
    signals.push(signal);
    return new Promise(() => undefined);
  });
  const page = show();
  press('aiTools:summary.start');
  press('common:cancel');
  expect(signals[0]?.aborted).toBe(true);
  press('aiTools:summary.start');
  page.unmount();
  expect(signals[1]?.aborted).toBe(true);
  expect(getDefaultStore().get(aiArchiveAtom)).toEqual([]);
});

it('does not ask about a text that is read in a moment', () => {
  show('Short.');
  expect(screen.getByText('aiTools:summary.tooShort')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'aiTools:summary.start' })).toBeNull();
});

it('leads from every name to more finds and names each only once', async () => {
  vi.mocked(extractEntities).mockResolvedValue({
    people: ['Phileas Fogg', 'Phileas Fogg'],
    places: ['the "Mongolia"'],
    organizations: [],
    dates: [],
  });
  const { onClose } = show();
  press('aiTools:names.start');
  await screen.findByRole('button', { name: 'Phileas Fogg' });
  expect(screen.queryByText('common:dates')).toBeNull();
  press('the "Mongolia"');
  expect(searchAndGo).toHaveBeenCalledWith('"the Mongolia"');
  expect(onClose).toHaveBeenCalled();
});

it('keeps the question when there is no answer, and never stores the error', async () => {
  vi.mocked(answerFromText).mockRejectedValueOnce(new Error('no'));
  show();
  const field = screen.getByLabelText<HTMLInputElement>('aiTools:question');
  fireEvent.change(field, { target: { value: 'Who travels?' } });
  press('aiTools:ask');
  await screen.findByRole('alert');
  expect(field.value).toBe('Who travels?');
  expect(getDefaultStore().get(aiArchiveAtom)).toEqual([]);

  vi.mocked(answerFromText).mockResolvedValueOnce('Phileas Fogg.');
  press('aiTools:ask');
  await screen.findByText('Phileas Fogg.');
  expect(screen.getByText('Who travels?')).toBeTruthy();
  expect(field.value).toBe('');
  expect(getDefaultStore().get(aiArchiveAtom)).toMatchObject([
    { type: AIGenerationType.Answer, prompt: 'Who travels?' },
  ]);
});

it('answers the same question from the archive, but not in another language', async () => {
  vi.mocked(answerFromText).mockImplementation(async (_question, _text, language, options) => {
    options?.onReply?.(origin);
    return language === 'en' ? 'A gentleman.' : 'Ein Gentleman.';
  });
  const ask = () => {
    fireEvent.change(screen.getByLabelText('aiTools:question'), { target: { value: 'Who?' } });
    press('aiTools:ask');
  };
  const page = show();
  ask();
  await screen.findByText('A gentleman.');
  page.unmount();

  const again = show();
  ask();
  expect(screen.getByText('A gentleman.')).toBeTruthy();
  expect(answerFromText).toHaveBeenCalledTimes(1);

  current.language = 'de';
  again.rerender(
    <AIToolsTab
      item={item}
      textContent={longText}
      isLoadingText={false}
      textError={null}
      isRetrying={false}
      onRetry={vi.fn()}
      onClose={vi.fn()}
    />,
  );
  expect(screen.queryByText('A gentleman.')).toBeNull();
  ask();
  await screen.findByText('Ein Gentleman.');
  expect(answerFromText).toHaveBeenCalledTimes(2);
});

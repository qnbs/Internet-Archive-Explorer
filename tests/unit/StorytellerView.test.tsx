import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import StorytellerView from '@/pages/StorytellerView';
import { AiError } from '@/services/ai/errors';
import { generateStory } from '@/services/aiService';

vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string) => key.replace('storyteller:', '');
  return { useLanguage: () => ({ language: 'de', t }) };
});
vi.mock('@/hooks/useNavigation', () => ({ useNavigation: () => ({ navigateTo: vi.fn() }) }));
vi.mock('@/store/aiAccess', async () => {
  const { atom } = await import('jotai');
  return { aiReadyAtom: atom(() => isReady), aiSelectionAtom: atom(null) };
});
vi.mock('@/services/aiService', () => ({ generateStory: vi.fn() }));

let isReady = true;
const generate = vi.mocked(generateStory);
const show = () =>
  render(
    <Provider store={createStore()}>
      <ToastProvider>
        <StorytellerView />
      </ToastProvider>
    </Provider>,
  );
const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'draft' });
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const signalOf = (call: number) => generate.mock.calls[call][3] as AbortSignal;

beforeEach(() => {
  isReady = true;
  localStorage.clear();
  generate.mockReset();
  generate.mockResolvedValue('Es war einmal.\n\nEnde.');
});

describe('StorytellerView', () => {
  it('writes a story from a draft of several lines', async () => {
    show();
    type('Ein Leuchtturm\nam Ende der Welt');
    press('write');
    await screen.findByText('Es war einmal.');
    expect(screen.getByText('Ende.')).toBeTruthy();
    expect(generate.mock.calls[0][0]).toBe('Ein Leuchtturm\nam Ende der Welt');
  });

  it('puts a suggestion into the draft, where it can be changed', () => {
    show();
    press('suggestions.lighthouse');
    expect(field().value).toBe('suggestions.lighthouse');
    press('suggestions.tape');
    expect(field().value).toBe('suggestions.tape');
    type('Meine Idee');
    press('suggestions.tape');
    expect(field().value).toBe('Meine Idee\nsuggestions.tape');
    expect(generate).not.toHaveBeenCalled();
  });

  it('adds no suggestion to a draft that has no room for it', () => {
    show();
    const long = 'x'.repeat(3990);
    type(long);
    const suggestion = screen.getByRole('button', { name: 'suggestions.tape' });
    expect(suggestion.hasAttribute('disabled')).toBe(true);
    press('suggestions.tape');
    expect(field().value).toBe(long);
  });

  it('keeps the draft and the story on this device', async () => {
    show();
    type('Ein Leuchtturm');
    press('write');
    await screen.findByText('Es war einmal.');
    cleanup();
    show();
    expect(field().value).toBe('Ein Leuchtturm');
    expect(screen.getByText('Es war einmal.')).toBeTruthy();
  });

  it('keeps the story before when the next one fails, and explains why', async () => {
    show();
    type('Ein Leuchtturm');
    press('write');
    await screen.findByText('Es war einmal.');
    generate.mockRejectedValueOnce(new AiError('RATE_LIMIT'));
    press('write');
    expect((await screen.findByRole('alert')).textContent).toContain('common:aiErrors.rateLimit');
    expect(screen.getByText('Es war einmal.')).toBeTruthy();
    expect(field().value).toBe('Ein Leuchtturm');
  });

  it('stops the request on cancel and when somebody leaves', async () => {
    generate.mockReturnValue(new Promise(() => undefined));
    const { unmount } = show();
    type('Ein Leuchtturm');
    press('write');
    press('common:cancel');
    expect(signalOf(0).aborted).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
    press('write');
    unmount();
    expect(signalOf(1).aborted).toBe(true);
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it('leads to the settings as long as no AI is set up', () => {
    isReady = false;
    show();
    expect(screen.queryByRole('button', { name: 'write' })).toBeNull();
    expect(screen.getByRole('button', { name: /openSettings/ })).toBeTruthy();
    type('Eine Idee für später');
    expect(field().value).toBe('Eine Idee für später');
  });
});

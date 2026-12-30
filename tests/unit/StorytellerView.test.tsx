import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import StorytellerView from '@/pages/StorytellerView';
import { AiError } from '@/services/ai/errors';
import { generateStory } from '@/services/aiService';
import { aiArchiveAtom } from '@/store/aiArchive';
import { modalAtom } from '@/store/app';
import { libraryItemsAtom } from '@/store/favorites';
import { type LibraryItem, MediaType } from '@/types';

vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string, values?: { title?: string }) =>
    [key.replace('storyteller:', ''), values?.title].filter(Boolean).join(' ');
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

const saved = (title: string, addedAt: number): LibraryItem => ({
  identifier: title.toLowerCase(),
  title,
  creator: ['Edison'],
  year: '1910',
  publicdate: '2004-01-01',
  mediatype: MediaType.Movies,
  notes: 'My secret note',
  tags: ['private'],
  addedAt,
  collections: [],
});
const showWithLibrary = (...titles: string[]) => {
  const store = createStore();
  const items = titles.map((title, index) => saved(title, index));
  store.set(libraryItemsAtom, Object.fromEntries(items.map((item) => [item.identifier, item])));
  render(
    <Provider store={store}>
      <ToastProvider>
        <StorytellerView />
      </ToastProvider>
    </Provider>,
  );
  return store;
};
const choose = (title: string) => {
  press('addFind');
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: new RegExp(`^${title}`) }),
  );
};

describe('finds for a story', () => {
  it('go to the provider with title, creator, kind and year, and nothing private', async () => {
    showWithLibrary('Frankenstein', 'Metropolis');
    choose('Frankenstein');
    type('A storm');
    press('write');
    await screen.findByText('Es war einmal.');
    const [prompt] = generate.mock.calls[0];
    expect(prompt).toBe(
      'A storm\n\nFINDS FROM AN ARCHIVE:\n- "Frankenstein" by Edison (movies, 1910)',
    );
    expect(localStorage.getItem('storyteller-finds')).not.toContain('secret');
  });

  it('stand below the story and can be opened, also when the next idea has others', async () => {
    const store = showWithLibrary('Frankenstein', 'Metropolis');
    choose('Frankenstein');
    type('A storm');
    press('write');
    const heading = await screen.findByText('withFinds');
    press('removeFind Frankenstein');
    choose('Metropolis');
    fireEvent.click(
      within(heading.parentElement as HTMLElement).getByRole('button', { name: /Frankenstein/ }),
    );
    expect(store.get(modalAtom)).toMatchObject({ item: { identifier: 'frankenstein' } });
  });

  it('are three at most, and only come once', () => {
    showWithLibrary('One', 'Two', 'Three', 'Four');
    press('addFind');
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Four/ }));
    press('addFind');
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: /^Four/ })).toBeNull();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Two/ }));
    choose('One');
    expect(screen.getByRole('button', { name: 'findsFull' }).hasAttribute('disabled')).toBe(true);
    press('removeFind Two');
    expect(screen.getByRole('button', { name: 'addFind' }).hasAttribute('disabled')).toBe(false);
  });

  it('show who made them before one is chosen', () => {
    showWithLibrary('Frankenstein');
    press('addFind');
    expect(within(screen.getByRole('dialog')).getByText('Edison, 1910')).toBeTruthy();
  });

  it('never lose the place of the keyboard', async () => {
    const focused = () => document.activeElement?.getAttribute('aria-label');
    const store = showWithLibrary('One', 'Two', 'Three', 'Four');
    choose('One');
    choose('Two');
    choose('Three');
    // Three are enough, the picker is switched off.
    await waitFor(() => expect(focused()).toBe('removeFind Three'));
    press('removeFind Two');
    expect(focused()).toBe('removeFind Three');
    press('removeFind Three');
    expect(focused()).toBe('removeFind One');
    act(() => store.set(libraryItemsAtom, {}));
    press('removeFind One');
    expect(document.activeElement?.tagName).toBe('FIELDSET');
  });

  it('give the focus to the last find when the library has no other', async () => {
    showWithLibrary('One');
    choose('One');
    await waitFor(() =>
      expect(document.activeElement?.getAttribute('aria-label')).toBe('removeFind One'),
    );
  });

  it('go into the AI archive with the story', async () => {
    const store = showWithLibrary('Frankenstein');
    choose('Frankenstein');
    type('A storm');
    press('write');
    await screen.findByText('Es war einmal.');
    expect(store.get(aiArchiveAtom)[0].sources).toMatchObject([{ identifier: 'frankenstein' }]);
  });

  it('are not needed: without a library the view only says how to get some', async () => {
    showWithLibrary();
    expect(screen.getByText('noFinds')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'addFind' })).toBeNull();
    type('A storm');
    press('write');
    await screen.findByText('Es war einmal.');
    expect(generate.mock.calls[0][0]).toBe('A storm');
    expect(screen.queryByText('withFinds')).toBeNull();
  });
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

describe('reading a story aloud', () => {
  const spoken: { text: string; voice?: { lang: string }; onend?: () => void }[] = [];
  const voice = (lang: string) => ({ lang, name: lang, voiceURI: lang, localService: true });

  beforeEach(() => {
    spoken.length = 0;
    // jsdom has no layout.
    Range.prototype.getBoundingClientRect = () => new DOMRect();
    Element.prototype.scrollBy = vi.fn();
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        constructor(readonly text: string) {}
      },
    );
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => [voice('en-US'), voice('de-DE')],
      speak: (utterance: (typeof spoken)[number]) => spoken.push(utterance),
      cancel: vi.fn(),
    });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  const write = async (text: string) => {
    generate.mockResolvedValue(text);
    type('Ein Schiff');
    press('write');
    await screen.findByText(text.trim().split('\n\n')[0]);
  };

  it('is offered for a finished story only', async () => {
    generate.mockReturnValue(new Promise(() => undefined));
    show();
    type('Ein Schiff');
    press('write');
    expect(screen.queryByRole('button', { name: 'readAloud:start' })).toBeNull();
  });

  it('speaks the language in which the story was written, one paragraph after the other', async () => {
    show();
    await write('  Es war einmal.\n\n\n Ende.');
    press('readAloud:start');
    expect(spoken[0]).toMatchObject({ text: 'Es war einmal.', voice: { lang: 'de-DE' } });
    act(() => spoken[0].onend?.());
    expect(spoken[1].text).toBe('Ende.');
  });

  it('can be started and ended anywhere in the story without moving the page', async () => {
    show();
    await write('Es war einmal.');
    const start = screen.getByRole('button', { name: 'readAloud:start' });
    // The place that stays below the header.
    expect(start.closest('.sticky')).not.toBeNull();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    const user = userEvent.setup();
    await user.click(start);
    const stop = screen.getByRole('button', { name: 'readAloud:stop' });
    expect(document.activeElement).toBe(stop);
    await user.click(stop);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'readAloud:start' }));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(focus).not.toHaveBeenCalledWith();
    focus.mockRestore();
  });

  it('ends when another story takes its place', async () => {
    show();
    await write('Es war einmal.');
    press('readAloud:start');
    await write('Ganz anders.');
    expect(spoken).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'readAloud:start' })).toBeTruthy();
  });

  it('asks for a voice if an older story does not know its language', () => {
    localStorage.setItem('storyteller-story', JSON.stringify({ draft: 'A', text: 'Es war.' }));
    show();
    press('readAloud:start');
    expect(spoken).toEqual([]);
    expect(screen.getByText('readAloud:unknownLanguage')).toBeTruthy();
  });
});

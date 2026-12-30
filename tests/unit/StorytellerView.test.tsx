import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

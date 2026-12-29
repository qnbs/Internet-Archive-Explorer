import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HelpView from '@/pages/HelpView';
import { activeViewAtom } from '@/store/app';
import { settingsFocusSectionAtom } from '@/store/settingsNavigation';
import { findHelp, HELP_LINKS, HELP_TOPICS } from '@/utils/helpTopics';
import { markWords } from '@/utils/markWords';

type Texts = { [key: string]: string | Texts };
const readTexts = (language: string, namespace: string): Texts =>
  JSON.parse(readFileSync(`locales/${language}/${namespace}.json`, 'utf8'));
const read = (language: string, key: string): string | undefined => {
  const [namespace, path] = key.split(':');
  let place: string | Texts | undefined = readTexts(language, namespace);
  for (const step of path.split('.')) place = typeof place === 'object' ? place[step] : undefined;
  return typeof place === 'string' ? place : undefined;
};

let language = 'de';
const translate = (key: string, values: Record<string, unknown> = {}) =>
  (read(language, key) ?? key).replace(/{{(\w+)}}/g, (_, name) => String(values[name]));
vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ t: translate, language }) }));

const store = getDefaultStore();
const searchFor = (words: string) =>
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: words } });
// The marks split a question into pieces, so its name is read from the whole text.
const question = (name: string) =>
  screen
    .getAllByRole('heading', { level: 3 })
    .find(({ textContent }) => textContent === name) as HTMLElement;
const isOpen = (name: string) => question(name).closest('details')?.open;

beforeEach(() => {
  language = 'de';
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const questions = HELP_TOPICS.flatMap((topic) => topic.questions);

describe.each(['de', 'en'])('the help texts in %s', (tongue) => {
  it('are there for every topic, question and link, and none is left over', () => {
    const { topics, questions: asked, answers, words, links } = readTexts(tongue, 'help') as Texts;
    const ids = questions.map(({ id }) => id).sort();
    expect(Object.keys(topics).sort()).toEqual(HELP_TOPICS.map(({ id }) => id).sort());
    expect(Object.keys(asked).sort()).toEqual(ids);
    expect(Object.keys(answers).sort()).toEqual(ids);
    expect(Object.keys(words).sort()).toEqual(ids);
    expect(Object.keys(links).sort()).toEqual(Object.keys(HELP_LINKS).sort());
  });

  it.each([
    ['save', 'modals:details.save'],
    ['share', 'modals:details.share'],
    ['download', 'common:files'],
    ['several', 'favorites:library.select'],
    ['several', 'favorites:bulkActions.magicOrganize'],
    ['people', 'favorites:library.people'],
    ['worksets', 'books:handoff.action'],
    ['borrow', 'books:lending.checkOnArchive'],
    ['restricted', 'itemCard:restricted'],
    ['stuck', 'settings:data.repair'],
    ['stuck', 'settings:sections.data'],
    ['install', 'settings:sections.data'],
    ['aiSetup', 'settings:sections.ai'],
    ['aiSends', 'settings:ai.autoRunEntityExtraction'],
    ['aiTrust', 'settings:ai.autoArchiveAI'],
    ['myArchive', 'sideMenu:myArchive'],
  ])('call things in "%s" as the app does (%s)', (id, key) => {
    const texts = `${read(tongue, `help:questions.${id}`)} ${read(tongue, `help:answers.${id}`)}`;
    const name = read(tongue, key);
    expect(name).toBeTruthy();
    expect(texts).toMatch(new RegExp(`[„“]${name}[“”]`));
  });
});

it('the German help says "du"', () => {
  expect(JSON.stringify(readTexts('de', 'help'))).not.toMatch(/\b(Ihnen|Ihr|Ihre[mnrs]?)\b/);
});

describe('searching the help', () => {
  it('finds answers in all topics, opens them and marks the words', () => {
    const { container } = render(<HelpView />);
    searchFor('thorium');
    expect(screen.getByRole('status').textContent).toBe('1 Antworten');
    expect(isOpen('Kann ich geliehene Bücher ohne Internet lesen?')).toBe(true);
    expect([...container.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual([
      'Thorium',
    ]);
  });

  it('leaves an answer closed if the question already shows why it was found', () => {
    render(<HelpView />);
    searchFor('profilbild');
    expect(isOpen('Wie ändere ich mein Profilbild?')).toBe(false);
  });

  it('says what to do if nothing fits', () => {
    render(<HelpView />);
    searchFor('xyzzy');
    expect(screen.getByRole('status').textContent).toContain('einzelnen Wort');
  });

  it.each(['de', 'en'])('has answers for the words it proposes in %s', (spoken) => {
    language = spoken;
    const proposed = translate('help:find.nothing').match(/[„“]\p{L}+[“”]/gu) ?? [];
    expect(proposed).toHaveLength(2);
    for (const word of proposed) {
      expect(findHelp(word.slice(1, -1), translate).length, word).toBeGreaterThan(0);
    }
  });

  it('marks words whatever their accents and capitals, and leaves the text as it is', () => {
    const text = 'Größe ändern: GROSSE Café <b>';
    for (const query of ['grosse cafe', 'ÄNDERN', '<b>', 'b', ' ']) {
      expect(
        markWords(text, query)
          .map((part) => part.text)
          .join(''),
      ).toBe(text);
    }
    const marked = markWords(text, 'cafe andern').filter(({ isMatch }) => isMatch);
    expect(marked.map((part) => part.text)).toEqual(['ändern', 'Café']);
  });
});

describe('the help view', () => {
  it('stays with the open topic when the language changes', () => {
    const { rerender } = render(<HelpView />);
    fireEvent.click(screen.getByRole('button', { name: 'Bücher ausleihen' }));
    expect(question('Wie leihe ich ein Buch aus?')).toBeTruthy();
    language = 'en';
    rerender(<HelpView />);
    expect(question('How do I borrow a book?')).toBeTruthy();
  });

  it('leads to the part of the settings that the answer is about', () => {
    render(<HelpView />);
    searchFor('gemini');
    fireEvent.click(screen.getByRole('button', { name: 'Zu „Einstellungen“' }));
    expect(store.get(activeViewAtom)).toBe('settings');
    expect(store.get(settingsFocusSectionAtom)).toBe('ai');
  });

  it('shows lists as lists', () => {
    render(<HelpView />);
    searchFor('zusammenfassen');
    expect(screen.getAllByRole('listitem', { hidden: true }).length).toBeGreaterThan(4);
  });
});

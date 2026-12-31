import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReadableText } from '@/components/scriptorium/ReadableText';
import { isPlayingAtom, isReadingAtom, pausePlayerAtom, sleepAtom } from '@/store/audioPlayer';
import { chosenVoicesAtom, readingSpeedAtom } from '@/store/readAloud';
import { forgetReadingPlaceAtom, readingPlacesAtom, STORAGE_KEY } from '@/store/readingPlaces';
import { sleepAfter } from '@/store/sleepTimer';
import { paragraphAt, paragraphsOf, sentencesOf } from '@/utils/spokenText';
import { rangeOf } from '@/utils/textPlaces';
import { languageTag, localVoices, voicesFor } from '@/utils/voices';
import en from '../../locales/en/readAloud.json';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    language: 'en',
    t: (key: string, params?: Record<string, unknown>) =>
      params ? `${key} ${Object.values(params).join('/')}` : key,
  }),
}));

type Voice = SpeechSynthesisVoice;
const voiceOf = (lang: string, extra: Partial<Voice> = {}): Voice => ({
  lang,
  name: extra.voiceURI ?? lang,
  voiceURI: lang,
  localService: true,
  default: false,
  ...extra,
});

class Utterance {
  onstart?: () => void;
  onend?: () => void;
  onerror?: () => void;
  voice?: Voice;
  rate = 1;
  constructor(readonly text: string) {}
}

let spoken: Utterance[] = [];
let voices: Voice[] = [];
let isSpeaking = true;
let reportVoices = () => undefined as void;
const cancel = vi.fn();
const last = () => spoken[spoken.length - 1];
const finishLast = () => act(() => last().onend?.());

let store = createStore();
const TEXT = 'One is here. Two is there.\n\nThe second paragraph.\n\n* * *\n\nThe end.';
const show = (language: string | undefined = 'eng', text = TEXT) =>
  render(
    <Provider store={store}>
      <ReadableText identifier="book" title="Book" text={text} language={language} />
    </Provider>,
  );
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
/** The message of the bar. The sleep timer below has one of its own. */
const status = () => screen.getAllByRole('status')[0].textContent;

// jsdom has no layout.
Range.prototype.getBoundingClientRect = () => new DOMRect();

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  store = createStore();
  spoken = [];
  cancel.mockReset();
  voices = [voiceOf('en-US'), voiceOf('de-DE')];
  isSpeaking = true;
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => voices,
    speak: (utterance: Utterance) => spoken.push(utterance),
    cancel,
    get speaking() {
      return isSpeaking;
    },
    addEventListener: (_: string, listener: () => void) => {
      reportVoices = listener;
    },
    removeEventListener: () => {
      reportVoices = () => undefined;
    },
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('what a voice gets to say', () => {
  const said = (text: string, language = 'en') =>
    paragraphsOf(text).map((paragraph) =>
      sentencesOf(text, paragraph, language).map(({ start, end }) => text.slice(start, end)),
    );

  it('goes by paragraphs and sentences, and leaves out ornaments', () => {
    expect(said(TEXT)).toEqual([
      ['One is here.', 'Two is there.'],
      ['The second paragraph.'],
      ['The end.'],
    ]);
    expect(said('\n\n  \n')).toEqual([]);
    expect(said('Größe? 42!', 'de')).toEqual([['Größe?', '42!']]);
  });

  it('does not stop after an abbreviation', () => {
    expect(said('Mr. J. Fogg lived at No. 7, Saville Row. He was rich.')).toEqual([
      ['Mr. J. Fogg lived at No. 7, Saville Row.', 'He was rich.'],
    ]);
    expect(said('Das ist z. B. Dr. Faust. Er liest.', 'de')).toEqual([
      ['Das ist z. B. Dr. Faust.', 'Er liest.'],
    ]);
    expect(said('Do it. Then leave. No. I stay.')).toEqual([
      ['Do it.', 'Then leave.', 'No.', 'I stay.'],
    ]);
  });

  it('cuts a sentence that is too long, and loses nothing', () => {
    const long = `${'Some words and more, '.repeat(40)}end.`;
    const [pieces] = said(long);
    expect(Math.max(...pieces.map((piece) => piece.length))).toBeLessThanOrEqual(220);
    expect(pieces.join('')).toBe(long);
    const [letters] = said('x'.repeat(500));
    expect(letters.join('')).toHaveLength(500);
    const [halves] = said(`${'a'.repeat(219)}𐐀${'b'.repeat(10)}`);
    expect(halves).toEqual(['a'.repeat(219), `𐐀${'b'.repeat(10)}`]);
  });

  it('finds the paragraph at a place', () => {
    const paragraphs = paragraphsOf(TEXT);
    expect([0, 27, 30, 9999].map((place) => paragraphAt(paragraphs, place))).toEqual([0, 1, 1, 2]);
    expect(paragraphAt([], 5)).toBe(0);
  });

  it('finds the words on the page also where a search has marked something', () => {
    const page = document.createElement('div');
    page.innerHTML = 'One <mark>is</mark> here.';
    expect(rangeOf(page, { start: 2, end: 9 })?.toString()).toBe('e is he');
    expect(rangeOf(page, { start: 2, end: 99 })).toBeNull();
  });
});

describe('voices', () => {
  it('takes only those that say that they speak on the device', () => {
    const unknown = { ...voiceOf('en-US'), localService: undefined } as unknown as Voice;
    const remote = voiceOf('en-US', { localService: false });
    expect(localVoices([unknown, remote, voices[0]])).toEqual([voices[0]]);
  });

  it('leaves out the variants that Chrome on Linux adds to every voice', () => {
    const plain = voiceOf('en-US', { name: 'English (America) espeak-ng' });
    const variant = voiceOf('en-US', { name: 'English (America)+Adam espeak-ng' });
    expect(localVoices([variant, plain])).toEqual([plain]);
  });

  it('prefers the region, then what the system prefers, and never another language', () => {
    const list = [
      voiceOf('de_AT'),
      voiceOf('de-CH', { default: true }),
      voiceOf('de-DE'),
      voiceOf('nl-NL'),
    ];
    expect(voicesFor(list, 'de-DE').map(({ lang }) => lang)).toEqual(['de-DE', 'de-CH', 'de_AT']);
    expect(voicesFor(list, 'de')[0].lang).toBe('de-CH');
  });

  it('prefers the script of the text, also if only the region of a voice tells it', () => {
    const first = (langs: string[], language: string) =>
      voicesFor(
        langs.map((lang) => voiceOf(lang)),
        language,
      )[0].lang;
    expect(first(['zh-CN', 'zh-TW'], 'zh-Hant')).toBe('zh-TW');
    expect(first(['sr-RS', 'sr-Latn-RS'], 'sr-Latn-RS')).toBe('sr-Latn-RS');
    expect(first(['az-AZ', 'az-Cyrl-AZ'], 'az-Cyrl')).toBe('az-Cyrl-AZ');
  });

  it('takes the region from the archive, and falls back to the language', () => {
    voices = [voiceOf('en-US', { default: true }), voiceOf('en-GB')];
    const view = show('en-GB');
    press('readAloud:start');
    expect(last().voice?.lang).toBe('en-GB');
    view.unmount();
    show('en_AU');
    press('readAloud:start');
    expect(last().voice?.lang).toBe('en-US');
  });

  it('knows no language for a private code', () => {
    expect(languageTag('x-foo')).toBeUndefined();
  });

  it('prefers no region if only the script is given', () => {
    const list = [voiceOf('en-US'), { ...voiceOf('en-GB'), default: true }];
    expect(voicesFor(list, 'en-Latn')[0].lang).toBe('en-GB');
    expect(voicesFor(list, 'en-US')[0].lang).toBe('en-US');
  });

  it('understands every way to write a language', () => {
    const written = ['eng', 'German', 'en-gb', 'en_GB', 'zh-Hans-CN', 'zh-Hant', 'Klingon', '?'];
    expect(written.map(languageTag)).toEqual([
      'en',
      'de',
      'en-GB',
      'en-GB',
      'zh-Hans-CN',
      'zh-Hant',
      undefined,
      undefined,
    ]);
  });
});

describe('reading a text aloud', () => {
  it('says one sentence after the other, and closes at the end', () => {
    show();
    expect(spoken).toEqual([]);
    press('readAloud:start');
    expect(last()).toMatchObject({ text: 'One is here.', voice: voices[0], rate: 1 });
    finishLast();
    finishLast();
    expect(last().text).toBe('The second paragraph.');
    expect(screen.getByText('readAloud:place 2/3')).toBeTruthy();
    expect(screen.getByText('2/3')).toBeTruthy();
    finishLast();
    finishLast();
    expect(spoken).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'readAloud:start' })).toBeTruthy();
    expect(store.get(isReadingAtom)).toBe(false);
  });

  it('begins with the sentence in which somebody has selected something', () => {
    show();
    const node = screen.getByText(/One is here/).firstChild as Text;
    window.getSelection()?.setBaseAndExtent(node, TEXT.indexOf('is there'), node, TEXT.length);
    press('readAloud:start');
    expect(last().text).toBe('Two is there.');
    window.getSelection()?.removeAllRanges();
  });

  it('goes on with the same sentence after a pause, and with another speed', () => {
    show();
    press('readAloud:start');
    finishLast();
    press('common:pause');
    expect(store.get(isReadingAtom)).toBe(false);
    press('readAloud:goOn');
    expect(last().text).toBe('Two is there.');
    act(() => store.set(readingSpeedAtom, 1.5));
    expect(last()).toMatchObject({ text: 'Two is there.', rate: 1.5 });
  });

  it('counts every sentence once, and ignores what comes from before', () => {
    show();
    press('readAloud:start');
    const [first] = spoken;
    act(() => {
      first.onend?.();
      first.onend?.();
      first.onerror?.();
    });
    expect(spoken.map(({ text }) => text)).toEqual(['One is here.', 'Two is there.']);
    expect(store.get(isReadingAtom)).toBe(true);
    press('readAloud:next');
    expect(last().text).toBe('The second paragraph.');
    act(() => {
      spoken[1].onend?.();
      spoken[1].onerror?.();
    });
    expect(spoken).toHaveLength(3);
    expect(status()).toBe('');
    press('readAloud:previous');
    expect(last().text).toBe('One is here.');
  });

  it('stays paused at another paragraph until somebody goes on', () => {
    show();
    press('readAloud:start');
    press('common:pause');
    press('readAloud:next');
    expect(spoken).toHaveLength(1);
    // While it reads, the place would be told over the voice.
    expect(screen.getByText('readAloud:place 2/3').getAttribute('aria-live')).toBe('polite');
    press('readAloud:goOn');
    expect(last().text).toBe('The second paragraph.');
    expect(screen.getByText('readAloud:place 2/3').getAttribute('aria-live')).toBe('off');
  });

  it('is silent as soon as the page or the text is gone', () => {
    const view = show();
    press('readAloud:start');
    cancel.mockClear();
    view.unmount();
    expect(cancel).toHaveBeenCalled();
    expect(store.get(isReadingAtom)).toBe(false);
    act(() => last().onend?.());
    expect(spoken).toHaveLength(1);
  });

  it('does not go on with another text that takes the place of this one', () => {
    const page = (text: string) => (
      <Provider store={store}>
        <ReadableText key={text} identifier="book" title="Book" text={text} language="eng" />
      </Provider>
    );
    const view = render(page('The first book.'));
    press('readAloud:start');
    view.rerender(page('The second book.'));
    expect(spoken).toHaveLength(1);
    expect(store.get(isReadingAtom)).toBe(false);
  });

  it('is silent when somebody leaves the site', () => {
    show();
    press('readAloud:start');
    cancel.mockClear();
    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });
    expect(cancel).toHaveBeenCalled();
    // The browser may bring the page back as it was.
    press('readAloud:goOn');
    expect(last().text).toBe('One is here.');
  });
});

describe('only one sound at a time', () => {
  it('silences a recording, and gives way to one without going on by itself', () => {
    store.set(isPlayingAtom, true);
    show();
    press('readAloud:start');
    expect(store.get(isPlayingAtom)).toBe(false);
    expect(spoken).toHaveLength(1);

    cancel.mockClear();
    act(() => store.set(isPlayingAtom, true));
    expect(cancel).toHaveBeenCalled();
    act(() => store.set(isPlayingAtom, false));
    expect(spoken).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'readAloud:goOn' })).toBeTruthy();
  });

  it('hands over to a second reader, such as a book that opens over the first', () => {
    const page = (hasSecond: boolean) => (
      <Provider store={store}>
        <div data-testid="first">
          <ReadableText
            identifier="first"
            title="First"
            text="The first book. It goes on."
            language="eng"
          />
        </div>
        <div data-testid="second">
          {hasSecond && (
            <ReadableText
              identifier="second"
              title="Second"
              text="The second book."
              language="eng"
            />
          )}
        </div>
      </Provider>
    );
    const pressIn = (id: string, name: string) =>
      fireEvent.click(within(screen.getByTestId(id)).getByRole('button', { name }));
    const view = render(page(false));
    pressIn('first', 'readAloud:start');
    // One that only opens and closes changes nothing.
    view.rerender(page(true));
    view.rerender(page(false));
    expect(store.get(isReadingAtom)).toBe(true);

    view.rerender(page(true));
    pressIn('second', 'readAloud:start');
    act(() => spoken[0].onerror?.());
    expect(spoken.map(({ text }) => text)).toEqual(['The first book.', 'The second book.']);
    expect(store.get(isReadingAtom)).toBe(true);
    view.rerender(page(false));
    expect(store.get(isReadingAtom)).toBe(false);
    expect(spoken).toHaveLength(2);
    pressIn('first', 'readAloud:goOn');
    expect(last().text).toBe('The first book.');
  });

  it('gives way to a film or a game', () => {
    show();
    press('readAloud:start');
    act(() => store.set(pausePlayerAtom));
    expect(store.get(isReadingAtom)).toBe(false);
  });
});

describe('without a voice that fits', () => {
  it('has the place for the message on the page before there is one', () => {
    show();
    // Screen readers miss a message that comes together with its place.
    expect(status()).toBe('');
  });

  it.each(['und', 'mul', 'zxx'])('offers every voice for "%s", which is no language', (code) => {
    show(code);
    press('readAloud:start');
    expect(status()).toBe('readAloud:unknownLanguage');
    expect(screen.getByRole('button', { name: /readAloud:voice/ })).toBeTruthy();
  });

  it('begins with the voice that somebody picks, but not once the bar is closed', () => {
    show('und');
    const pickFirst = () => {
      fireEvent.click(screen.getByRole('button', { name: /readAloud:voice/ }));
      fireEvent.click(screen.getByRole('button', { name: /^en-US/ }));
    };
    press('readAloud:start');
    act(() => vi.advanceTimersByTime(600_000));
    expect(spoken).toEqual([]);
    pickFirst();
    expect(last().voice?.voiceURI).toBe('en-US');

    cleanup();
    store = createStore();
    localStorage.clear();
    show('und');
    press('readAloud:start');
    press('readAloud:stop');
    act(() => store.set(chosenVoicesAtom, { unknown: 'en-US' }));
    expect(spoken).toHaveLength(1);
  });

  it('says so, and sends nothing to a service', () => {
    voices = [voiceOf('fr-FR', { localService: false }), voiceOf('de-DE')];
    store.set(isPlayingAtom, true);
    show('fre');
    press('readAloud:start');
    expect(status()).toBe('readAloud:noVoiceFor French');
    expect(spoken).toEqual([]);
    // Nothing is heard, so the music has no reason to stop.
    expect(store.get(isPlayingAtom)).toBe(true);
    expect(store.get(isReadingAtom)).toBe(false);
  });

  it('waits for the voices, but not forever', () => {
    voices = [];
    show();
    press('readAloud:start');
    expect(status()).toBe('readAloud:looking');
    act(() => vi.advanceTimersByTime(3000));
    expect(status()).toBe('readAloud:noVoices');
  });

  it('keeps looking if the browser reports voices and has none yet', () => {
    voices = [];
    show();
    press('readAloud:start');
    act(() => reportVoices());
    expect(status()).toBe('readAloud:looking');
    voices = [voiceOf('en-GB')];
    act(() => reportVoices());
    expect(last().text).toBe('One is here.');
  });

  it('begins when the voices come late', () => {
    voices = [];
    show();
    press('readAloud:start');
    voices = [voiceOf('en-GB')];
    act(() => vi.advanceTimersByTime(3000));
    expect(last().text).toBe('One is here.');
  });

  it('does not begin late if a recording was started in the meantime', () => {
    voices = [];
    show();
    press('readAloud:start');
    act(() => store.set(isPlayingAtom, true));
    voices = [voiceOf('en-GB')];
    act(() => vi.advanceTimersByTime(3000));
    expect(spoken).toEqual([]);
    expect(store.get(isPlayingAtom)).toBe(true);
  });

  it('leaves the recording alone that starts in the moment the voice comes', () => {
    voices = [];
    show();
    press('readAloud:start');
    voices = [voiceOf('en-GB')];
    act(() => {
      store.set(isPlayingAtom, true);
      vi.advanceTimersByTime(3000);
    });
    expect(spoken).toEqual([]);
    expect(store.get(isPlayingAtom)).toBe(true);
  });

  it('does not begin late over a film either', () => {
    voices = [];
    show();
    press('readAloud:start');
    act(() => store.set(pausePlayerAtom));
    voices = [voiceOf('en-GB')];
    act(() => vi.advanceTimersByTime(3000));
    expect(spoken).toEqual([]);
  });

  it('keeps the voices for languages apart that the app does not know', () => {
    store.set(chosenVoicesAtom, { klingon: 'de-DE' });
    const view = show('Klingon');
    press('readAloud:start');
    expect(last().voice).toBe(voices[1]);
    view.unmount();
    show('Elvish');
    press('readAloud:start');
    expect(status()).toBe('readAloud:unknownNamed Elvish');
    expect(spoken).toHaveLength(1);
  });

  it('lets somebody choose if the archive does not know the language', () => {
    show('');
    press('readAloud:start');
    expect(status()).toBe('readAloud:unknownLanguage');
    expect(spoken).toEqual([]);
    expect(screen.getByRole('button', { name: /readAloud:voice/ })).toBeTruthy();
    // They cannot be closed yet, so nothing says that they are.
    expect(screen.queryByRole('button', { name: 'readAloud:options' })).toBeNull();
  });

  it('says when a voice fails or never begins, and tries again', () => {
    show();
    press('readAloud:start');
    act(() => last().onerror?.());
    expect(status()).toBe('readAloud:failed');
    press('readAloud:goOn');
    expect(status()).toBe('');
    expect(spoken).toHaveLength(2);
    // What the sentence before still reports does not count for this one.
    finishLast();
    act(() => spoken[1].onstart?.());
    act(() => vi.advanceTimersByTime(8000));
    expect(status()).toBe('readAloud:failed');
  });

  it('says when the browser refuses at once, and tries again', () => {
    const { speak } = window.speechSynthesis;
    show();
    window.speechSynthesis.speak = () => {
      throw new Error('synthesis-unavailable');
    };
    press('readAloud:start');
    expect(status()).toBe('readAloud:failed');
    expect(store.get(isReadingAtom)).toBe(false);
    window.speechSynthesis.speak = speak;
    press('readAloud:goOn');
    expect(last().text).toBe('One is here.');
    expect(status()).toBe('');
  });

  it('notices when a voice falls silent without a word, and can try again', () => {
    show();
    press('readAloud:start');
    act(() => last().onstart?.());
    isSpeaking = false;
    act(() => vi.advanceTimersByTime(10_000));
    expect(status()).toBe('readAloud:failed');
    expect(store.get(isReadingAtom)).toBe(false);
    isSpeaking = true;
    press('readAloud:goOn');
    expect(last().text).toBe('One is here.');
    // The old voice wakes up again. It has nothing to say any more.
    act(() => spoken[0].onend?.());
    act(() => spoken[0].onerror?.());
    expect(spoken).toHaveLength(2);
    expect(store.get(isReadingAtom)).toBe(true);
  });

  it('gives a long sentence all the time it needs', () => {
    show();
    press('readAloud:start');
    act(() => last().onstart?.());
    act(() => vi.advanceTimersByTime(10 * 60_000));
    expect(status()).toBe('');
    finishLast();
    expect(last().text).toBe('Two is there.');
  });

  it.each([
    ['any voice', [], 'eng'],
    ['one for the language', ['de-DE'], 'fre'],
  ])('does not begin by itself if %s is only installed later', (_, first, language) => {
    voices = first.map((lang) => voiceOf(lang));
    show(language);
    press('readAloud:start');
    act(() => vi.advanceTimersByTime(3000));
    voices = [voiceOf('en-GB'), voiceOf('fr-FR')];
    act(() => reportVoices());
    expect(spoken).toEqual([]);
    press('readAloud:goOn');
    expect(last().text).toBe('One is here.');
  });

  it('stays silent if the voices come after the bar was closed or the page left', () => {
    voices = [];
    const view = show();
    press('readAloud:start');
    act(() => vi.advanceTimersByTime(3000));
    press('readAloud:stop');
    voices = [voiceOf('en-GB')];
    act(() => reportVoices());
    expect(spoken).toEqual([]);
    voices = [];
    const report = reportVoices;
    view.unmount();
    voices = [voiceOf('en-GB')];
    act(() => report());
    expect(spoken).toEqual([]);
  });

  it('works in a browser that cannot speak at all', () => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(window, 'speechSynthesis');
    show();
    press('readAloud:start');
    expect(status()).toBe('readAloud:noVoices');
    expect(en.noVoices).toContain('not sent to a service');
  });
});

describe('the place in a text', () => {
  const places = () => store.get(readingPlacesAtom).map(({ text, paragraph }) => [text, paragraph]);
  const readToSecondParagraph = () => {
    press('readAloud:start');
    finishLast();
    finishLast();
    expect(last().text).toBe('The second paragraph.');
  };

  it('is offered after a restart of the app, and starts there', () => {
    const view = show();
    readToSecondParagraph();
    view.unmount();
    store = createStore();
    show();
    expect(spoken).toHaveLength(3);
    press('readAloud:startAtSaved 2');
    expect(last().text).toBe('The second paragraph.');
  });

  it('is not kept for the first paragraph, and is gone at the end', () => {
    show();
    press('readAloud:start');
    expect(places()).toEqual([]);
    for (let count = 0; count < 3; count += 1) finishLast();
    expect(places()).toEqual([['book', 2]]);
    while (store.get(isReadingAtom)) finishLast();
    expect(places()).toEqual([]);
    expect(screen.queryByRole('button', { name: /startAtSaved/ })).toBeNull();
  });

  it('belongs to one version of one text', () => {
    const view = show();
    readToSecondParagraph();
    view.unmount();
    show('eng', `${TEXT} More.`);
    expect(screen.queryByRole('button', { name: /startAtSaved/ })).toBeNull();
  });

  it('can be forgotten, and the focus is not lost', () => {
    show();
    readToSecondParagraph();
    press('readAloud:stop');
    const forget = screen.getByRole('button', { name: 'readAloud:forgetSaved' });
    forget.focus();
    fireEvent.click(forget);
    expect(places()).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('[]');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'readAloud:start' }));
  });

  it('never speaks by itself, neither after a restart nor with a text that takes the place', () => {
    const view = show();
    readToSecondParagraph();
    view.unmount();
    const before = spoken.length;
    const next = show();
    next.rerender(
      <Provider store={store}>
        <ReadableText identifier="other" title="Other" text="Another. Text." language="eng" />
      </Provider>,
    );
    act(() => vi.advanceTimersByTime(60_000));
    expect(spoken).toHaveLength(before);
    expect(screen.queryByRole('button', { name: /startAtSaved/ })).toBeNull();
    expect(places()).toEqual([['book', 1]]);
  });

  it('stays forgotten, whatever the voice before still reports', () => {
    const view = show();
    readToSecondParagraph();
    press('readAloud:stop');
    press('readAloud:forgetSaved');
    for (const utterance of spoken) {
      act(() => utterance.onstart?.());
      act(() => utterance.onend?.());
    }
    act(() => vi.advanceTimersByTime(60_000));
    view.unmount();
    store = createStore();
    show();
    expect(screen.queryByRole('button', { name: /startAtSaved/ })).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBe('[]');
  });

  it('ends where the voice was last, also if that is the beginning', () => {
    show();
    readToSecondParagraph();
    press('readAloud:previous');
    expect(last().text).toBe('One is here.');
    press('readAloud:stop');
    expect(places()).toEqual([]);
    expect(screen.queryByRole('button', { name: /startAtSaved/ })).toBeNull();
  });

  it('leaves the place in another version alone, which another tab may have open', () => {
    show();
    readToSecondParagraph();
    const newer = { text: 'book', version: 'newer', paragraph: 7, usedAt: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify([newer]));
    press('readAloud:stop');
    press('readAloud:forgetSaved');
    expect(places()).toEqual([['book', 7]]);
  });

  it('keeps what changed while there was no room to store it', () => {
    const other = { text: 'other', version: '1', paragraph: 4, usedAt: 1 };
    localStorage.setItem(STORAGE_KEY, JSON.stringify([other]));
    store = createStore();
    show();
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    act(() => store.set(forgetReadingPlaceAtom, { text: 'other', version: '1' }));
    readToSecondParagraph();
    expect(places()).toEqual([['book', 1]]);
    full.mockRestore();
    finishLast();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '')).toMatchObject([
      { text: 'book', paragraph: 2 },
    ]);
  });

  it('goes on reading if there is no room to store the place', () => {
    show();
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    readToSecondParagraph();
    finishLast();
    expect(last().text).toBe('The end.');
    press('readAloud:stop');
    // Until the app is closed the place is still known.
    expect(screen.getByRole('button', { name: 'readAloud:startAtSaved 3' })).toBeTruthy();
    full.mockRestore();
  });

  it('keeps what another tab has stored, and survives damaged entries', () => {
    const other = { text: 'other', version: '1', paragraph: 4, usedAt: 1 };
    show();
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{ text: 'broken' }, other]));
    readToSecondParagraph();
    expect(places()).toEqual([
      ['book', 1],
      ['other', 4],
    ]);
  });
});

describe('the sleep timer while a text is read', () => {
  it('lets the sentence end, and keeps the place', () => {
    show();
    press('readAloud:start');
    act(() => last().onstart?.());
    act(() => store.set(sleepAtom, sleepAfter(15)));
    act(() => vi.advanceTimersByTime(15 * 60_000));
    expect(store.get(isReadingAtom)).toBe(true);
    finishLast();
    expect(spoken).toHaveLength(1);
    expect(store.get(isReadingAtom)).toBe(false);
    expect(store.get(sleepAtom)).toBeNull();
    // Whoever fell asleep hears the last sentence again.
    press('readAloud:goOn');
    expect(last().text).toBe('One is here.');
  });

  it('ends after the sentence if the speed is changed after its time', () => {
    show();
    press('readAloud:start');
    act(() => last().onstart?.());
    act(() => store.set(sleepAtom, sleepAfter(15)));
    act(() => vi.advanceTimersByTime(15 * 60_000));
    act(() => store.set(readingSpeedAtom, 1.5));
    expect(spoken).toHaveLength(2);
    finishLast();
    expect(spoken.map(({ text }) => text)).toEqual(['One is here.', 'One is here.']);
    expect(store.get(isReadingAtom)).toBe(false);
  });

  it('is over for somebody who only comes back after its time', () => {
    show();
    press('readAloud:start');
    act(() => store.set(sleepAtom, sleepAfter(15)));
    press('common:pause');
    act(() => vi.advanceTimersByTime(20 * 60_000));
    press('readAloud:goOn');
    expect(last().text).toBe('One is here.');
    finishLast();
    expect(last().text).toBe('Two is there.');
    expect(store.get(sleepAtom)).toBeNull();
  });

  it('also lets a sentence end that is too long for one breath of the voice', () => {
    const long = `${'Some words and more, '.repeat(20)}end.`;
    show('eng', `${long} Two is there.`);
    press('readAloud:start');
    act(() => last().onstart?.());
    act(() => store.set(sleepAtom, sleepAfter(15)));
    act(() => vi.advanceTimersByTime(15 * 60_000));
    while (store.get(isReadingAtom) && spoken.length < 5) finishLast();
    expect(spoken.map(({ text }) => text).join('')).toBe(long);
    expect(store.get(sleepAtom)).toBeNull();
    // Not only its last part is heard again.
    const first = spoken[0].text;
    press('readAloud:goOn');
    expect(last().text).toBe(first);
  });

  it('does not keep a text open that ends with its time', () => {
    show('eng', 'One is here.');
    press('readAloud:start');
    act(() => last().onstart?.());
    act(() => store.set(sleepAtom, sleepAfter(15)));
    act(() => vi.advanceTimersByTime(15 * 60_000));
    finishLast();
    expect(screen.getByRole('button', { name: 'readAloud:start' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'readAloud:goOn' })).toBeNull();
  });

  it('is off once its time has passed in a pause', () => {
    show();
    press('readAloud:start');
    press('readAloud:options');
    act(() => store.set(sleepAtom, sleepAfter(15)));
    press('common:pause');
    act(() => vi.advanceTimersByTime(14 * 60_000));
    expect(screen.getByText(/^readAloud:sleepAt /)).toBeTruthy();
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.queryByText(/^readAloud:sleepAt /)).toBeNull();
    expect(store.get(sleepAtom)).toBeNull();
  });

  it('leaves the end of a part to the player', () => {
    store.set(sleepAtom, 'endOfPart');
    show();
    press('readAloud:start');
    finishLast();
    expect(last().text).toBe('Two is there.');
    expect(store.get(sleepAtom)).toBe('endOfPart');
  });

  it('names the end of a part that is set in the player, and does not switch it off', () => {
    store.set(sleepAtom, 'endOfPart');
    show();
    press('readAloud:start');
    press('readAloud:options');
    expect(screen.getByText('readAloud:sleepWithPlayer')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /readAloud:sleep/ }));
    const dialog = within(screen.getByRole('dialog'));
    const own = dialog.getByRole<HTMLButtonElement>('button', {
      name: 'readAloud:sleepWithPlayer',
    });
    expect(own.disabled).toBe(true);
    expect(screen.getByText('readAloud:sleepOnlyPlayer')).toBeTruthy();
    expect(store.get(sleepAtom)).toBe('endOfPart');
  });

  it('is set next to the voice', () => {
    show();
    press('readAloud:start');
    press('readAloud:options');
    fireEvent.click(screen.getByRole('button', { name: /readAloud:sleep/ }));
    fireEvent.click(screen.getByRole('button', { name: 'readAloud:sleepMinutes 30' }));
    expect(store.get(sleepAtom)).toMatchObject({ minutes: 30 });
    expect(screen.getByText(/^readAloud:sleepAt /)).toBeTruthy();
  });
});

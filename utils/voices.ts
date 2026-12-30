import { languageCode } from './itemLanguages';

type Voice = Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'localService' | 'default'>;

/** Chrome on Linux: "English (America)+Adam espeak-ng", a hundred times for every language. */
const VARIANT = /\+\S/;

/** Android writes `de_DE`. */
const tag = (language: string) => language.replace(/_/g, '-').toLowerCase();
const primary = (language: string) => tag(language).split('-')[0];

/**
 * Voices that speak on this device. All others send the text to a service, and so may those that
 * do not say where they speak.
 */
export const localVoices = <V extends Voice>(voices: readonly V[]): V[] =>
  voices.filter(({ localService, name }) => localService === true && !VARIANT.test(name));

const localeOf = (value: string): Intl.Locale | undefined => {
  try {
    const locale = new Intl.Locale(value.replace(/_/g, '-'));
    // "zh-Hant" names a script. The region that goes with it leads to the voice.
    return locale.script ? locale.maximize() : locale;
  } catch {
    return undefined;
  }
};

/** The archive mostly writes "eng" or "English", and sometimes a region too: "en-GB". */
export const languageTag = (value: string): string | undefined => {
  const whole = languageCode(value);
  if (whole) return whole;
  const locale = localeOf(value);
  const code = locale && languageCode(locale.language);
  return code && locale.region ? `${code}-${locale.region}` : code;
};

/**
 * The voices for a language, best first: the same region, then the one the system prefers. All of
 * them if the language is not known.
 */
export const voicesFor = <V extends Voice>(voices: readonly V[], language?: string): V[] => {
  if (!language) return [...voices];
  const rank = (voice: V) => (tag(voice.lang) === tag(language) ? 2 : 0) + (voice.default ? 1 : 0);
  return voices
    .filter(({ lang }) => primary(lang) === primary(language))
    .sort((a, b) => rank(b) - rank(a));
};

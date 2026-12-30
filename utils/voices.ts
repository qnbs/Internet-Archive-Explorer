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

/** The archive mostly writes "eng" or "English", and sometimes a region too: "en-GB". */
export const languageTag = (value: string): string | undefined => {
  const [, base, region] = /^([a-z]{2,3})[-_]([a-z]{2}|[a-z]{4}|\d{3})$/i.exec(value) ?? [];
  const code = languageCode(value) ?? (base && languageCode(base));
  return code && region ? `${code}-${region}` : code;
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

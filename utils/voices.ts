import { languageCode } from './itemLanguages';

type Voice = Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'localService' | 'default'>;

/** Chrome on Linux: "English (America)+Adam espeak-ng", a hundred times for every language. */
const VARIANT = /\+\S/;

/**
 * Voices that speak on this device. All others send the text to a service, and so may those that
 * do not say where they speak.
 */
export const localVoices = <V extends Voice>(voices: readonly V[]): V[] =>
  voices.filter(({ localService, name }) => localService === true && !VARIANT.test(name));

/** Android writes `de_DE`. */
const localeOf = (value: string): Intl.Locale | undefined => {
  try {
    return new Intl.Locale(value.replace(/_/g, '-'));
  } catch {
    return undefined;
  }
};

/** The archive mostly writes "eng" or "English", and sometimes more: "en-GB", "sr-Latn". */
export const languageTag = (value: string): string | undefined => {
  const whole = languageCode(value);
  if (whole) return whole;
  const locale = localeOf(value);
  const code = locale && languageCode(locale.language);
  return code && [code, locale.script, locale.region].filter(Boolean).join('-');
};

/**
 * The voices for a language, best first: the same script, then the same region, then the one the
 * system prefers. All of them if the language is not known.
 */
export const voicesFor = <V extends Voice>(voices: readonly V[], language?: string): V[] => {
  const wanted = language && localeOf(language);
  if (!wanted) return [...voices];
  // Voices rarely name the script. "zh-TW" means "zh-Hant-TW".
  const { script, region } = wanted.maximize();
  const isRegionMeant = wanted.baseName !== wanted.language;
  const rank = ({ lang, default: isDefault }: V): number => {
    const own = localeOf(lang)?.maximize();
    return (
      Number(own?.script === script) * 4 +
      Number(isRegionMeant && own?.region === region) * 2 +
      Number(isDefault)
    );
  };
  return voices
    .filter(({ lang }) => localeOf(lang)?.language === wanted.language)
    .sort((a, b) => rank(b) - rank(a));
};

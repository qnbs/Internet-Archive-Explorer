import type { FindKind } from '@/components/shelf/finds';
import { type Availability, MediaType, type SearchSort } from '@/types';

export const KIND_OPTIONS: readonly { type: MediaType; kind: FindKind }[] = [
  { type: MediaType.Movies, kind: 'film' },
  { type: MediaType.Audio, kind: 'audio' },
  { type: MediaType.Texts, kind: 'book' },
  { type: MediaType.Image, kind: 'image' },
  { type: MediaType.Software, kind: 'game' },
];

export const AVAILABILITY_OPTIONS: readonly Availability[] = ['all', 'free', 'borrowable'];

export const SORT_OPTIONS: readonly SearchSort[] = ['relevance', 'popular', 'newest', 'oldest'];

/** The archive names languages in English; the code is for showing them in the user's language. */
const LANGUAGE_CODES: ReadonlyMap<string, string> = new Map([
  ['Arabic', 'ar'],
  ['Chinese', 'zh'],
  ['Dutch', 'nl'],
  ['English', 'en'],
  ['French', 'fr'],
  ['German', 'de'],
  ['Italian', 'it'],
  ['Japanese', 'ja'],
  ['Portuguese', 'pt'],
  ['Russian', 'ru'],
  ['Spanish', 'es'],
]);

const nameOfLanguage = (name: string, appLanguage: string): string => {
  const code = LANGUAGE_CODES.get(name) ?? /^[a-z]{2,3}$/.exec(name)?.[0];
  const names = new Intl.DisplayNames([appLanguage], { type: 'language' });
  return (code && names.of(code)) || name;
};

/**
 * `value` is the archive's name, `label` the name in the language of the app. A language that is
 * already chosen, for example by a link, stays in the list even if it is a rare one.
 */
export const languageOptions = (appLanguage: string, chosen?: string) =>
  [...new Set([...LANGUAGE_CODES.keys(), ...(chosen ? [chosen] : [])])]
    .map((value) => ({ value, label: nameOfLanguage(value, appLanguage) }))
    .sort((a, b) => a.label.localeCompare(b.label, appLanguage));

export { nameOfLanguage };

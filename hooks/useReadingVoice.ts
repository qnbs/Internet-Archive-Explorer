import { useAtom } from 'jotai';
import { useCallback, useMemo } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useLocalVoices } from '@/hooks/useLocalVoices';
import { chosenVoicesAtom } from '@/store/readAloud';
import { itemLanguageValues, nameOfLanguage } from '@/utils/itemLanguages';
import { languageTag, voicesFor } from '@/utils/voices';

/** For texts whose language the archive does not say. */
const UNKNOWN = 'unknown';

/** "Undetermined", "multiple languages" and "no language" have codes too, but no voice. */
const isLanguage = (value: string): boolean =>
  !['und', 'mul', 'zxx'].includes(languageTag(value) ?? '');

/** The archive also has languages that the app has no code for. Each keeps its own voice. */
const keyOf = (value = UNKNOWN): string => languageTag(value) ?? value.toLowerCase();

/** Why there is no voice for a text in the language `value`. */
const problemOf = (
  t: ReturnType<typeof useLanguage>['t'],
  ownLanguage: string,
  local: readonly SpeechSynthesisVoice[] | null,
  value: string | undefined,
): string => {
  if (local === null) return t('readAloud:looking');
  if (local.length === 0) return t('readAloud:noVoices');
  if (!value) return t('readAloud:unknownLanguage');
  const isKnown = languageTag(value) !== undefined;
  return t(isKnown ? 'readAloud:noVoiceFor' : 'readAloud:unknownNamed', {
    language: nameOfLanguage(value, ownLanguage),
  });
};

/**
 * The voice for the language of a text, which has nothing to do with the language of the app.
 * Only voices of this device: the text is sent to nobody.
 */
export const useReadingVoice = (itemLanguage: unknown) => {
  const { t, language: ownLanguage } = useLanguage();
  const local = useLocalVoices();
  const [chosen, setChosen] = useAtom(chosenVoicesAtom);
  const value = itemLanguageValues(itemLanguage).find(isLanguage);
  const language = value && languageTag(value);
  const voices = useMemo(() => voicesFor(local ?? [], language), [local, language]);
  const key = keyOf(value);
  const wanted = chosen[key];
  const voice =
    voices.find(({ voiceURI }) => voiceURI === wanted) ?? (language ? voices[0] : undefined);

  const pick = useCallback(
    (voiceURI: string) => setChosen((all) => ({ ...all, [key]: voiceURI })),
    [setChosen, key],
  );
  return {
    language,
    voices,
    voice,
    /** The browser is still looking for voices, or there is one to choose. */
    isVoiceToCome: local === null || voices.length > 0,
    pick,
    problem: voice ? null : problemOf(t, ownLanguage, local, value),
  };
};

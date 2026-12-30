import { useAtom } from 'jotai';
import { useCallback, useMemo } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useLocalVoices } from '@/hooks/useLocalVoices';
import { chosenVoicesAtom } from '@/store/readAloud';
import { itemLanguageValues, languageCode, nameOfLanguage } from '@/utils/itemLanguages';
import { voicesFor } from '@/utils/voices';

/** For texts whose language the archive does not say. */
const UNKNOWN = 'unknown';

/**
 * The voice for the language of a text, which has nothing to do with the language of the app.
 * Only voices of this device: the text is sent to nobody.
 */
export const useReadingVoice = (itemLanguage: unknown) => {
  const { t, language: ownLanguage } = useLanguage();
  const local = useLocalVoices();
  const [chosen, setChosen] = useAtom(chosenVoicesAtom);
  const [value] = itemLanguageValues(itemLanguage);
  const language = value && languageCode(value);
  const voices = useMemo(
    () => (language ? voicesFor(local ?? [], language) : (local ?? [])),
    [local, language],
  );
  const wanted = chosen[language ?? UNKNOWN];
  const voice =
    voices.find(({ voiceURI }) => voiceURI === wanted) ?? (language ? voices[0] : undefined);

  const problemOf = (): string | null => {
    if (voice) return null;
    if (local === null) return t('readAloud:looking');
    if (local.length === 0) return t('readAloud:noVoices');
    if (!language) return t('readAloud:unknownLanguage');
    return t('readAloud:noVoiceFor', { language: nameOfLanguage(value, ownLanguage) });
  };

  const pick = useCallback(
    (voiceURI: string) => setChosen((all) => ({ ...all, [language ?? UNKNOWN]: voiceURI })),
    [setChosen, language],
  );
  return { language, voices, voice, pick, problem: problemOf() };
};

import { useEffect, useState } from 'react';
import { localVoices } from '@/utils/voices';

/** Some browsers never say that they have no voices. */
const LONGEST_WAIT_MS = 3000;

const read = () => localVoices(window.speechSynthesis?.getVoices() ?? []);

/** The voices of this device. `null` while the browser is still looking for them. */
export const useLocalVoices = (): SpeechSynthesisVoice[] | null => {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(() => {
    const found = read();
    return found.length > 0 || !('speechSynthesis' in window) ? found : null;
  });
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const update = () =>
      setVoices((known) => {
        const found = read();
        return known === null && found.length === 0 ? null : found;
      });
    const timer = setTimeout(() => setVoices(read()), LONGEST_WAIT_MS);
    window.speechSynthesis.addEventListener?.('voiceschanged', update);
    return () => {
      clearTimeout(timer);
      window.speechSynthesis.removeEventListener?.('voiceschanged', update);
    };
  }, []);
  return voices;
};

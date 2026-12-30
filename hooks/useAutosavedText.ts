import { useCallback, useEffect, useRef, useState } from 'react';

const SAVE_DELAY_MS = 1000;
const SAVED_HINT_MS = 2000;

export type AutosaveStatus = 'idle' | 'saving' | 'saved';

/**
 * Text field state that saves itself shortly after typing stops, and at once when
 * the field or the page goes away. Only text the user typed is ever saved.
 *
 * The hook belongs to one entry. Give the component a `key` per entry so that
 * switching entries saves the old text to the old entry.
 */
export const useAutosavedText = (savedText: string, save: (text: string) => void) => {
  const [text, setText] = useState(savedText);
  const [status, setStatus] = useState<AutosaveStatus>('idle');
  const unsavedText = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  const flush = useCallback(() => {
    if (unsavedText.current === null) return;
    saveRef.current(unsavedText.current);
    unsavedText.current = null;
  }, []);

  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      clearTimeout(timer.current);
      flush();
    };
  }, [flush]);

  // Changed somewhere else, such as next to the running game. What is being typed here stays.
  // The other place may have cut off spaces. They are not worth moving the cursor for.
  useEffect(() => {
    if (unsavedText.current !== null) return;
    setText((shown) => (shown.trim() === savedText.trim() ? shown : savedText));
  }, [savedText]);

  const change = useCallback(
    (next: string) => {
      setText(next);
      setStatus('saving');
      unsavedText.current = next;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        flush();
        setStatus('saved');
        timer.current = setTimeout(() => setStatus('idle'), SAVED_HINT_MS);
      }, SAVE_DELAY_MS);
    },
    [flush],
  );

  return { text, change, status };
};

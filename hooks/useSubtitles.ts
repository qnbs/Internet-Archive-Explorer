import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { getSubtitles } from '@/services/archiveService';
import { type SubtitleFile, toWebVtt } from '@/utils/subtitles';

/** A `<track>` takes no text, only an address. It is given back as soon as nobody needs it. */
const useTextAddress = (text: string | undefined) => {
  const [address, setAddress] = useState<string>();
  useEffect(() => {
    if (!text) return;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/vtt' }));
    setAddress(url);
    return () => {
      URL.revokeObjectURL(url);
      setAddress(undefined);
    };
  }, [text]);
  return address;
};

export const loadWebVtt = async (identifier: string, name: string, signal: AbortSignal) => {
  const text = toWebVtt(await getSubtitles(identifier, name, { signal }));
  if (!text) throw new Error(`${name} holds no subtitles.`);
  return text;
};

const keyOf = ({ language, note, isAutomatic }: SubtitleFile) =>
  [language ?? note, isAutomatic].join();

/** The same file, or the one of another part that is most like it. */
const findLike = (wanted: SubtitleFile, files: readonly SubtitleFile[]) =>
  files.find(({ name }) => name === wanted.name) ??
  files.find((file) => keyOf(file) === keyOf(wanted)) ??
  files.find(({ language }) => language && language === wanted.language);

/** The texts of the film that is on. The choice stays for the next part, if that has one too. */
export const useSubtitles = (identifier: string, files: readonly SubtitleFile[]) => {
  const [wanted, setWanted] = useState<SubtitleFile | null>(null);
  // Switched off, a loaded text stays, because the menu of the film can switch it on again.
  const [isOn, setIsOn] = useState(false);
  const chosen = wanted ? findLike(wanted, files) : undefined;
  const isWanted = chosen !== undefined && isOn;
  const { data, error, refetch } = useQuery({
    queryKey: ['subtitles', identifier, chosen?.name],
    queryFn: ({ signal }) => loadWebVtt(identifier, chosen?.name ?? '', signal),
    enabled: isWanted,
  });
  return {
    chosen,
    isOn,
    setIsOn,
    address: useTextAddress(chosen ? data : undefined),
    hasFailed: isWanted && error !== null,
    retry: () => void refetch(),
    pick: (name: string) => {
      const file = files.find((own) => own.name === name);
      setIsOn(Boolean(file));
      if (file) setWanted(file);
    },
  };
};

import type React from 'react';
import { useCallback, useSyncExternalStore } from 'react';
import { TextWithStates } from '@/components/timedText/TextWithStates';
import { TimedText, type TimedTextProps } from '@/components/timedText/TimedText';
import { useTimedText } from '@/hooks/useTimedText';
import { logger } from '@/utils/logger';
import { type Cue, cueAt } from '@/utils/recordingText';
import type { SubtitleFile } from '@/utils/subtitles';

const playFrom = (screen: HTMLVideoElement, start: number) => {
  const address = screen.src;
  const go = () => {
    if (screen.src === address) screen.currentTime = start;
  };
  // Not loaded yet, the film would begin at the place where somebody left it.
  if (screen.readyState > 0) go();
  else screen.addEventListener('loadedmetadata', go, { once: true });
  screen.play().catch((error) => logger.error('Media play failed:', error));
};

type FilmLinesProps = Pick<TimedTextProps, 'cues' | 'isAutomatic'> & { screen: HTMLVideoElement };

const FilmLines: React.FC<FilmLinesProps> = ({ screen, ...text }) => {
  const follow = useCallback(
    (onChange: () => void) => {
      const events = ['timeupdate', 'seeking', 'emptied'];
      for (const name of events) screen.addEventListener(name, onChange);
      return () => {
        for (const name of events) screen.removeEventListener(name, onChange);
      };
    },
    [screen],
  );
  const current = useSyncExternalStore(follow, () => cueAt(text.cues, screen.currentTime));
  const onPick = useCallback((cue: Cue) => playFrom(screen, cue.start), [screen]);
  return <TimedText {...text} current={current} onPick={onPick} />;
};

export interface FilmTextProps {
  screen: HTMLVideoElement;
  identifier: string;
  files: readonly SubtitleFile[];
}

/** What is said in the film, to search and to play from. */
export const FilmText: React.FC<FilmTextProps> = ({ screen, identifier, files }) => {
  const text = useTimedText(identifier, files);
  return (
    <div className="flex max-h-[max(16rem,50dvh)] flex-col rounded-md border border-edge bg-panel pt-4">
      <TextWithStates text={text}>
        {(cues, isAutomatic) => (
          <FilmLines
            key={text.chosen?.name}
            screen={screen}
            cues={cues}
            isAutomatic={isAutomatic}
          />
        )}
      </TextWithStates>
    </div>
  );
};

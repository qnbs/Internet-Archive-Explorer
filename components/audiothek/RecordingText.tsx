import { atom, useAtomValue, useSetAtom } from 'jotai';
import { X } from 'lucide-react';
import type React from 'react';
import { useMemo, useRef } from 'react';
import { TextWithStates } from '@/components/timedText/TextWithStates';
import { TimedText, type TimedTextProps } from '@/components/timedText/TimedText';
import { useLanguage } from '@/hooks/useLanguage';
import { useModalFocusTrap } from '@/hooks/useModalFocusTrap';
import { useRecordingText } from '@/hooks/useTimedText';
import { currentTrackAtom, playerTimeAtom } from '@/store/audioPlayer';
import { playFromAtom } from '@/store/playFrom';
import type { PlayableTrack } from '@/types';
import { cueAt } from '@/utils/recordingText';

const AudioLines: React.FC<Pick<TimedTextProps, 'cues' | 'isAutomatic'>> = (props) => {
  const { cues } = props;
  // Only another line draws the list anew, not every moment of the recording.
  const currentAtom = useMemo(
    () => atom((get) => cueAt(cues, get(playerTimeAtom).currentTime)),
    [cues],
  );
  const playFrom = useSetAtom(playFromAtom);
  return <TimedText {...props} takesFocus current={useAtomValue(currentAtom)} onPick={playFrom} />;
};

const AudioText: React.FC<{ track: PlayableTrack }> = ({ track }) => {
  const text = useRecordingText(track);
  return (
    <TextWithStates text={text} takesFocus>
      {(cues, isAutomatic) => (
        <AudioLines key={text.chosen?.name} cues={cues} isAutomatic={isAutomatic} />
      )}
    </TextWithStates>
  );
};

/** What is said in the recording. A line leads to its place. */
export const RecordingText: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  const track = useAtomValue(currentTrackAtom);
  useModalFocusTrap({ modalRef: panelRef, isOpen: true, onClose });
  if (!track) return null;
  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('recordingText:title')}
      className="absolute bottom-full right-2 mb-2 flex max-h-[calc(100dvh-12rem)] w-[min(30rem,calc(100vw-1rem))] flex-col overflow-y-auto rounded-xl [@media(max-height:30rem)]:scroll-pt-14 border border-line bg-raised text-ink shadow-dialog animate-fade-in-left motion-reduce:animate-none sm:right-4 md:max-h-[calc(100dvh-8rem)]"
    >
      <header className="sticky top-0 z-10 mb-3 flex shrink-0 items-center justify-between gap-2 border-b border-line bg-raised py-1 pl-4 pr-2">
        <h3 className="font-bold">{t('recordingText:title')}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('recordingText:close')}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-soft hover:bg-page hover:text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>
      <AudioText key={`${track.identifier}/${track.fileName}`} track={track} />
    </div>
  );
};

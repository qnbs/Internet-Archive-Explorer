import { atom, useAtomValue, useSetAtom, useStore } from 'jotai';
import { X } from 'lucide-react';
import type React from 'react';
import { memo, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useSubtitleOptions } from '@/components/detail/subtitleLabel';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL } from '@/components/ui/formStyles';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { SearchField } from '@/components/ui/SearchField';
import { useLanguage } from '@/hooks/useLanguage';
import { useModalFocusTrap } from '@/hooks/useModalFocusTrap';
import { useRecordingText } from '@/hooks/useRecordingText';
import { currentTrackAtom, playerTimeAtom } from '@/store/audioPlayer';
import { playFromAtom } from '@/store/playFrom';
import type { PlayableTrack } from '@/types';
import { formatTime } from '@/utils/audioUtils';
import { type Cue, cueAt, searchIn } from '@/utils/recordingText';

interface LineProps {
  cue: Cue;
  index: number;
  isCurrent: boolean;
  /** The only one where the Tab key stops. The arrow keys lead to the others. */
  isStop: boolean;
  onPick: (cue: Cue) => void;
  onFocus: (index: number) => void;
}

const Line = memo<LineProps>(({ cue, index, isCurrent, isStop, onPick, onFocus }) => {
  const { t } = useLanguage();
  const time = formatTime(cue.start);
  return (
    <li className="[contain-intrinsic-size:auto_3rem] [content-visibility:auto]">
      <button
        type="button"
        tabIndex={isStop ? 0 : -1}
        data-autofocus={isStop || undefined}
        aria-current={isCurrent ? 'true' : undefined}
        aria-label={t('recordingText:playFrom', { time, text: cue.text })}
        onClick={() => onPick(cue)}
        onFocus={() => onFocus(index)}
        className="flex min-h-11 w-full gap-3 rounded-md border-l-4 border-transparent px-2 py-2 text-left hover:bg-page focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board aria-[current]:border-stripe aria-[current]:bg-label aria-[current]:text-label-ink"
      >
        <span className="min-w-11 shrink-0 text-sm font-semibold tabular-nums">{time}</span>
        <bdi className="min-w-0 break-words">{cue.text}</bdi>
      </button>
    </li>
  );
});
Line.displayName = 'Line';

const STEPS: Record<string, (from: number, last: number) => number> = {
  ArrowDown: (from, last) => Math.min(from + 1, last),
  ArrowUp: (from) => Math.max(from - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

interface LinesProps {
  cues: readonly Cue[];
  /** Which of the lines to show. */
  shown: readonly number[];
  /** Nobody is searching. */
  isWhole: boolean;
}

const Lines: React.FC<LinesProps> = ({ cues, shown, isWhole }) => {
  const { t } = useLanguage();
  const listRef = useRef<HTMLUListElement>(null);
  const store = useStore();
  const playFrom = useSetAtom(playFromAtom);
  // Only another line draws the list anew, not every moment of the recording.
  const currentAtom = useMemo(
    () => atom((get) => cueAt(cues, get(playerTimeAtom).currentTime)),
    [cues],
  );
  const current = useAtomValue(currentAtom);
  const [focused, setFocused] = useState<number>();
  const stop = [focused, current].find((own) => own !== undefined && shown.includes(own));

  // The whole text begins where the recording is. After that, nobody loses the line they are reading.
  useEffect(() => {
    if (!isWhole) return;
    listRef.current?.children[store.get(currentAtom)]?.scrollIntoView({ block: 'center' });
  }, [isWhole, currentAtom, store]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const buttons = [...(listRef.current?.querySelectorAll('button') ?? [])];
    const from = buttons.indexOf(event.target as HTMLButtonElement);
    const to = STEPS[event.key]?.(from, buttons.length - 1);
    if (from === -1 || to === undefined) return;
    event.preventDefault();
    buttons[to].focus();
  };
  return (
    <ul ref={listRef} aria-label={t('recordingText:lines')} onKeyDown={onKeyDown}>
      {shown.map((index) => (
        <Line
          key={index}
          cue={cues[index]}
          index={index}
          isCurrent={index === current}
          isStop={index === (stop ?? shown[0])}
          onPick={playFrom}
          onFocus={setFocused}
        />
      ))}
    </ul>
  );
};

/** The whole text, or the lines in which somebody finds what they are looking for. */
const Searchable: React.FC<{ cues: readonly Cue[]; isAutomatic: boolean }> = ({
  cues,
  isAutomatic,
}) => {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const phrase = useDeferredValue(query).trim();
  const search = useMemo(() => searchIn(cues), [cues]);
  const all = useMemo(() => cues.map((_, index) => index), [cues]);
  const found = useMemo(() => (phrase ? search(phrase) : undefined), [phrase, search]);
  return (
    // As high as it can be, so that the field stays in its place while somebody types. On a phone
    // that lies on its side there is no room for that, and the whole panel scrolls.
    <div className="flex h-[30rem] min-h-0 flex-col [@media(max-height:30rem)]:h-auto [@media(max-height:30rem)]:shrink-0">
      <div className="space-y-2 px-4 pb-2">
        <SearchField label={t('recordingText:search')} query={query} onChange={setQuery} />
        <p role="status" className="text-sm text-soft empty:hidden">
          {found &&
            t(found.length ? 'recordingText:found' : 'recordingText:notFound', {
              count: found.length,
            })}
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {isAutomatic && !found && (
          <p className="px-2 pb-2 text-sm text-soft">{t('recordingText:automatic')}</p>
        )}
        <Lines key={phrase} cues={cues} shown={found ?? all} isWhole={!found} />
      </div>
    </div>
  );
};

type Recording = ReturnType<typeof useRecordingText>;

const Versions: React.FC<{ recording: Recording }> = ({ recording: { texts, chosen, pick } }) => {
  const { t } = useLanguage();
  const id = useId();
  const options = useSubtitleOptions(texts);
  if (texts.length < 2) return null;
  return (
    <div className="px-4 pb-2">
      <label htmlFor={id} className={FIELD_LABEL}>
        {t('recordingText:version')}
      </label>
      <ChoiceField id={id} value={chosen?.name ?? ''} options={options} onPick={pick} />
    </div>
  );
};

const Loading: React.FC = () => {
  const { t } = useLanguage();
  return (
    // It has the focus until the lines come, which then get it.
    <div
      role="status"
      aria-busy="true"
      tabIndex={-1}
      data-autofocus
      className="space-y-2 rounded-b-xl p-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
    >
      <span className="sr-only">{t('recordingText:loading')}</span>
      {['w-full', 'w-4/5', 'w-11/12', 'w-3/5'].map((width) => (
        <div
          key={width}
          className={`h-6 animate-pulse rounded bg-line motion-reduce:animate-none ${width}`}
        />
      ))}
    </div>
  );
};

const Body: React.FC<{ recording: Recording }> = ({ recording }) => {
  const { t } = useLanguage();
  const { chosen, cues, hasNone, hasFailed, isRetrying, retry } = recording;
  if (hasFailed) {
    return (
      <LoadFailed
        isCompact
        headingLevel={3}
        message={t('recordingText:failed')}
        isRetrying={isRetrying}
        onRetry={retry}
      />
    );
  }
  if (hasNone) return <p className="p-4 pt-0">{t('recordingText:none')}</p>;
  if (!cues) return <Loading />;
  const isAutomatic = chosen?.isAutomatic === true;
  return <Searchable key={chosen?.name} cues={cues} isAutomatic={isAutomatic} />;
};

const Content: React.FC<{ track: PlayableTrack }> = ({ track }) => {
  const recording = useRecordingText(track);
  return (
    <>
      <Versions recording={recording} />
      <Body recording={recording} />
    </>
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
      <Content key={`${track.identifier}/${track.fileName}`} track={track} />
    </div>
  );
};

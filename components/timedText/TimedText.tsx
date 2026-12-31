import type React from 'react';
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { SearchField } from '@/components/ui/SearchField';
import { useLanguage } from '@/hooks/useLanguage';
import { formatTime } from '@/utils/audioUtils';
import { type Cue, searchIn } from '@/utils/recordingText';

interface LineProps {
  cue: Cue;
  index: number;
  isCurrent: boolean;
  /** The only one where the Tab key stops. The arrow keys lead to the others. */
  isStop: boolean;
  takesFocus: boolean;
  onPick: (cue: Cue) => void;
  onFocus: (index: number) => void;
}

const Line = memo<LineProps>(({ cue, index, isCurrent, isStop, takesFocus, onPick, onFocus }) => {
  const { t } = useLanguage();
  const time = formatTime(cue.start);
  return (
    <li className="[contain-intrinsic-size:auto_3rem] [content-visibility:auto]">
      <button
        type="button"
        tabIndex={isStop ? 0 : -1}
        data-autofocus={takesFocus || undefined}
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

/** Not with `scrollIntoView`, which would also move the page, and with it a film out of sight. */
const moveToMiddle = (line: Element) => {
  const box = line.parentElement?.parentElement;
  if (!box) return;
  const [{ top, height }, frame] = [line, box].map((own) => own.getBoundingClientRect());
  box.scrollTop += top - frame.top - (frame.height - height) / 2;
};

interface LinesProps {
  cues: readonly Cue[];
  /** The line that is heard, or -1. */
  current: number;
  onPick: (cue: Cue) => void;
  /** In a dialog of its own, where the focus belongs to the line that is heard. */
  takesFocus?: boolean;
  /** Which of the lines to show. */
  shown: readonly number[];
  /** Nobody is searching. */
  isWhole: boolean;
}

/** The whole text begins where the recording is. After that, nobody loses the line they are reading. */
const useBeginning = (
  listRef: React.RefObject<HTMLUListElement | null>,
  current: number,
  isWhole: boolean,
) => {
  const latest = useRef(current);
  latest.current = current;
  useEffect(() => {
    const line = isWhole && listRef.current?.children[latest.current];
    if (line) moveToMiddle(line);
  }, [listRef, isWhole]);
};

const Lines: React.FC<LinesProps> = ({
  cues,
  current,
  onPick,
  takesFocus = false,
  shown,
  isWhole,
}) => {
  const { t } = useLanguage();
  const listRef = useRef<HTMLUListElement>(null);
  const [focused, setFocused] = useState<number>();
  const stop =
    [focused, current].find((own) => own !== undefined && shown.includes(own)) ?? shown[0];
  useBeginning(listRef, current, isWhole);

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
          isStop={index === stop}
          takesFocus={takesFocus && index === stop}
          onPick={onPick}
          onFocus={setFocused}
        />
      ))}
    </ul>
  );
};

export interface TimedTextProps extends Omit<LinesProps, 'shown' | 'isWhole'> {
  isAutomatic: boolean;
}

/** The whole text, or the lines in which somebody finds what they are looking for. */
export const TimedText = memo<TimedTextProps>(({ isAutomatic, ...lines }) => {
  const { cues } = lines;
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const phrase = useDeferredValue(query).trim();
  const search = useMemo(() => searchIn(cues), [cues]);
  const all = useMemo(() => cues.map((_, index) => index), [cues]);
  const found = useMemo(() => (phrase ? search(phrase) : undefined), [phrase, search]);
  return (
    // As high as it can be, so that the field stays in its place while somebody types.
    <div className="flex h-[30rem] min-h-0 flex-col">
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
        <Lines key={phrase} {...lines} shown={found ?? all} isWhole={!found} />
      </div>
    </div>
  );
});
TimedText.displayName = 'TimedText';

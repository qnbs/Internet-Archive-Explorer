import type React from 'react';
import { useEffect, useRef } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { choicesWithin, type DateChoice, formatChoice, formatPart } from '@/utils/snapshotDate';

interface DateShelfProps {
  choice: DateChoice;
  /** Time stamps of the first and the last copy. */
  first: string;
  last: string;
  onChoose: (choice: DateChoice) => void;
}

const CRUMB =
  'min-h-11 rounded-md px-3 font-semibold text-link underline decoration-1 underline-offset-4 hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board';

const CARD =
  'min-h-11 w-full rounded-t-[3px] border border-b-0 border-edge bg-raised px-1 font-semibold tabular-nums text-ink hover:border-board hover:bg-field focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board aria-pressed:border-label aria-pressed:bg-label aria-pressed:text-label-ink aria-pressed:shadow-[inset_0_-4px_0_rgb(var(--stripe))]';

/** Years stand on a shelf like the cards of a catalogue. A year opens its months, a month its days. */
export const DateShelf: React.FC<DateShelfProps> = ({ choice, first, last, onChoose }) => {
  const { t, language } = useLanguage();
  const shelfRef = useRef<HTMLFieldSetElement>(null);

  // A day has nothing below it, so its month stays open.
  const open = choice.slice(0, 6);
  const above = [choice.slice(0, 4), open].filter(
    (part, i, all) => part && all.indexOf(part) === i,
  );
  const question = ['askYear', 'askMonth', 'askDay'][above.length];

  // The card that was pressed is gone, so the focus goes on to the new ones.
  const shown = useRef(open);
  useEffect(() => {
    if (shown.current === open) return;
    shown.current = open;
    shelfRef.current?.focus();
  }, [open]);

  return (
    <div>
      {above.length > 0 && (
        <nav aria-label={t('webArchive:chosenDate')} className="-ml-3 mb-1 flex flex-wrap">
          <button type="button" onClick={() => onChoose('')} className={CRUMB}>
            {t('webArchive:allYears')}
          </button>
          {above.map((part) => (
            <button
              key={part}
              type="button"
              onClick={() => onChoose(part)}
              aria-current={part === choice ? 'date' : undefined}
              className={`${CRUMB} aria-[current]:text-ink aria-[current]:no-underline`}
            >
              {formatChoice(part, language)}
            </button>
          ))}
        </nav>
      )}
      <fieldset ref={shelfRef} tabIndex={-1} className="min-w-0 focus:outline-none">
        <legend className="mb-3 font-semibold text-ink">{t(`webArchive:${question}`)}</legend>
        <ul
          className={`grid gap-y-3 ${
            open.length === 6
              ? 'grid-cols-[repeat(auto-fill,minmax(3rem,1fr))]'
              : 'grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))]'
          }`}
        >
          {choicesWithin(open, first, last).map((part) => (
            <li key={part} className="border-b-[3px] border-board px-0.5">
              <button
                type="button"
                aria-label={formatChoice(part, language)}
                aria-pressed={part === choice}
                onClick={() => onChoose(part)}
                className={CARD}
              >
                {formatPart(part, language)}
              </button>
            </li>
          ))}
        </ul>
      </fieldset>
    </div>
  );
};

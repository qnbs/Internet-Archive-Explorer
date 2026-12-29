import { Check } from 'lucide-react';
import type React from 'react';
import { useId } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { Interest } from '@/utils/interests';

interface InterestPickerProps {
  interests: readonly Interest[];
  chosen: ReadonlySet<string>;
  isOwnChoice: boolean;
  onToggle: (key: string) => void;
  onLetAppChoose: () => void;
}

/** What the suggestions are based on. Each clue can be taken out or put back in. */
export const InterestPicker: React.FC<InterestPickerProps> = ({
  interests,
  chosen,
  isOwnChoice,
  onToggle,
  onLetAppChoose,
}) => {
  const { t } = useLanguage();
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="space-y-3">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
        <h2 id={titleId} className="font-sans text-base font-semibold text-ink">
          {t('forYou:basedOn')}
        </h2>
        {isOwnChoice && (
          <button
            type="button"
            onClick={onLetAppChoose}
            className="min-h-11 rounded-md font-semibold text-link hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
          >
            {t('forYou:letAppChoose')}
          </button>
        )}
      </div>
      <ul className="flex flex-wrap gap-2">
        {interests.map(({ key, kind, term }) => {
          const isChosen = chosen.has(key);
          return (
            <li key={key} className="max-w-full">
              <button
                type="button"
                aria-pressed={isChosen}
                onClick={() => onToggle(key)}
                className={`flex min-h-11 max-w-full items-center gap-2 rounded-md border-2 px-3 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board ${
                  isChosen
                    ? 'border-board bg-label font-semibold text-label-ink'
                    : 'border-edge text-ink hover:bg-raised'
                }`}
              >
                {isChosen && <Check className="h-4 w-4 shrink-0" aria-hidden />}
                <span className="min-w-0 truncate">{t(`forYou:clue.${kind}`, { term })}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

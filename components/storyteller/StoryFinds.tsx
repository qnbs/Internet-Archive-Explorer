import { useAtom, useAtomValue } from 'jotai';
import { X } from 'lucide-react';
import type React from 'react';
import { useMemo, useRef } from 'react';
import { SourceItemCard } from '@/components/ai-archive/SourceItemCard';
import { creditOf } from '@/components/shelf/finds';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { ROW_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { libraryItemsAtom } from '@/store/favorites';
import { storyFindsAtom } from '@/store/storyteller';
import { MOST_STORY_FINDS, toStoryFind } from '@/utils/storyFinds';

/** Finds of the library that a story may take up. Nobody has to choose one. */
export const StoryFinds: React.FC<{ hintId: string }> = ({ hintId }) => {
  const { t } = useLanguage();
  const library = useAtomValue(libraryItemsAtom);
  const [finds, setFinds] = useAtom(storyFindsAtom);
  const pickerRef = useRef<HTMLButtonElement>(null);
  const options = useMemo(() => {
    const chosen = new Set(finds.map(({ identifier }) => identifier));
    return Object.values(library)
      .filter(({ identifier }) => !chosen.has(identifier))
      .sort((a, b) => b.addedAt - a.addedAt)
      .map((item) => ({ value: item.identifier, label: item.title, keywords: creditOf(item) }));
  }, [library, finds]);

  const add = (identifier: string) => {
    const item = library[identifier];
    if (item) setFinds([...finds, toStoryFind(item)]);
  };
  const remove = (identifier: string) => {
    setFinds(finds.filter((find) => find.identifier !== identifier));
    // The button that was pressed is gone.
    requestAnimationFrame(() => pickerRef.current?.focus());
  };

  return (
    <fieldset aria-describedby={hintId} className="min-w-0">
      <legend className="mb-1 text-sm font-semibold text-ink">{t('storyteller:finds')}</legend>
      <p id={hintId} className="mb-3 text-sm text-soft">
        {t(options.length + finds.length > 0 ? 'storyteller:findsHint' : 'storyteller:noFinds')}
      </p>
      {finds.length > 0 && (
        <ul className="mb-3 divide-y divide-line border-y border-line">
          {finds.map((find) => (
            <li key={find.identifier} className="flex items-center gap-2 py-1">
              <div className="min-w-0 flex-1">
                <SourceItemCard source={find} />
              </div>
              <button
                type="button"
                onClick={() => remove(find.identifier)}
                aria-label={t('storyteller:removeFind', { title: find.title })}
                className={ROW_ACTION}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {options.length > 0 && (
        <ChoiceField
          value=""
          options={options}
          onPick={add}
          disabled={finds.length >= MOST_STORY_FINDS}
          placeholder={t(
            finds.length >= MOST_STORY_FINDS ? 'storyteller:findsFull' : 'storyteller:addFind',
          )}
          triggerRef={pickerRef}
          aria-label={t('storyteller:addFind')}
        />
      )}
    </fieldset>
  );
};

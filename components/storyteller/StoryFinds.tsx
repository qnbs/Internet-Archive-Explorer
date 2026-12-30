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

/** The buttons that take a find away, not the ones that open it. */
const REMOVE = 'li > button';

/** Finds of the library that a story may take up. Nobody has to choose one. */
export const StoryFinds: React.FC<{ hintId: string }> = ({ hintId }) => {
  const { t } = useLanguage();
  const library = useAtomValue(libraryItemsAtom);
  const [finds, setFinds] = useAtom(storyFindsAtom);
  const pickerRef = useRef<HTMLButtonElement>(null);
  const groupRef = useRef<HTMLFieldSetElement>(null);
  const isFull = finds.length >= MOST_STORY_FINDS;
  const options = useMemo(() => {
    const chosen = new Set(finds.map(({ identifier }) => identifier));
    return Object.values(library)
      .filter(({ identifier }) => !chosen.has(identifier))
      .sort((a, b) => b.addedAt - a.addedAt)
      .map((item) => ({ value: item.identifier, label: item.title, native: creditOf(item) }));
  }, [library, finds]);

  const add = (identifier: string) => {
    const item = library[identifier];
    if (!item) return;
    setFinds([...finds, toStoryFind(item)]);
    // After the last find there is no picker to go back to, or it is switched off.
    requestAnimationFrame(() => {
      if (pickerRef.current?.disabled === false) return;
      [...(groupRef.current?.querySelectorAll<HTMLElement>(REMOVE) ?? [])].pop()?.focus();
    });
  };
  const remove = (identifier: string, button: HTMLElement) => {
    // The button disappears. Its neighbour takes the focus, or what is left.
    const row = button.closest('li');
    const neighbour = row?.nextElementSibling ?? row?.previousElementSibling;
    (
      neighbour?.querySelector<HTMLElement>(':scope > button') ??
      pickerRef.current ??
      groupRef.current
    )?.focus();
    setFinds(finds.filter((find) => find.identifier !== identifier));
  };

  const pickerLabel = t(isFull ? 'storyteller:findsFull' : 'storyteller:addFind');

  return (
    <fieldset
      ref={groupRef}
      tabIndex={-1}
      aria-describedby={hintId}
      className="min-w-0 focus:outline-none"
    >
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
                onClick={(event) => remove(find.identifier, event.currentTarget)}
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
          disabled={isFull}
          placeholder={pickerLabel}
          triggerRef={pickerRef}
          aria-label={pickerLabel}
        />
      )}
    </fieldset>
  );
};

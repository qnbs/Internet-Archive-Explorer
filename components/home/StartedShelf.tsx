import { useSetAtom } from 'jotai';
import type React from 'react';
import { useRef } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { ROW_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { useStartedFinds } from '@/hooks/useStartedFinds';
import { removeProgressAtom } from '@/store/progress';
import { focusMainContent } from '@/utils/focus';
import { StartedShelfPlace } from './GoOn';
import { StartedFind } from './StartedFind';

/** Books, series and recordings that somebody has begun. Empty means that it is not there. */
const StartedShelf: React.FC = () => {
  const { t } = useLanguage();
  const shelfRef = useRef<HTMLDivElement>(null);
  const { finds, isLoading, error, isIncomplete, refetch } = useStartedFinds();
  const removeProgress = useSetAtom(removeProgressAtom);
  if (isLoading) return <StartedShelfPlace />;
  if (finds.length === 0 && !error) return null;

  const remove = (identifier: string) => {
    const index = finds.findIndex(({ item }) => item.identifier === identifier);
    // Whoever uses the keyboard goes on with the neighbour and not at the top of the page.
    const cards = shelfRef.current?.querySelectorAll('li') ?? [];
    const neighbour = (cards[index + 1] ?? cards[index - 1])?.querySelector<HTMLElement>('button');
    if (neighbour) neighbour.focus();
    else focusMainContent();
    removeProgress(identifier);
  };
  const findOf = new Map(finds.map((find) => [find.item.identifier, find]));
  return (
    <div ref={shelfRef}>
      <ContentCarousel
        title={t('explorer:goOn.title')}
        items={finds.map(({ item }) => item)}
        isLoading={false}
        error={error}
        onRetry={refetch}
        renderItem={({ identifier }) => {
          const find = findOf.get(identifier);
          return find && <StartedFind find={find} onRemove={() => remove(identifier)} />;
        }}
      />
      {isIncomplete && (
        <p role="status" className="text-soft">
          {t('explorer:goOn.incomplete')}
          <button type="button" onClick={refetch} className={ROW_ACTION}>
            {t('common:retry')}
          </button>
        </p>
      )}
    </div>
  );
};

export default StartedShelf;

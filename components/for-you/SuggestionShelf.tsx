import { useAtomValue } from 'jotai';
import type React from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { WhenNear } from '@/components/ui/WhenNear';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import { libraryItemIdentifiersAtom } from '@/store/favorites';
import { type Interest, mediaTypesOf, queryOf, searchFor } from '@/utils/interests';
import { fitToSuggest, LOOKED_AFTER, preferTrusted } from '@/utils/trust';

const ROW_LENGTH = 15;
/** Some of them are in the library already and fall out. */
const ASK_FOR = 40;

interface SuggestionShelfProps {
  interest: Interest;
}

const useTexts = ({ kind, term, count, example }: Interest) => {
  const { t } = useLanguage();
  return {
    title: t(`forYou:shelf.${kind}`, { term }),
    reason: t(`forYou:reason.${kind}`, { count, example: example ?? '' }),
  };
};

const LoadedSuggestions: React.FC<SuggestionShelfProps> = ({ interest }) => {
  const { t } = useLanguage();
  const { title, reason } = useTexts(interest);
  const searchAndGo = useSearchAndGo();
  const saved = useAtomValue(libraryItemIdentifiersAtom);
  const { items, isLoading, error, refetch } = useArchivalItems(
    `${queryOf(interest)} AND ${LOOKED_AFTER}`,
    ASK_FOR,
  );
  const found = fitToSuggest(items);
  const unsaved = found.filter(({ identifier }) => !saved.has(identifier));
  const fresh = preferTrusted(unsaved).slice(0, ROW_LENGTH);

  const showAll = () => searchAndGo(searchFor(interest), { mediaType: mediaTypesOf(interest) });

  const isAnswered = !isLoading && !error;
  if (isAnswered && fresh.length === 0) {
    return (
      <section>
        <div className="flex border-b-[3px] border-board">
          <LabelHeading>{title}</LabelHeading>
        </div>
        <p className="py-4 text-soft">
          {t(found.length > 0 ? 'forYou:nothingNew' : 'forYou:nothingFound')}
        </p>
        <button type="button" onClick={showAll} className={SECONDARY_ACTION}>
          {t('common:shelf.showAll')}
        </button>
      </section>
    );
  }
  return (
    <ContentCarousel
      title={title}
      note={reason}
      items={fresh}
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      viewMoreAction={showAll}
      viewMoreLabel={t('common:shelf.showAll')}
    />
  );
};

/** Finds for one interest, with the reason why they stand here and without the saved ones. */
export const SuggestionShelf: React.FC<SuggestionShelfProps> = ({ interest }) => {
  const { title, reason } = useTexts(interest);
  return (
    <WhenNear
      placeholder={
        <ContentCarousel title={title} note={reason} items={[]} isLoading error={null} />
      }
    >
      <LoadedSuggestions interest={interest} />
    </WhenNear>
  );
};

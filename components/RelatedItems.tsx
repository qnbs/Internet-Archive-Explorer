import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useSimilarFinds } from '@/hooks/useSimilarFinds';
import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { readableName } from '@/utils/itemFacts';
import { ContentCarousel } from './ContentCarousel';
import { EmptyState } from './ui/EmptyState';

interface Row {
  finds: ArchiveItemSummary[];
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

const hasSomething = ({ finds, isLoading, error }: Row) =>
  isLoading || error !== null || finds.length > 0;

const SimilarRow: React.FC<{ title: string; note?: string; row: Row }> = ({ title, note, row }) =>
  hasSomething(row) && (
    <ContentCarousel
      headingLevel={3}
      title={title}
      note={note}
      items={row.finds}
      isLoading={row.isLoading}
      error={row.error}
      onRetry={row.retry}
    />
  );

/** Finds that go with this one. Every row says what they have in common. */
export const RelatedItems: React.FC<{ metadata: ArchiveMetadata }> = ({ metadata }) => {
  const { t } = useLanguage();
  const { creators, creator, topic, collection } = useSimilarFinds(metadata);

  if (![creator, topic, collection].some(hasSomething)) {
    return (
      <EmptyState
        isCompact
        headingLevel={3}
        title={t('modals:details.noSimilar')}
        text={t('modals:details.noSimilarText')}
      />
    );
  }
  return (
    <div className="space-y-8">
      <SimilarRow
        title={t('modals:details.alsoBy', { name: creators.map(readableName).join(', ') })}
        row={creator}
      />
      <SimilarRow
        title={t('modals:details.sameTopic')}
        note={topic.topics.join(', ')}
        row={topic}
      />
      <SimilarRow title={t('modals:details.sameCollection')} row={collection} />
    </div>
  );
};

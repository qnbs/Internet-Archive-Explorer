import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { logger } from '@/utils/logger';
import { ContentCarousel } from './ContentCarousel';

interface RelatedItemsProps {
  metadata: ArchiveMetadata;
  currentItemIdentifier: string;
}

const firstNonEmptyString = (value: unknown): string | undefined => {
  const candidates = Array.isArray(value) ? value : [value];
  return candidates.find(
    (candidate): candidate is string =>
      typeof candidate === 'string' && candidate.trim().length > 0,
  );
};

export const RelatedItems: React.FC<RelatedItemsProps> = ({ metadata, currentItemIdentifier }) => {
  const [related, setRelated] = useState<ArchiveItemSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useLanguage();
  const requestIdRef = useRef(0);

  const fetchRelated = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const isCurrentRequest = () => requestIdRef.current === requestId;

    setIsLoading(true);
    setError(null);
    setRelated([]);

    try {
      const collection = firstNonEmptyString(metadata?.metadata?.collection);
      const creator = firstNonEmptyString(metadata?.metadata?.creator);
      const query = collection
        ? `collection:("${escapeArchiveQueryLiteral(collection)}")`
        : creator
          ? `creator:("${escapeArchiveQueryLiteral(creator)}")`
          : '';

      if (!query) return;

      const data = await searchArchive(query, 1, ['-downloads']);
      if (!isCurrentRequest()) return;

      if (data && data.response && Array.isArray(data.response.docs)) {
        // Filter out the current item itself and limit to 10 results
        const filteredResults = data.response.docs
          .filter((doc) => doc.identifier !== currentItemIdentifier)
          .slice(0, 10);
        setRelated(filteredResults);
      } else {
        setRelated([]);
      }
    } catch (err) {
      if (!isCurrentRequest()) return;
      logger.error('Failed to fetch related items:', err);
      setError(t('common:error'));
    } finally {
      if (isCurrentRequest()) setIsLoading(false);
    }
  }, [metadata, currentItemIdentifier, t]);

  useEffect(() => {
    void fetchRelated();
    return () => {
      requestIdRef.current += 1;
    };
  }, [fetchRelated]);

  if (!isLoading && related.length === 0 && !error) {
    return null; // Don't show the section if there are no related items
  }

  return (
    <ContentCarousel
      title={t('common:similarItems')}
      items={related}
      isLoading={isLoading}
      error={error}
      onRetry={fetchRelated}
      cardAspectRatio="portrait"
    />
  );
};

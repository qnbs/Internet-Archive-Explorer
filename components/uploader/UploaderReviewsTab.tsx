import type React from 'react';
import { ReviewCard } from '@/components/ReviewCard';
import { Spinner } from '@/components/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useLanguage } from '@/hooks/useLanguage';
import { usePagedList } from '@/hooks/usePagedList';
import { getReviewsByUploader } from '@/services/archiveService';
import type { Profile } from '@/types';
import { reviewerOf } from '@/utils/profileUtils';

const PAGE_SIZE = 10;

const Waiting: React.FC = () => (
  <div className="flex justify-center py-10">
    <Spinner size="lg" />
  </div>
);

export const UploaderReviewsTab: React.FC<{ profile: Profile }> = ({ profile }) => {
  const { t } = useLanguage();
  const reviewer = reviewerOf(profile);
  const { results, isLoading, isLoadingMore, error, hasMore, lastElementRef, onRetry } =
    usePagedList({
      queryKey: ['profileReviews', reviewer],
      pageSize: PAGE_SIZE,
      loadPage: (page) => getReviewsByUploader(reviewer, page, PAGE_SIZE),
      isEnabled: profile.type === 'uploader',
    });

  if (isLoading) return <Waiting />;
  const failure = error && (
    <LoadFailed message={error} isRetrying={isLoadingMore} onRetry={onRetry} />
  );
  if (results.length === 0 && hasMore) {
    // So far only reviews by people with a similar name.
    return (
      <div ref={lastElementRef}>
        <Waiting />
      </div>
    );
  }
  if (results.length === 0) {
    return failure || <EmptyState title={t('common:noResultsFound')} />;
  }
  return (
    <>
      <ul className="space-y-4">
        {results.map((review, index) => (
          <li key={review.identifier} ref={index === results.length - 1 ? lastElementRef : null}>
            <ReviewCard review={review} />
          </li>
        ))}
      </ul>
      {isLoadingMore && <Waiting />}
      {failure}
    </>
  );
};

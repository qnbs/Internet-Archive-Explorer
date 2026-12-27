import { useSetAtom } from 'jotai';
import React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import type { ArchiveItemSummary } from '@/types';

interface ReviewCardProps {
  review: ArchiveItemSummary;
}

export const ReviewCard: React.FC<ReviewCardProps> = ({ review }) => {
  const { t, language } = useLanguage();
  const setModal = useSetAtom(modalAtom);

  // FIX: Access reviewdate property which is now available on the extended ArchiveItemSummary type.
  const reviewDate = review.reviewdate
    ? new Date(review.reviewdate).toLocaleDateString(language, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  const handleItemClick = () => {
    setModal({ type: 'itemDetail', item: review });
  };

  return (
    <article className="bg-raised p-4 rounded-lg border border-line">
      {review.reviewtitle && (
        <h3 className="font-bold text-ink text-base mb-1 [overflow-wrap:anywhere]">
          {review.reviewtitle}
        </h3>
      )}
      {review.reviewbody && (
        <blockquote className="text-ink/90 text-sm border-l-4 border-stripe pl-4 italic my-2 [overflow-wrap:anywhere]">
          <p>{review.reviewbody}</p>
        </blockquote>
      )}
      <div className="text-xs text-soft mt-3">
        <span>{t('reviewCard:reviewedOn', { date: reviewDate })}</span>
        <p className="mt-1">
          {t('reviewCard:regarding')}{' '}
          <button
            type="button"
            onClick={handleItemClick}
            className="inline-flex min-h-11 items-center text-left font-semibold text-link hover:underline focus-visible:outline focus-visible:outline-board rounded-sm [overflow-wrap:anywhere]"
          >
            {review.title}
          </button>
        </p>
      </div>
    </article>
  );
};

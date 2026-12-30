import { ChevronLeft, ChevronRight } from 'lucide-react';
import type React from 'react';
import { useId } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useScrollRow } from '@/hooks/useScrollRow';
import type { ArchiveItemSummary } from '@/types';
import { COVER_HEIGHT, FindCard, WIDTHS } from './shelf/FindCard';
import type { FindKind } from './shelf/finds';
import { LabelHeading } from './shelf/LabelHeading';
import { SECONDARY_ACTION } from './ui/formStyles';

interface ContentCarouselProps {
  title: string;
  /** One line below the label. */
  note?: string;
  /** What decides about the finds stands before them. */
  controls?: React.ReactNode;
  items: ArchiveItemSummary[];
  isLoading: boolean;
  error: string | null;
  onRetry?: () => void;
  viewMoreAction?: () => void;
  viewMoreLabel?: string;
  hideTitle?: boolean;
  headerAddon?: React.ReactNode;
  /** Draws a find in another way than as a cover. */
  renderItem?: (item: ArchiveItemSummary) => React.ReactNode;
  loadingRow?: React.ReactNode;
  /** 3 within a dialog, whose title is the second level. */
  headingLevel?: 2 | 3;
}

const FOCUS =
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-board';
const ARROW = `hidden h-11 w-11 items-center justify-center rounded-md text-link hover:bg-raised disabled:opacity-30 md:inline-flex ${FOCUS}`;

const LOADING_KINDS: readonly FindKind[] = ['film', 'audio', 'book', 'film', 'image', 'film'];

/** Holds the place of the finds, so that nothing jumps when they arrive. */
const LoadingRow: React.FC = () => (
  <div className="flex overflow-hidden" aria-hidden="true">
    {LOADING_KINDS.map((kind, index) => (
      <div key={index} className="shrink-0">
        <div className={`mx-2 rounded-t bg-line ${COVER_HEIGHT} ${WIDTHS[kind]}`} />
        <div className="h-[92px] border-t-[3px] border-board" />
      </div>
    ))}
  </div>
);

const LoadError: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-start gap-3 py-5" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={SECONDARY_ACTION}>
          {t('common:retry')}
        </button>
      )}
    </div>
  );
};

/** A shelf: a labelled row of finds that scrolls sideways. */
export const ContentCarousel: React.FC<ContentCarouselProps> = ({
  title,
  note,
  controls,
  items,
  isLoading,
  error,
  onRetry,
  viewMoreAction,
  viewMoreLabel,
  hideTitle = false,
  headerAddon,
  renderItem = (item) => <FindCard item={item} />,
  loadingRow = <LoadingRow />,
  headingLevel,
}) => {
  const { t } = useLanguage();
  const rowId = useId();
  const { rowRef, canScrollBack, canScrollOn, scroll } = useScrollRow();

  const renderRow = () => {
    if (isLoading) return loadingRow;
    if (error) return <LoadError message={error} onRetry={onRetry} />;
    return (
      <ul
        id={rowId}
        ref={rowRef}
        className="-mx-4 flex overflow-x-auto px-2 pb-3 sm:mx-0 sm:px-0 [scrollbar-width:thin] [scroll-padding-inline:8px]"
      >
        {items.map((item) => (
          <li key={item.identifier} className="shrink-0">
            {renderItem(item)}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section aria-label={title} aria-busy={isLoading}>
      {!hideTitle && (
        <div className="mb-4 flex items-end justify-between gap-3 border-b-[3px] border-board">
          <LabelHeading level={headingLevel}>{title}</LabelHeading>
          <div className="flex shrink-0 items-center gap-1">
            {headerAddon}
            {viewMoreAction && (
              <button
                type="button"
                onClick={viewMoreAction}
                className={`min-h-11 rounded-md px-2 font-semibold text-link hover:underline ${FOCUS}`}
              >
                {viewMoreLabel || t('common:viewMore')}
              </button>
            )}
            {(canScrollBack || canScrollOn) && (
              <>
                <button
                  type="button"
                  onClick={() => scroll(-1)}
                  disabled={!canScrollBack}
                  aria-label={t('common:scrollBack')}
                  aria-controls={rowId}
                  className={ARROW}
                >
                  <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scroll(1)}
                  disabled={!canScrollOn}
                  aria-label={t('common:scrollOn')}
                  aria-controls={rowId}
                  className={ARROW}
                >
                  <ChevronRight className="h-6 w-6" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {note && <p className="-mt-1 mb-3 max-w-[72ch] text-soft">{note}</p>}
      {controls && <div className="mb-4">{controls}</div>}
      {renderRow()}
    </section>
  );
};

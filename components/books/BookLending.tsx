import { ExternalLink, RefreshCw } from 'lucide-react';
import type React from 'react';
import { useId } from 'react';
import { PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { BookLendingInfo } from '@/types';
import { ARCHIVE_LENDING_HELP_URL, OPEN_LIBRARY_LOANS_URL } from '@/utils/bookLending';

const EXTERNAL_LINK_CLASS =
  'inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-edge bg-page px-3 py-2 text-sm font-semibold text-ink hover:border-board focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board';

/**
 * Compact bar in BooksView linking to the user's Open Library loans and official borrowing help.
 * Always keeps account actions on the provider's site without handling credentials in Explorer.
 */
export const BooksLendingLinks: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={OPEN_LIBRARY_LOANS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={EXTERNAL_LINK_CLASS}
        >
          <span>{t('books:lending.myLoans')}</span>
          <ExternalLink className="h-4 w-4 shrink-0 text-soft" aria-hidden="true" />
        </a>
        <a
          href={ARCHIVE_LENDING_HELP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={EXTERNAL_LINK_CLASS}
        >
          <span>{t('books:lending.officialHelp')}</span>
          <ExternalLink className="h-4 w-4 shrink-0 text-soft" aria-hidden="true" />
        </a>
      </div>
      <p className="text-soft">{t('books:lending.barNote')}</p>
    </div>
  );
};

interface BookLendingPanelProps {
  lending: BookLendingInfo;
  isRefreshing?: boolean;
  onRefreshMetadata?: () => void;
}

/**
 * Safe provider handoff panel shown in ItemDetailLayout for books in the lending collection or
 * marked access-restricted. Separates local Explorer data from provider-managed borrowing.
 */
export const BookLendingPanel: React.FC<BookLendingPanelProps> = ({
  lending,
  isRefreshing = false,
  onRefreshMetadata,
}) => {
  const { t } = useLanguage();
  const headingId = useId();
  if (!lending.showLendingPanel) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="space-y-3 rounded-[10px] border-2 border-edge border-l-[6px] border-l-stripe bg-raised p-4 text-sm text-ink"
    >
      <div className="space-y-1">
        <h3 id={headingId} className="text-base font-bold text-ink">
          {t('books:lending.panelHeading')}
        </h3>
        <p className="text-soft">
          {lending.isRestricted
            ? t('books:lending.restrictedSummary')
            : t('books:lending.catalogSummary')}
        </p>
        <p className="text-xs text-soft">{t('books:lending.providerBoundary')}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {lending.detailsUrl && (
          <a
            href={lending.detailsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={lending.isRestricted ? PRIMARY_ACTION : SECONDARY_ACTION}
          >
            <span>{t('books:lending.checkOnArchive')}</span>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        )}

        {lending.openLibraryEditionUrl && lending.openLibraryEditionId && (
          <a
            href={lending.openLibraryEditionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={SECONDARY_ACTION}
          >
            <span>{t('books:lending.openLibraryEdition')}</span>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        )}

        <a
          href={lending.loansUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={EXTERNAL_LINK_CLASS}
        >
          <span>{t('books:lending.myLoans')}</span>
          <ExternalLink className="h-4 w-4 shrink-0 text-soft" aria-hidden="true" />
        </a>

        <a
          href={lending.helpUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={EXTERNAL_LINK_CLASS}
        >
          <span>{t('books:lending.officialHelp')}</span>
          <ExternalLink className="h-4 w-4 shrink-0 text-soft" aria-hidden="true" />
        </a>

        {onRefreshMetadata && (
          <button
            type="button"
            onClick={onRefreshMetadata}
            disabled={isRefreshing}
            className={`${EXTERNAL_LINK_CLASS} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <RefreshCw
              className={`h-4 w-4 shrink-0 text-soft ${isRefreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}
              aria-hidden="true"
            />
            <span>{t('books:lending.refreshMetadata')}</span>
          </button>
        )}
      </div>

      <p className="text-xs text-soft">{t('books:lending.offlineLcpNote')}</p>
    </section>
  );
};

import { ExternalLink } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { Spinner } from '@/components/Spinner';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { EmptyState } from '@/components/ui/EmptyState';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useLanguage } from '@/hooks/useLanguage';
import { useSnapshot } from '@/hooks/useSnapshot';
import { formatArchiveError } from '@/utils/archiveErrorMessage';
import {
  type DateChoice,
  FIRST_COPY,
  formatChoice,
  formatTimeOfDay,
  LAST_COPY,
  middleOf,
} from '@/utils/snapshotDate';
import { DateShelf } from './DateShelf';

const WAYBACK = 'https://web.archive.org/web';

interface CopyProps {
  address: string;
  choice: DateChoice;
  first: string;
}

/** The copy closest to the chosen date, with its date as large as the stamp on a library card. */
const Copy: React.FC<CopyProps> = ({ address, choice, first }) => {
  const { t, language } = useLanguage();
  const { data: copy, error, isFetching, refetch } = useSnapshot(address, middleOf(choice));

  if (error) {
    return (
      <LoadFailed
        isCompact
        message={formatArchiveError(error, t)}
        isRetrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }
  if (!copy) {
    return (
      <div className="flex min-h-11 items-center gap-3 text-soft">
        <Spinner /> {t('webArchive:searching')}
      </div>
    );
  }
  const isElsewhere = !copy.startsWith(choice);
  const saved = choice ? 'savedOn' : 'lastSavedOn';
  return (
    <>
      <p className="text-soft">
        {isElsewhere
          ? t('webArchive:nothingFrom', { date: formatChoice(choice, language) })
          : t(`webArchive:${copy === first ? 'firstSavedOn' : saved}`)}
      </p>
      <p className="mt-1 font-title text-2xl font-bold text-ink lg:text-[34px] lg:leading-tight">
        {formatChoice(copy.slice(0, 8), language)}
      </p>
      <p className="mt-1 text-soft">{formatTimeOfDay(copy)}</p>
      <a
        href={`${WAYBACK}/${copy}/${address}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`mt-4 ${SECONDARY_ACTION}`}
      >
        {t('webArchive:openCopy')}
        <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
      </a>
    </>
  );
};

interface SavedPageProps {
  address: string;
  onLookUp: (address: string) => void;
}

/** What the archive has of one page: its closest copy, and the way through the years. */
export const SavedPage: React.FC<SavedPageProps> = ({ address, onLookUp }) => {
  const { t } = useLanguage();
  const [choice, setChoice] = useState<DateChoice>('');
  const last = useSnapshot(address, LAST_COPY);
  const first = useSnapshot(address, FIRST_COPY, Boolean(last.data));
  const { origin } = new URL(address);

  if (last.data === null) {
    const isStartPage = new URL(address).href === `${origin}/`;
    return (
      <EmptyState title={t('webArchive:noCopy')} text={t('webArchive:noCopyHint')}>
        {!isStartPage && (
          <button type="button" onClick={() => onLookUp(origin)} className={SECONDARY_ACTION}>
            {t('webArchive:lookUpSite')}
          </button>
        )}
      </EmptyState>
    );
  }
  return (
    <section>
      <div className="flex border-b-[3px] border-board">
        <LabelHeading>
          <span className="[overflow-wrap:anywhere]">{address.replace(/^https?:\/\//, '')}</span>
        </LabelHeading>
      </div>
      <div className="grid gap-8 pt-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div aria-live="polite" className="min-h-[10rem]">
          <Copy address={address} choice={choice} first={first.data ?? ''} />
        </div>
        {last.data && !first.isPending && (
          <div>
            <DateShelf
              choice={choice}
              first={first.data ?? FIRST_COPY}
              last={last.data}
              onChoose={setChoice}
            />
            <a
              href={`${WAYBACK}/*/${address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-11 items-center gap-2 text-link underline underline-offset-4"
            >
              {t('webArchive:calendar')}
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
    </section>
  );
};

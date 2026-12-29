import type React from 'react';
import { useState } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { Icon } from '@/components/icons/Icon';
import { EmptyState } from '@/components/ui/EmptyState';
import { PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useAccount } from '@/hooks/useAccount';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import type { AccountUploads, ArchiveItemSummary, Profile } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { takeLostFocus } from '@/utils/focus';
import { readAccountName, readName } from '@/utils/profileUtils';
import { AccountForm } from './AccountForm';

const HEADING =
  'text-2xl font-bold outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-board';

interface ConfirmProps {
  title: string;
  text: string;
  finds: ArchiveItemSummary[];
  onConfirm: () => void;
  onBack: () => void;
}

/** Shows what was found before anything is kept. */
const Confirm: React.FC<ConfirmProps> = ({ title, text, finds, onConfirm, onBack }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6">
      <header>
        <h1 ref={takeLostFocus} tabIndex={-1} className={HEADING}>
          {title}
        </h1>
        <p className="mt-2 break-words text-soft">{text}</p>
      </header>
      {finds.length > 0 && (
        <ContentCarousel title={title} hideTitle items={finds} isLoading={false} error={null} />
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onConfirm} className={PRIMARY_ACTION}>
          {t('myArchive:connect.confirmButton')}
        </button>
        <button type="button" onClick={onBack} className={SECONDARY_ACTION}>
          {t('myArchive:connect.otherName')}
        </button>
      </div>
    </div>
  );
};

/** Who the account is, so that nobody takes the wrong one with a similar name. */
const useAccountText = () => {
  const { t, language } = useLanguage();
  return ({ account, response }: AccountUploads): string => {
    const count = response.numFound;
    const uploads = t('myArchive:connect.uploads', { count }).replace(
      String(count),
      count.toLocaleString(language),
    );
    const year = account.since?.slice(0, 4);
    return [account.id, year && t('myArchive:connect.since', { year }), uploads]
      .filter(Boolean)
      .join(', ');
  };
};

interface NothingProps {
  name: string;
  /** Works by that name were looked for as well. */
  isWorks: boolean;
  onSearchWorks: () => void;
}

/** Works by that name are only looked for when somebody asks for it. */
const NothingFound: React.FC<NothingProps> = ({ name, isWorks, onSearchWorks }) => {
  const { t } = useLanguage();
  if (isWorks) return <EmptyState isCompact title={t('myArchive:connect.noWorks', { name })} />;
  return (
    <EmptyState
      isCompact
      title={t('myArchive:connect.missingTitle', { account: readAccountName(name) })}
      text={t('myArchive:connect.missingText')}
    >
      <button type="button" onClick={onSearchWorks} className={SECONDARY_ACTION}>
        {t('myArchive:connect.searchWorks', { name })}
      </button>
    </EmptyState>
  );
};

type Step = 'ask' | 'account' | 'works';

/** What the archive says about a name, first as an account and then as a creator. */
const useNameSearch = (name: string, step: Step) => {
  const account = useAccount(name && readAccountName(name));
  const isWorks = step === 'works';
  const works = useArchivalItems(
    isWorks ? `creator:("${escapeArchiveQueryLiteral(name)}")` : '',
    8,
  );
  const isSearching = account.isLoading || works.isLoading;
  if (step === 'ask') return { account, isSearching };
  if (isWorks) {
    const hasWorks = works.items.length > 0;
    return {
      account,
      isSearching,
      works: hasWorks ? works.items : undefined,
      // After a failure the last answer is still there, but it does not count any more.
      isNothing: works.numFound === 0 && !works.error,
      failed: works.error ? works : undefined,
    };
  }
  return {
    account,
    isSearching,
    uploads: account.uploads,
    isNothing: account.isMissing && !account.error,
    failed: account.error ? account : undefined,
  };
};

interface ConnectAccountProps {
  onConnect: (profile: Profile) => void;
  /** Shown instead of nothing while somebody changes the account. */
  current?: Profile;
  onKeep?: () => void;
  takesFocus: boolean;
}

/** Finds a public account by its name. No sign-in, and nothing is kept before a yes. */
export const ConnectAccount: React.FC<ConnectAccountProps> = ({
  onConnect,
  current,
  onKeep,
  takesFocus,
}) => {
  const { t } = useLanguage();
  const accountText = useAccountText();
  const [name, setName] = useState('');
  const [step, setStep] = useState<Step>('ask');
  const { account, isSearching, uploads, works, isNothing, failed } = useNameSearch(name, step);

  const search = (typed: string) => {
    const next = readName(typed);
    setStep('account');
    if (next === name) void account.refetch();
    else setName(next);
  };
  const askAgain = () => setStep('ask');

  if (uploads) {
    return (
      <Confirm
        title={t('myArchive:connect.confirmTitle', { name: uploads.account.name })}
        text={accountText(uploads)}
        finds={uploads.response.docs}
        onConfirm={() =>
          onConnect({
            name: uploads.account.name,
            searchIdentifier: uploads.account.id,
            type: 'uploader',
          })
        }
        onBack={askAgain}
      />
    );
  }
  if (works) {
    return (
      <Confirm
        title={t('myArchive:connect.worksTitle')}
        text={t('myArchive:connect.worksText', { name })}
        finds={works}
        onConfirm={() => onConnect({ name, searchIdentifier: name, type: 'creator' })}
        onBack={askAgain}
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-2 md:py-8">
      <header>
        {/* Nobody presses anything before the first visit, so only the way back moves the focus. */}
        <h1 ref={name || takesFocus ? takeLostFocus : undefined} tabIndex={-1} className={HEADING}>
          {t(current ? 'myArchive:connect.changeTitle' : 'myArchive:connect.title')}
        </h1>
        <p className="mt-2 text-soft">{t('myArchive:connect.description')}</p>
      </header>
      <AccountForm initialName={name} isSearching={isSearching} onSearch={search} />
      <div aria-live="polite">
        {isNothing && (
          <NothingFound
            name={name}
            isWorks={step === 'works'}
            onSearchWorks={() => setStep('works')}
          />
        )}
      </div>
      {failed?.error && (
        <LoadFailed
          isCompact
          message={failed.error}
          isRetrying={failed.isFetching}
          onRetry={() => void failed.refetch()}
        />
      )}
      <p id="my-archive-privacy" className="flex gap-3 border-t-2 border-line pt-4 text-soft">
        <Icon name="web" className="mt-0.5 h-5 w-5 shrink-0" />
        {t('myArchive:connect.privacy')}
      </p>
      {current && onKeep && (
        <button type="button" onClick={onKeep} className={SECONDARY_ACTION}>
          {t('myArchive:connect.keep', { name: current.name })}
        </button>
      )}
    </div>
  );
};

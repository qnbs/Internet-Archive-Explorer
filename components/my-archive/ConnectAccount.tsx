import type React from 'react';
import { useState } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { EmptyState } from '@/components/ui/EmptyState';
import { FIELD, FIELD_LABEL, PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import { UPLOADER_DATA } from '@/pages/uploaderData';
import type { ArchiveItemSummary, Profile } from '@/types';
import { takeLostFocus } from '@/utils/focus';
import { buildMyArchiveVerificationQuery } from '@/utils/profileUtils';

/** The account decides. Only without one the name has to do, because names are not unique. */
const profileOf = (name: string, account: string): Profile => {
  const isSame = (first: string | undefined, second: string) =>
    first?.toLowerCase() === second.toLowerCase();
  const curatedData =
    UPLOADER_DATA.find(({ searchUploader }) => isSame(searchUploader, account)) ??
    (isSame(account, name)
      ? UPLOADER_DATA.find(
          (known) => isSame(known.username, name) || isSame(known.screenname, name),
        )
      : undefined);
  return {
    name: curatedData?.username ?? name,
    searchIdentifier: account,
    type: 'uploader',
    curatedData,
  };
};

interface NameFormProps {
  initialName: string;
  isSearching: boolean;
  onSearch: (name: string) => void;
}

const NameForm: React.FC<NameFormProps> = ({ initialName, isSearching, onSearch }) => {
  const { t } = useLanguage();
  const [name, setName] = useState(initialName);
  const search = (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim() && !isSearching) onSearch(name.trim());
  };
  return (
    <form onSubmit={search} aria-describedby="my-archive-privacy">
      <label htmlFor="my-archive-name" className={FIELD_LABEL}>
        {t('myArchive:connect.placeholder')}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="my-archive-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="username"
          className={FIELD}
        />
        <button
          type="submit"
          disabled={!name.trim()}
          aria-disabled={isSearching}
          className={`${PRIMARY_ACTION} shrink-0 aria-disabled:opacity-50`}
        >
          {t(isSearching ? 'myArchive:connect.searching' : 'myArchive:connect.button')}
        </button>
      </div>
    </form>
  );
};

interface ConfirmProps {
  name: string;
  items: ArchiveItemSummary[];
  onConfirm: (account: string) => void;
  onBack: () => void;
}

/** Shows finds of that name, because several accounts can share one. */
const Confirm: React.FC<ConfirmProps> = ({ name, items, onConfirm, onBack }) => {
  const { t } = useLanguage();
  const accounts = [...new Set(items.flatMap(({ uploader }) => uploader || []))];
  const [clicked, setClicked] = useState<string | null>(null);
  // The list can be refreshed in the background, so the clicked account may be gone.
  const chosen = accounts.find((account) => account === clicked) ?? accounts[0] ?? name;
  return (
    <div className="space-y-6">
      <header>
        <h1
          ref={takeLostFocus}
          tabIndex={-1}
          className="text-2xl font-bold outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-board"
        >
          {t('myArchive:connect.confirmTitle')}
        </h1>
        <p className="mt-2 text-soft">{t('myArchive:connect.confirmDescription')}</p>
      </header>
      <ContentCarousel
        title={t('myArchive:connect.confirmTitle')}
        hideTitle
        items={items}
        isLoading={false}
        error={null}
      />
      {accounts.length > 0 ? (
        <fieldset>
          <legend className={FIELD_LABEL}>{t('myArchive:connect.selectIdentifier')}</legend>
          {accounts.map((account) => (
            <label
              key={account}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-raised"
            >
              <input
                type="radio"
                name="account"
                checked={chosen === account}
                onChange={() => setClicked(account)}
                className="h-5 w-5 shrink-0 accent-board"
              />
              <span className="min-w-0 break-all">{account}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        <p>{t('myArchive:connect.noIdentifierFound')}</p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => onConfirm(chosen)} className={PRIMARY_ACTION}>
          {t('myArchive:connect.confirmButton')}
        </button>
        <button type="button" onClick={onBack} className={SECONDARY_ACTION}>
          {t('myArchive:connect.otherName')}
        </button>
      </div>
    </div>
  );
};

/** Finds the public account of a name. No sign-in, nothing leaves this device but the search. */
export const ConnectAccount: React.FC<{ onConnect: (profile: Profile) => void }> = ({
  onConnect,
}) => {
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [isAsking, setIsAsking] = useState(true);
  const { items, numFound, isLoading, isFetching, error, refetch } = useArchivalItems(
    name && buildMyArchiveVerificationQuery(name),
    8,
  );

  const search = (next: string) => {
    setIsAsking(false);
    if (next === name) refetch();
    else setName(next);
  };

  if (!isAsking && items.length > 0) {
    return (
      <Confirm
        name={name}
        items={items}
        onConfirm={(account) => onConnect(profileOf(name, account))}
        onBack={() => setIsAsking(true)}
      />
    );
  }
  return (
    <div className="mx-auto max-w-2xl space-y-6 py-2 md:py-8">
      <header>
        {/* Nobody presses anything before the first visit, so only the way back moves the focus. */}
        <h1
          ref={name ? takeLostFocus : undefined}
          tabIndex={-1}
          className="text-2xl font-bold outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-board"
        >
          {t('myArchive:connect.title')}
        </h1>
        <p className="mt-2 text-soft">{t('myArchive:connect.description')}</p>
        <p id="my-archive-privacy" className="mt-2 text-soft">
          {t('myArchive:connect.privacy')}
        </p>
      </header>
      <NameForm initialName={name} isSearching={isLoading} onSearch={search} />
      <div aria-live="polite">
        {!isAsking && !error && numFound === 0 && (
          <EmptyState
            isCompact
            title={t('myArchive:connect.errorTitle')}
            text={t('myArchive:connect.errorNotFound')}
          />
        )}
      </div>
      {!isAsking && error && (
        <LoadFailed
          isCompact
          message={error}
          isRetrying={isFetching}
          onRetry={() => void refetch()}
        />
      )}
    </div>
  );
};

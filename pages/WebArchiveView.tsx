import { useAtom } from 'jotai';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { AddressForm } from '@/components/web-archive/AddressForm';
import { SavedPage } from '@/components/web-archive/SavedPage';
import { useLanguage } from '@/hooks/useLanguage';
import { sharedAddressAtom } from '@/store/app';
import { safeAtomWithStorage } from '@/store/safeStorage';

const waybackHistoryAtom = safeAtomWithStorage<string[]>('wayback-history', []);
const HISTORY_LENGTH = 10;

const WebArchiveView: React.FC = () => {
  const { t } = useLanguage();
  const [address, setAddress] = useState('');
  const [history, setHistory] = useAtom(waybackHistoryAtom);
  const [sharedAddress, setSharedAddress] = useAtom(sharedAddressAtom);

  const lookUp = useCallback(
    (page: string) => {
      setAddress(page);
      setHistory((prev) => [page, ...prev.filter((h) => h !== page)].slice(0, HISTORY_LENGTH));
    },
    [setHistory],
  );

  useEffect(() => {
    if (!sharedAddress) return;
    setSharedAddress(null);
    lookUp(sharedAddress);
  }, [sharedAddress, setSharedAddress, lookUp]);

  const others = history.filter((page) => page !== address);
  return (
    <div className="mx-auto max-w-5xl space-y-6 pt-2 md:space-y-8 animate-page-fade-in motion-reduce:animate-none">
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-label text-label-ink shadow-[inset_0_-3px_0_rgb(var(--stripe))]">
            <Icon name="web" className="h-6 w-6" />
          </span>
          <h1 className="min-w-0 text-2xl font-bold text-ink sm:text-3xl">
            {t('webArchive:title')}
          </h1>
        </div>
        <p className="max-w-[66ch] text-soft">{t('webArchive:description')}</p>
      </header>

      <AddressForm address={address} onSubmit={lookUp} />

      {address && <SavedPage key={address} address={address} onLookUp={lookUp} />}

      {others.length > 0 && (
        <section>
          <div className="flex items-center justify-between gap-3 border-b-2 border-line pb-1">
            <h2 className="text-lg font-bold text-ink">{t('webArchive:searchHistory')}</h2>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="min-h-11 rounded-md px-3 font-semibold text-link hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
            >
              {t('webArchive:clearHistory')}
            </button>
          </div>
          <ul>
            {others.map((page) => (
              <li key={page} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => lookUp(page)}
                  className="min-h-11 w-full px-1 py-2 text-left text-link [overflow-wrap:anywhere] hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
                >
                  {page}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default WebArchiveView;

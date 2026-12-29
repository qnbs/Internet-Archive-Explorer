import { useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { BooksFilterBar } from '@/components/books/BooksFilterBar';
import { DailyFind } from '@/components/hub/DailyFind';
import { ResultsGrid } from '@/components/ResultsGrid';
import { PublicDomainDay } from '@/components/shelf/PublicDomainDay';
import { Shelf } from '@/components/shelf/Shelf';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useBooksSearch } from '@/hooks/useBooksSearch';
import { useLanguage } from '@/hooks/useLanguage';
import { selectItemAtom } from '@/store/app';
import { type BookDiscoveryFilters, MediaType } from '@/types';
import { DEFAULT_BOOK_FILTERS } from '@/utils/bookDiscovery';
import { BOOK_SHELVES, GUTENBERG } from '@/utils/shelves';

const BooksView: React.FC = () => {
  const { t } = useLanguage();
  const openItem = useSetAtom(selectItemAtom);
  const [filters, setFilters] = useState<BookDiscoveryFilters>(DEFAULT_BOOK_FILTERS);
  const [resetVersion, setResetVersion] = useState(0);
  const { isActive, handleRetry, ...search } = useBooksSearch(filters);

  const handleReset = () => {
    setFilters(DEFAULT_BOOK_FILTERS);
    setResetVersion((count) => count + 1);
  };

  return (
    <>
      <h1 className="sr-only">{t('sideMenu:books')}</h1>
      <div className="space-y-8 pt-2">
        <BooksFilterBar
          filters={filters}
          resetVersion={resetVersion}
          onChange={setFilters}
          onReset={handleReset}
        />

        {isActive ? (
          <ResultsGrid
            ariaLabel={t('books:filters.resultsRegion')}
            {...search}
            onRetry={handleRetry}
            emptyAction={
              <button type="button" onClick={handleReset} className={SECONDARY_ACTION}>
                {t('books:filters.reset')}
              </button>
            }
          />
        ) : (
          <>
            <DailyFind
              source={GUTENBERG}
              reason={t('books:daily')}
              actionLabel={t('books:open')}
              onAction={openItem}
              shape="tall"
            />
            <PublicDomainDay place="books" />
            {BOOK_SHELVES.map((source) => (
              <Shelf
                key={source.key}
                title={t(`books:shelves.${source.key}`)}
                note={t(`books:shelves.${source.key}Desc`)}
                source={source}
                mediaType={MediaType.Texts}
              />
            ))}
          </>
        )}
      </div>
    </>
  );
};

export default BooksView;

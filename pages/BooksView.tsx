import { useSetAtom } from 'jotai';
import type React from 'react';
import { DailyFind } from '@/components/hub/DailyFind';
import { Shelf } from '@/components/shelf/Shelf';
import { useLanguage } from '@/hooks/useLanguage';
import { selectItemAtom } from '@/store/app';
import { MediaType } from '@/types';
import { BOOK_SHELVES, GUTENBERG } from '@/utils/shelves';

const BooksView: React.FC = () => {
  const { t } = useLanguage();
  const openItem = useSetAtom(selectItemAtom);

  return (
    <>
      <h1 className="sr-only">{t('sideMenu:books')}</h1>
      <div className="space-y-8 pt-2">
        <DailyFind
          source={GUTENBERG}
          reason={t('books:daily')}
          actionLabel={t('books:open')}
          onAction={openItem}
          shape="tall"
        />
        {BOOK_SHELVES.map((source) => (
          <Shelf
            key={source.key}
            title={t(`books:shelves.${source.key}`)}
            note={t(`books:shelves.${source.key}Desc`)}
            source={source}
            mediaType={MediaType.Texts}
          />
        ))}
      </div>
    </>
  );
};

export default BooksView;

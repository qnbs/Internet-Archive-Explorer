import { useSetAtom } from 'jotai';
import type React from 'react';
import { AIInsightPanel } from '@/components/AIInsightPanel';
import { AiCorner } from '@/components/hub/AiCorner';
import { DailyFind } from '@/components/hub/DailyFind';
import { Shelf } from '@/components/shelf/Shelf';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import { generateFilmDoubleFeatureConcept } from '@/services/aiService';
import { selectItemAtom } from '@/store/app';
import { AIGenerationType, MediaType } from '@/types';
import { FILM_NOIR, FILM_SHELVES } from '@/utils/shelves';

const VideothekView: React.FC = () => {
  const { t } = useLanguage();
  const openItem = useSetAtom(selectItemAtom);
  const { items } = useArchivalItems(FILM_NOIR.query);
  return (
    <>
      <h1 className="sr-only">{t('sideMenu:videothek')}</h1>
      <div className="space-y-8 pt-2">
        <DailyFind
          source={FILM_NOIR}
          reason={t('videothek:daily')}
          actionLabel={t('videothek:open')}
          onAction={openItem}
          shape="wide"
        />
        {FILM_SHELVES.map((source) => (
          <Shelf
            key={source.key}
            title={t(`videothek:collections.${source.key}`)}
            source={source}
            mediaType={MediaType.Movies}
          />
        ))}
        <AiCorner
          title={t('videothek:aiInsight.title')}
          text={t('videothek:aiInsight.description')}
        >
          <AIInsightPanel
            buttonLabel={t('videothek:aiInsight.button')}
            items={items}
            generationFn={generateFilmDoubleFeatureConcept}
            generationType={AIGenerationType.MoviesInsight}
          />
        </AiCorner>
      </div>
    </>
  );
};

export default VideothekView;

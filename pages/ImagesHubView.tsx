import { useSetAtom } from 'jotai';
import type React from 'react';
import { AIInsightPanel } from '@/components/AIInsightPanel';
import { AiCorner } from '@/components/hub/AiCorner';
import { DailyFind } from '@/components/hub/DailyFind';
import { MotifShelf } from '@/components/images/MotifShelf';
import { Shelf } from '@/components/shelf/Shelf';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import { generateMuseumExhibitConcept } from '@/services/aiService';
import { selectItemAtom } from '@/store/app';
import { AIGenerationType, MediaType } from '@/types';
import { IMAGE_SHELVES, MET_MUSEUM, PAINTINGS } from '@/utils/shelves';

const ImagesHubView: React.FC = () => {
  const { t } = useLanguage();
  const openItem = useSetAtom(selectItemAtom);
  const { items } = useArchivalItems(MET_MUSEUM.query);
  return (
    <>
      <h1 className="sr-only">{t('sideMenu:imagesHub')}</h1>
      <div className="space-y-8 pt-2">
        <DailyFind
          source={PAINTINGS}
          reason={t('imagesHub:daily')}
          actionLabel={t('imagesHub:open')}
          onAction={openItem}
          shape="wide"
          isWhole
        />
        <MotifShelf />
        {IMAGE_SHELVES.map((source) => (
          <Shelf
            key={source.key}
            title={t(`imagesHub:collections.${source.key}`)}
            note={t(`imagesHub:collections.${source.key}Desc`)}
            source={source}
            mediaType={MediaType.Image}
          />
        ))}
        <AiCorner
          title={t('imagesHub:aiInsight.title')}
          text={t('imagesHub:aiInsight.description')}
        >
          <AIInsightPanel
            buttonLabel={t('imagesHub:aiInsight.button')}
            items={items}
            generationFn={generateMuseumExhibitConcept}
            generationType={AIGenerationType.ImagesInsight}
          />
        </AiCorner>
      </div>
    </>
  );
};

export default ImagesHubView;

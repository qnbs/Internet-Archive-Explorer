import { useSetAtom } from 'jotai';
import type React from 'react';
import { AIInsightPanel } from '@/components/AIInsightPanel';
import { AudioFind } from '@/components/audiothek/AudioFind';
import { AiCorner } from '@/components/hub/AiCorner';
import { DailyFind } from '@/components/hub/DailyFind';
import { Shelf } from '@/components/shelf/Shelf';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import { generateRadioShowConcept } from '@/services/aiService';
import { playItemAtom } from '@/store/audioPlayer';
import { AIGenerationType, MediaType } from '@/types';
import { AUDIO_SHELVES, AUDIOBOOKS } from '@/utils/shelves';

const AudiothekView: React.FC = () => {
  const { t } = useLanguage();
  const play = useSetAtom(playItemAtom);
  const { items } = useArchivalItems(AUDIOBOOKS.query);
  return (
    <>
      <h1 className="sr-only">{t('sideMenu:audiothek')}</h1>
      <div className="space-y-8 pt-2">
        <DailyFind
          source={AUDIOBOOKS}
          reason={t('audiothek:daily')}
          actionLabel={t('audiothek:listen')}
          hasPlayIcon
          onAction={(item) => void play(item)}
          shape="square"
        />
        {AUDIO_SHELVES.map((source) => (
          <Shelf
            key={source.key}
            title={t(`audiothek:shelves.${source.key}`)}
            source={source}
            mediaType={MediaType.Audio}
            renderItem={(item) => <AudioFind item={item} />}
          />
        ))}
        <AiCorner
          title={t('audiothek:aiInsight.title')}
          text={t('audiothek:aiInsight.description')}
        >
          <AIInsightPanel
            buttonLabel={t('audiothek:aiInsight.button')}
            items={items}
            generationFn={generateRadioShowConcept}
            generationType={AIGenerationType.AudioInsight}
          />
        </AiCorner>
      </div>
    </>
  );
};

export default AudiothekView;

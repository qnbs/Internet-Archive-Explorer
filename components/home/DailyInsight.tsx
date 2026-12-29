import { useAtomValue } from 'jotai';
import type React from 'react';
import { AIInsightPanel, findToday } from '@/components/AIInsightPanel';
import { useLanguage } from '@/hooks/useLanguage';
import { generateDailyHistoricalEvent } from '@/services/aiService';
import { aiReadyAtom } from '@/store/aiAccess';
import { aiArchiveAtom } from '@/store/aiArchive';
import { enableAiFeaturesAtom } from '@/store/settings';
import { AIGenerationType, type ArchiveItemSummary } from '@/types';

/** An optional extra at the end of the home view. Not shown to people who have not set up AI. */
export const DailyInsight: React.FC<{ items: ArchiveItemSummary[] }> = ({ items }) => {
  const { t, language } = useLanguage();
  const isAiEnabled = useAtomValue(enableAiFeaturesAtom);
  const canAsk = useAtomValue(aiReadyAtom) && items.length > 0;
  const saved = findToday(useAtomValue(aiArchiveAtom), AIGenerationType.DailyInsight, language);
  const hasSomething = !!saved || canAsk;
  if (!isAiEnabled || !hasSomething) return null;

  return (
    <section aria-labelledby="daily-insight" className="border-t border-line pt-4">
      <h2 id="daily-insight" className="mb-2 text-lg font-bold">
        {t('explorer:dailyInsight')}
      </h2>
      <AIInsightPanel
        hint={t('explorer:generateInsightPrompt')}
        buttonLabel={t('explorer:generateInsightButton')}
        items={items}
        generationFn={generateDailyHistoricalEvent}
        generationType={AIGenerationType.DailyInsight}
      />
    </section>
  );
};

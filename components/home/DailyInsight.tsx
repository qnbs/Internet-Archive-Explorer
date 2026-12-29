import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { AILoadingIndicator } from '@/components/AILoadingIndicator';
import { InsightText } from '@/components/InsightText';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration, findArchivedDailyInsight } from '@/services/aiPersistenceService';
import { generateDailyHistoricalEvent } from '@/services/aiService';
import { aiReadyAtom } from '@/store/aiAccess';
import { addAIArchiveEntryAtom, aiArchiveAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom, enableAiFeaturesAtom } from '@/store/settings';
import { AIGenerationType, type ArchiveItemSummary } from '@/types';
import type { AiOrigin } from '@/types/ai';
import { formatAiError } from '@/utils/aiErrorMessage';
import { logger } from '@/utils/logger';

/** An optional extra at the end of the home view. Not shown to people who have not set up AI. */
export const DailyInsight: React.FC<{ items: ArchiveItemSummary[] }> = ({ items }) => {
  const { t, language } = useLanguage();
  const { addToast } = useToast();
  const hasKey = useAtomValue(aiReadyAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const archivedText = findArchivedDailyInsight(language, useAtomValue(aiArchiveAtom));
  const addEntry = useSetAtom(addAIArchiveEntryAtom);
  const [fresh, setFresh] = useState<{ language: string; text: string } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [isWorking, setIsWorking] = useState(false);

  const text = fresh?.language === language ? fresh.text : archivedText;
  const isAiEnabled = useAtomValue(enableAiFeaturesAtom);
  const hasAccess = hasKey;
  const canAsk = hasAccess && items.length > 0;
  if (!isAiEnabled || !(text || canAsk)) return null;

  const ask = async () => {
    if (isWorking) return;
    setIsWorking(true);
    setError(null);
    try {
      const titles = items.map((item) => item.title);
      let origin: AiOrigin | undefined;
      const content = await generateDailyHistoricalEvent(titles, language, (info) => {
        origin = info;
      });
      setFresh({ language, text: content });
      if (autoArchive) {
        archiveAIGeneration(
          {
            origin,
            type: AIGenerationType.DailyInsight,
            content,
            language,
            prompt: `Item Titles: ${titles.join(', ')}`,
            sources: items.slice(0, 5),
          },
          addEntry,
          autoArchive,
        );
        addToast(t('aiArchive:insightGenerated'), 'success');
      }
    } catch (aiError) {
      logger.error('Daily insight failed:', aiError);
      setError(aiError);
    } finally {
      setIsWorking(false);
    }
  };

  const renderContent = () => {
    if (text) return <InsightText text={text} isFresh={fresh?.language === language} />;
    return (
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        {isWorking ? (
          <AILoadingIndicator type="insight" />
        ) : (
          <p className="text-soft" role={error ? 'alert' : undefined}>
            {error ? formatAiError(error, t) : t('explorer:generateInsightPrompt')}
          </p>
        )}
        {/* The button stays while waiting, so that the focus stays too. */}
        <button
          type="button"
          onClick={ask}
          aria-disabled={isWorking || undefined}
          className={`shrink-0 ${SECONDARY_ACTION} aria-disabled:opacity-50`}
        >
          {error ? t('common:retry') : t('explorer:generateInsightButton')}
        </button>
      </div>
    );
  };

  return (
    <section
      aria-labelledby="daily-insight"
      aria-busy={isWorking}
      aria-live="polite"
      className="border-t border-line pt-4"
    >
      <h2 id="daily-insight" className="mb-2 text-lg font-bold">
        {t('explorer:dailyInsight')}
      </h2>
      {renderContent()}
    </section>
  );
};

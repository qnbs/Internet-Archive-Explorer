import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration } from '@/services/aiPersistenceService';
import { addAIArchiveEntryAtom, aiArchiveAtom } from '@/store/aiArchive';
import { hasGeminiApiKeyAtom } from '@/store/geminiApiKey';
import { autoArchiveAIAtom } from '@/store/settings';
import type { AIArchiveEntry, AIGenerationType, ArchiveItemSummary, Language } from '@/types';
import { formatAiError } from '@/utils/aiErrorMessage';
import { logger } from '@/utils/logger';
import { AILoadingIndicator } from './AILoadingIndicator';
import { SECONDARY_ACTION } from './ui/formStyles';

interface InsightSource {
  items: ArchiveItemSummary[];
  generationFn: (titles: string[], language: Language) => Promise<string>;
  generationType: AIGenerationType;
}

/** One text a day is enough, so today's text from the archive is shown again. */
const findToday = (entries: AIArchiveEntry[], type: AIGenerationType, language: Language) => {
  const today = new Date().toDateString();
  const entry = entries.find(
    (candidate) =>
      candidate.type === type &&
      candidate.language === language &&
      new Date(candidate.timestamp).toDateString() === today,
  );
  return typeof entry?.content === 'string' ? entry.content : undefined;
};

const useInsight = ({ items, generationFn, generationType }: InsightSource) => {
  const { t, language } = useLanguage();
  const entries = useAtomValue(aiArchiveAtom);
  const addEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const [fresh, setFresh] = useState<{ language: Language; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const ask = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const titles = items.map(({ title }) => title);
      const text = await generationFn(titles, language);
      setFresh({ language, text });
      archiveAIGeneration(
        {
          type: generationType,
          content: text,
          language,
          prompt: `Item Titles: ${titles.join(', ')}`,
          sources: items.slice(0, 5),
        },
        addEntry,
        autoArchive,
      );
    } catch (aiError) {
      logger.error('AI insight generation failed:', aiError);
      setError(formatAiError(aiError, t));
    } finally {
      setIsLoading(false);
    }
  };

  const text =
    fresh?.language === language ? fresh.text : findToday(entries, generationType, language);
  return { text, error, isLoading, ask };
};

/** One text by the AI, made when asked for. */
export const AIInsightPanel: React.FC<InsightSource & { buttonLabel: string }> = ({
  buttonLabel,
  ...source
}) => {
  const { t } = useLanguage();
  const hasKey = useAtomValue(hasGeminiApiKeyAtom);
  const { text, error, isLoading, ask } = useInsight(source);

  if (text) return <p className="max-w-[66ch] leading-relaxed">{text}</p>;
  if (isLoading) return <AILoadingIndicator type="story" />;
  if (!hasKey) return <GeminiKeyPrompt />;
  return (
    <div className="flex flex-col items-start gap-3">
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        onClick={ask}
        disabled={source.items.length === 0}
        className={SECONDARY_ACTION}
      >
        {error ? t('common:retry') : buttonLabel}
      </button>
    </div>
  );
};

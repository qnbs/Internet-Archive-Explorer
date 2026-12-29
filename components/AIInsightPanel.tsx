import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration, matchesRoute } from '@/services/aiPersistenceService';
import { aiReadyAtom } from '@/store/aiAccess';
import { addAIArchiveEntryAtom, aiArchiveAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom } from '@/store/settings';
import type { AIArchiveEntry, AIGenerationType, ArchiveItemSummary, Language } from '@/types';
import type { AiOrigin } from '@/types/ai';
import { formatAiError } from '@/utils/aiErrorMessage';
import { logger } from '@/utils/logger';
import { AILoadingIndicator } from './AILoadingIndicator';
import { InsightText } from './InsightText';
import { SECONDARY_ACTION } from './ui/formStyles';

interface InsightSource {
  items: ArchiveItemSummary[];
  generationFn: (
    titles: string[],
    language: Language,
    onReply?: (origin: AiOrigin) => void,
  ) => Promise<string>;
  generationType: AIGenerationType;
}

const dayOf = (time: number) => new Date(time).toDateString();

/** One text a day is enough, so today's text from the archive is shown again. */
const findToday = (entries: AIArchiveEntry[], type: AIGenerationType, language: Language) => {
  const today = dayOf(Date.now());
  const entry = entries.find(
    (candidate) =>
      matchesRoute(candidate) &&
      candidate.type === type &&
      candidate.language === language &&
      dayOf(candidate.timestamp) === today,
  );
  return typeof entry?.content === 'string' ? entry.content : undefined;
};

const useInsight = ({ items, generationFn, generationType }: InsightSource) => {
  const { t, language } = useLanguage();
  const entries = useAtomValue(aiArchiveAtom);
  const addEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const [fresh, setFresh] = useState<{ key: string; text: string } | null>(null);
  const [error, setError] = useState<{ key: string; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const keyOfToday = () => `${language} ${dayOf(Date.now())}`;

  const ask = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const titles = items.map(({ title }) => title);
      let origin: AiOrigin | undefined;
      const text = await generationFn(titles, language, (info) => {
        origin = info;
      });
      setFresh({ key: keyOfToday(), text });
      archiveAIGeneration(
        {
          origin,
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
      setError({ key: keyOfToday(), text: formatAiError(aiError, t) });
    } finally {
      setIsLoading(false);
    }
  };

  const text =
    fresh?.key === keyOfToday() ? fresh.text : findToday(entries, generationType, language);
  const errorText = error?.key === keyOfToday() ? error.text : null;
  return { text, isFresh: fresh !== null, error: errorText, isLoading, ask };
};

interface InsightRequestProps {
  label: string;
  /** There is nothing to write about. */
  isEmpty: boolean;
  isLoading: boolean;
  error: string | null;
  ask: () => Promise<void>;
}

/** The button stays while waiting, so that the focus stays too. */
const InsightRequest: React.FC<InsightRequestProps> = ({
  label,
  isEmpty,
  isLoading,
  error,
  ask,
}) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-start gap-3">
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        onClick={() => void ask()}
        disabled={isEmpty}
        aria-disabled={isLoading || undefined}
        className={`${SECONDARY_ACTION} aria-disabled:opacity-50`}
      >
        {error ? t('common:retry') : label}
      </button>
      {isLoading && <AILoadingIndicator type="insight" />}
    </div>
  );
};

/** One text by the AI, made when asked for. */
export const AIInsightPanel: React.FC<InsightSource & { buttonLabel: string }> = ({
  buttonLabel,
  ...source
}) => {
  const hasKey = useAtomValue(aiReadyAtom);
  const { text, isFresh, ...request } = useInsight(source);

  return (
    <>
      <div aria-live="polite">{text && <InsightText text={text} isFresh={isFresh} />}</div>
      {!text && !hasKey && <GeminiKeyPrompt />}
      {!text && hasKey && (
        <InsightRequest {...request} label={buttonLabel} isEmpty={source.items.length === 0} />
      )}
    </>
  );
};

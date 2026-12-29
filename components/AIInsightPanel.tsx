import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { useAiOperation } from '@/hooks/useAiOperation';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration, matchesRoute } from '@/services/aiPersistenceService';
import { aiReadyAtom } from '@/store/aiAccess';
import { addAIArchiveEntryAtom, aiArchiveAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom } from '@/store/settings';
import type { AIArchiveEntry, AIGenerationType, ArchiveItemSummary, Language } from '@/types';
import type { AiOrigin } from '@/types/ai';
import { AiTask } from './ai/AiTask';
import { InsightText } from './InsightText';

interface InsightSource {
  items: ArchiveItemSummary[];
  generationFn: (
    titles: string[],
    language: Language,
    onReply?: (origin: AiOrigin) => void,
    signal?: AbortSignal,
  ) => Promise<string>;
  generationType: AIGenerationType;
}

const dayOf = (time: number) => new Date(time).toDateString();

/** One text a day is enough, so today's text from the archive is shown again. */
export const findToday = (
  entries: AIArchiveEntry[],
  type: AIGenerationType,
  language: Language,
) => {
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
  const { language } = useLanguage();
  const entries = useAtomValue(aiArchiveAtom);
  const addEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const { run, pending, failure, cancel } = useAiOperation();
  const [fresh, setFresh] = useState<{ key: string; text: string } | null>(null);

  const keyOfToday = () => `${language} ${dayOf(Date.now())}`;

  const ask = () => {
    const titles = items.map(({ title }) => title);
    let origin: AiOrigin | undefined;
    const onReply = (info: AiOrigin) => {
      origin = info;
    };
    void run(
      (signal) => generationFn(titles, language, onReply, signal),
      (text) => {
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
      },
    );
  };

  const text =
    fresh?.key === keyOfToday() ? fresh.text : findToday(entries, generationType, language);
  return { text, isFresh: fresh !== null, pending, failure, ask, cancel };
};

interface AIInsightPanelProps extends InsightSource {
  buttonLabel: string;
  /** What the AI will do, where the heading does not say it. */
  hint?: string;
}

/** One text by the AI, made when asked for. */
export const AIInsightPanel: React.FC<AIInsightPanelProps> = ({ buttonLabel, hint, ...source }) => {
  const { t } = useLanguage();
  const hasKey = useAtomValue(aiReadyAtom);
  const { text, isFresh, pending, failure, ask, cancel } = useInsight(source);

  return (
    <>
      <div aria-live="polite">{text && <InsightText text={text} isFresh={isFresh} />}</div>
      {!text && !hasKey && <GeminiKeyPrompt />}
      {!text && hasKey && (
        <AiTask
          work="insight"
          hint={hint}
          startLabel={buttonLabel}
          isDisabled={source.items.length === 0}
          isPending={pending}
          failure={failure}
          onStart={ask}
          onCancel={cancel}
        />
      )}
      {(text || hasKey) && <p className="mt-2 text-sm text-soft">{t('aiTools:onlyTitles')}</p>}
    </>
  );
};

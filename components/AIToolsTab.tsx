import { useAtomValue, useSetAtom } from 'jotai';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { aiReadyAtom } from '@/store/aiAccess';
import type { AiOrigin } from '@/types/ai';
import { formatAiError } from '@/utils/aiErrorMessage';
import { useLanguage } from '../hooks/useLanguage';
import { useSearchAndGo } from '../hooks/useSearchAndGo';
import { archiveAIGeneration, findArchivedItemAnalysis } from '../services/aiPersistenceService';
import { extractEntities, getSummary } from '../services/aiService';
import { addAIArchiveEntryAtom, aiArchiveAtom } from '../store/aiArchive';
import { autoArchiveAIAtom, autoRunEntityExtractionAtom, summaryToneAtom } from '../store/settings';
import { AIGenerationType, type ArchiveItemSummary, type ExtractedEntities } from '../types';
import { AILoadingIndicator } from './AILoadingIndicator';
import { InfoIcon, SparklesIcon, TagIcon } from './Icons';
import { Spinner } from './Spinner';

interface AIToolsTabProps {
  item: ArchiveItemSummary;
  textContent: string | null;
  isLoadingText: boolean;
  textError: string | null;
  onClose: () => void;
}

function useAutomaticExtraction(
  identifier: string,
  ready: boolean,
  idle: boolean,
  extract: () => Promise<void>,
) {
  // A language change alone must not retry a potentially billable request.
  const attempted = useRef<string | null>(null);
  const enabled = useAtomValue(autoRunEntityExtractionAtom);
  useEffect(() => {
    if (!enabled) return;
    if (!ready || !idle) return;
    if (attempted.current === identifier) return;
    attempted.current = identifier;
    void extract();
  }, [enabled, identifier, ready, idle, extract]);
}

const ErrorDisplay: React.FC<{ error: string | null; onRetry: () => void }> = ({
  error,
  onRetry,
}) => {
  const { t } = useLanguage();
  if (!error) return null;
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center space-y-2 text-ink text-sm p-3 bg-page border border-edge rounded-lg"
    >
      <div className="flex items-start space-x-2 text-center">
        <InfoIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <span>{error}</span>
      </div>
      <button onClick={onRetry} className={SECONDARY_ACTION}>
        {t('common:retry')}
      </button>
    </div>
  );
};

function useTextAnalysis({ item, textContent }: Pick<AIToolsTabProps, 'item' | 'textContent'>) {
  const [summary, setSummary] = useState<string>('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [entities, setEntities] = useState<ExtractedEntities | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [entityError, setEntityError] = useState<string | null>(null);

  const { t, language } = useLanguage();

  const summaryTone = useAtomValue(summaryToneAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const aiArchive = useAtomValue(aiArchiveAtom);
  const addAIEntry = useSetAtom(addAIArchiveEntryAtom);
  const ready = useAtomValue(aiReadyAtom);

  const handleGenerateSummary = useCallback(async () => {
    if (!textContent) return;
    setIsSummarizing(true);
    setSummaryError(null);
    setSummary('');

    const archiveOptions = { tone: summaryTone };
    const archivedSummary = findArchivedItemAnalysis<string>(aiArchive, {
      identifier: item.identifier,
      type: AIGenerationType.Summary,
      language,
      options: archiveOptions,
    });
    if (archivedSummary) {
      setSummary(archivedSummary);
      setIsSummarizing(false);
      return;
    }

    try {
      if (textContent.length < 250) {
        setSummaryError(t('aiTools:summaryErrorShort'));
        setIsSummarizing(false);
        return;
      }
      let origin: AiOrigin | undefined;
      const generatedSummary = await getSummary(textContent, language, summaryTone, (info) => {
        origin = info;
      });
      setSummary(generatedSummary);
      archiveAIGeneration(
        {
          origin,
          type: AIGenerationType.Summary,
          content: generatedSummary,
          language: language,
          source: item,
          prompt: JSON.stringify(archiveOptions),
        },
        addAIEntry,
        autoArchive,
      );
    } catch (err) {
      setSummaryError(formatAiError(err, t));
    } finally {
      setIsSummarizing(false);
    }
  }, [textContent, language, summaryTone, t, item, aiArchive, addAIEntry, autoArchive]);

  const handleExtractEntities = useCallback(async () => {
    if (!textContent || isExtracting) return;
    setIsExtracting(true);
    setEntityError(null);

    const archivedEntities = findArchivedItemAnalysis<ExtractedEntities>(aiArchive, {
      identifier: item.identifier,
      type: AIGenerationType.Entities,
      language,
    });
    if (archivedEntities) {
      setEntities(archivedEntities);
      setIsExtracting(false);
      return;
    }

    try {
      let origin: AiOrigin | undefined;
      const result = await extractEntities(textContent, language, (info) => {
        origin = info;
      });
      setEntities(result);
      archiveAIGeneration(
        {
          origin,
          type: AIGenerationType.Entities,
          content: result,
          language: language,
          source: item,
        },
        addAIEntry,
        autoArchive,
      );
    } catch (err) {
      setEntityError(formatAiError(err, t));
    } finally {
      setIsExtracting(false);
    }
  }, [textContent, isExtracting, language, t, item, aiArchive, addAIEntry, autoArchive]);

  useAutomaticExtraction(
    item.identifier,
    ready && !!textContent,
    !entities && !isExtracting,
    handleExtractEntities,
  );

  return {
    ready,
    summary,
    isSummarizing,
    summaryError,
    handleGenerateSummary,
    entities,
    isExtracting,
    entityError,
    handleExtractEntities,
  };
}
export const AIToolsTab: React.FC<AIToolsTabProps> = ({
  item,
  textContent,
  isLoadingText,
  textError,
  onClose,
}) => {
  const { t } = useLanguage();
  const {
    ready,
    summary,
    isSummarizing,
    summaryError,
    handleGenerateSummary,
    entities,
    isExtracting,
    entityError,
    handleExtractEntities,
  } = useTextAnalysis({ item, textContent });
  if (!ready) {
    return <GeminiKeyPrompt className="my-4" />;
  }

  if (isLoadingText) {
    return (
      <div className="flex justify-center items-center h-40">
        <Spinner />
      </div>
    );
  }

  if (textError || !textContent) {
    return (
      <div className="flex items-center justify-center h-40 text-center text-ink">
        <p>{textError || t('common:error')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Summary
        text={summary}
        loading={isSummarizing}
        error={summaryError}
        generate={handleGenerateSummary}
      />
      <Entities
        entities={entities}
        isExtracting={isExtracting}
        entityError={entityError}
        handleExtractEntities={handleExtractEntities}
        onClose={onClose}
      />
    </div>
  );
};

function Entities({
  entities,
  isExtracting,
  entityError,
  handleExtractEntities,
  onClose,
}: Pick<
  ReturnType<typeof useTextAnalysis>,
  'entities' | 'isExtracting' | 'entityError' | 'handleExtractEntities'
> & { onClose: () => void }) {
  const { t } = useLanguage();
  const searchAndGo = useSearchAndGo();
  const handleEntityClick = (entity: string) => {
    searchAndGo(`"${entity}"`);
    onClose();
  };

  const EntitySection: React.FC<{ title: string; items: string[] }> = ({ title, items }) => {
    if (!items || items.length === 0) return null;
    return (
      <div>
        <h4 className="font-semibold text-ink mb-2">{title}</h4>
        <div className="flex flex-wrap gap-2">
          {items.map((e, i) => (
            <button
              key={`${title}-${i}`}
              onClick={() => handleEntityClick(e)}
              className={SECONDARY_ACTION}
            >
              {e}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="flex items-center flex-wrap gap-2 justify-between mb-3">
        <h3 className="text-lg font-semibold text-ink flex items-center">
          <TagIcon className="h-5 w-5 mr-2" /> {t('aiTools:entityAnalysisTitle')}
        </h3>
        <button
          onClick={handleExtractEntities}
          disabled={isExtracting}
          className={SECONDARY_ACTION}
        >
          <span>{isExtracting ? t('aiTools:extracting') : t('aiTools:extract')}</span>
        </button>
      </div>
      <div className="bg-page rounded-lg p-3 border border-line min-h-[100px] space-y-4">
        {isExtracting && <AILoadingIndicator type="entities" />}
        <ErrorDisplay error={entityError} onRetry={handleExtractEntities} />
        {entities && (
          <>
            <EntitySection title={t('common:people')} items={entities.people} />
            <EntitySection title={t('common:places')} items={entities.places} />
            <EntitySection title={t('common:organizations')} items={entities.organizations} />
            <EntitySection title={t('common:dates')} items={entities.dates} />
          </>
        )}
        {!isExtracting && !entityError && !entities && (
          <p className="text-soft text-sm">{t('aiTools:extractPrompt')}</p>
        )}
      </div>
    </div>
  );
}

function Summary({
  text: summary,
  loading: isSummarizing,
  error: summaryError,
  generate: handleGenerateSummary,
}: {
  text: string;
  loading: boolean;
  error: string | null;
  generate: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div>
      <div className="flex items-center flex-wrap gap-2 justify-between mb-2">
        <h3 className="text-lg font-semibold text-ink flex items-center">
          <SparklesIcon className="w-5 h-5 mr-2" /> {t('aiTools:summaryTitle')}
        </h3>
        <button
          onClick={handleGenerateSummary}
          disabled={isSummarizing}
          className={SECONDARY_ACTION}
        >
          <span>{isSummarizing ? t('aiTools:generating') : t('aiTools:generate')}</span>
        </button>
      </div>
      <div className="bg-page rounded-lg p-4 border border-line min-h-[100px]">
        {isSummarizing && <AILoadingIndicator type="summary" />}
        <ErrorDisplay error={summaryError} onRetry={handleGenerateSummary} />
        {summary && <p className="text-ink text-sm leading-relaxed">{summary}</p>}
        {!isSummarizing && !summaryError && !summary && (
          <p className="text-soft text-sm">{t('aiTools:generatePrompt')}</p>
        )}
      </div>
    </div>
  );
}

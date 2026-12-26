import { useAtomValue, useSetAtom } from 'jotai';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { SparklesIcon, TagIcon } from '@/components/Icons';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration } from '@/services/aiPersistenceService';
import { extractEntities, getSummary } from '@/services/aiService';
import { aiReadyAtom } from '@/store/aiAccess';
import { addAIArchiveEntryAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom } from '@/store/settings';
import type { ExtractedEntities, Language, WorksetDocument } from '@/types';
import { AIGenerationType, type AiOrigin } from '@/types/ai';
import { formatAiError } from '@/utils/aiErrorMessage';
import { AnalysisPane } from './AnalysisPane';
import { AskAIModal } from './AskAIModal';

interface AnalysisToolbarProps {
  document: WorksetDocument;
  textContent: string;
}

async function analyze(
  type: 'summary' | 'entities',
  textContent: string,
  language: Language,
  signal: AbortSignal,
) {
  let origin: AiOrigin | undefined;
  const received = (info: AiOrigin) => {
    origin = info;
  };
  const summary = type === 'summary';
  const data = summary
    ? await getSummary(textContent, language, 'detailed', received, signal)
    : await extractEntities(textContent, language, received, signal);
  return { summary, origin, data };
}

export const AnalysisToolbar: React.FC<AnalysisToolbarProps> = ({ document, textContent }) => {
  const { t, language } = useLanguage();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<{
    type: 'summary' | 'entities';
    data: string | ExtractedEntities;
  } | null>(null);
  const [isAskModalOpen, setIsAskModalOpen] = useState(false);
  const { addToast } = useToast();

  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);
  const ready = useAtomValue(aiReadyAtom);
  const [setup, setSetup] = useState(false);
  const archive = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const handleAnalyze = useCallback(
    async (type: 'summary' | 'entities') => {
      if (running.current) return;
      if (!ready) {
        setSetup(true);
        return;
      }
      const controller = new AbortController();
      running.current = controller;
      setIsAnalyzing(true);
      setAnalysis(null);
      try {
        const { summary, origin, data } = await analyze(
          type,
          textContent,
          language,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setAnalysis({ type, data });
        archiveAIGeneration(
          {
            type: summary ? AIGenerationType.Summary : AIGenerationType.Entities,
            language,
            source: document,
            content: data,
            origin,
            prompt: summary ? JSON.stringify({ tone: 'detailed' }) : undefined,
          },
          archive,
          autoArchive,
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        addToast(
          error instanceof Error ? formatAiError(error, t) : t('scriptorium:toast.analysisError'),
          'error',
        );
      } finally {
        running.current = null;
        setIsAnalyzing(false);
      }
    },
    [ready, document, archive, autoArchive, textContent, language, addToast, t],
  );

  return (
    <>
      <div className="flex shrink-0 items-center gap-1" aria-busy={isAnalyzing}>
        <button
          onClick={() => handleAnalyze('summary')}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-link hover:bg-page focus-visible:outline focus-visible:outline-board"
          title={t('aiTools:summaryTitle')}
        >
          <SparklesIcon className="w-5 h-5" />
        </button>
        <button
          onClick={() => handleAnalyze('entities')}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-link hover:bg-page focus-visible:outline focus-visible:outline-board"
          title={t('aiTools:entityAnalysisTitle')}
        >
          <TagIcon className="w-5 h-5" />
        </button>
        <button
          onClick={() => setIsAskModalOpen(true)}
          className="min-h-11 px-2 font-semibold rounded-md text-link hover:bg-page focus-visible:outline focus-visible:outline-board"
          title={t('aiTools:ask')}
        >
          {t('aiTools:ask')}
        </button>
      </div>
      {setup && (
        <Modal title={t('settings:provider.label')} onClose={() => setSetup(false)}>
          <GeminiKeyPrompt onNavigate={() => setSetup(false)} />
        </Modal>
      )}
      {(analysis || isAnalyzing) && (
        <AnalysisPane
          analysis={analysis}
          isAnalyzing={isAnalyzing}
          onClose={() => {
            running.current?.abort();
            setAnalysis(null);
            setIsAnalyzing(false);
          }}
        />
      )}
      {isAskModalOpen && (
        <AskAIModal
          textContent={textContent}
          document={document}
          onClose={() => setIsAskModalOpen(false)}
        />
      )}
    </>
  );
};

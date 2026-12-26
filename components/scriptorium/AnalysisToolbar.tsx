import { useAtomValue, useSetAtom } from 'jotai';
import React, { useState } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { SparklesIcon, TagIcon } from '@/components/Icons';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import { useAiOperation } from '@/hooks/useAiOperation';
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
  const { pending: isAnalyzing, run, cancel } = useAiOperation();
  const [kind, setKind] = useState<'summary' | 'entities'>('summary');
  const [analysis, setAnalysis] = useState<{
    type: 'summary' | 'entities';
    data: string | ExtractedEntities;
  } | null>(null);
  const [isAskModalOpen, setIsAskModalOpen] = useState(false);
  const { addToast } = useToast();

  const ready = useAtomValue(aiReadyAtom);
  const [setup, setSetup] = useState(false);
  const archive = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  function handleAnalyze(type: 'summary' | 'entities') {
    if (!ready) {
      setSetup(true);
      return;
    }
    setKind(type);
    setAnalysis(null);
    void run(
      (signal) => analyze(type, textContent, language, signal),
      ({ summary, origin, data }) => {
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
      },
      (error) => addToast(formatAiError(error, t), 'error'),
    );
  }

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
          className="min-h-11 min-w-11 px-2 font-semibold rounded-md text-link hover:bg-page focus-visible:outline focus-visible:outline-board"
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
          kind={kind}
          isAnalyzing={isAnalyzing}
          onClose={() => {
            cancel();
            setAnalysis(null);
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

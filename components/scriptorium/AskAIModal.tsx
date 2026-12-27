import { useAtomValue, useSetAtom } from 'jotai';
import { Sparkles } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { useAiOperation } from '@/hooks/useAiOperation';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration } from '@/services/aiPersistenceService';
import { answerFromText } from '@/services/aiService';
import { aiReadyAtom } from '@/store/aiAccess';
import { addAIArchiveEntryAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom } from '@/store/settings';
import { AIGenerationType, type WorksetDocument } from '@/types';
import type { AiOrigin } from '@/types/ai';
import { formatAiError } from '@/utils/aiErrorMessage';
import { Spinner } from '../Spinner';
import { FIELD, PRIMARY_ACTION } from '../ui/formStyles';
import { Modal } from '../ui/Modal';

interface AskAIModalProps {
  textContent: string;
  document: WorksetDocument;
  onClose: () => void;
}

export const AskAIModal: React.FC<AskAIModalProps> = ({ textContent, document, onClose }) => {
  const { t, language } = useLanguage();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const { pending: isLoading, run, cancel } = useAiOperation();
  const addAIEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const ready = useAtomValue(aiReadyAtom);

  const handleClose = () => {
    cancel();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;
    setAnswer('');
    void run(
      async (signal) => {
        let origin: AiOrigin | undefined;
        const result = await answerFromText(
          trimmed,
          textContent,
          language,
          (info) => {
            origin = info;
          },
          signal,
        );
        return { result, origin };
      },
      ({ result, origin }) => {
        setAnswer(result);
        archiveAIGeneration(
          {
            origin,
            type: AIGenerationType.Answer,
            content: result,
            language,
            prompt: trimmed,
            source: document,
          },
          addAIEntry,
          autoArchive,
        );
      },
      (err) => setAnswer(formatAiError(err, t)),
    );
  };

  return (
    <Modal title={t('aiTools:askAboutText')} onClose={handleClose}>
      {!ready ? (
        <GeminiKeyPrompt onNavigate={handleClose} />
      ) : (
        <div className="space-y-4">
          <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
            <input
              data-autofocus
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t('aiTools:askPlaceholder')}
              aria-label={t('aiTools:askPlaceholder')}
              className={FIELD}
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !question.trim()}
              className={`shrink-0 ${PRIMARY_ACTION} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isLoading ? t('common:loading') : t('aiTools:ask')}</span>
            </button>
          </form>
          <div
            aria-live="polite"
            aria-busy={isLoading}
            className="min-h-[100px] rounded-md border border-edge bg-page p-4 text-ink"
          >
            {isLoading && (
              <div className="flex justify-center">
                <Spinner />
              </div>
            )}
            {answer && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{answer}</p>}
          </div>
        </div>
      )}
    </Modal>
  );
};

import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { SparklesIcon } from '@/components/Icons';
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
  const [isLoading, setIsLoading] = useState(false);
  const addAIEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const ready = useAtomValue(aiReadyAtom);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || isLoading) return;
    setIsLoading(true);
    setAnswer('');
    try {
      let origin: AiOrigin | undefined;
      const result = await answerFromText(question, textContent, language, (info) => {
        origin = info;
      });
      setAnswer(result);
      archiveAIGeneration(
        {
          origin,
          type: AIGenerationType.Answer,
          content: result,
          language,
          prompt: question,
          source: document,
        },
        addAIEntry,
        autoArchive,
      );
    } catch (err) {
      setAnswer(formatAiError(err, t));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal title={t('aiTools:askAboutText')} onClose={onClose}>
      {!ready ? (
        <GeminiKeyPrompt onNavigate={onClose} />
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
              className={PRIMARY_ACTION}
            >
              <SparklesIcon className="h-4 w-4" />
              <span>{isLoading ? t('common:loading') : t('aiTools:ask')}</span>
            </button>
          </form>
          <div
            aria-live="polite"
            aria-busy={isLoading}
            className="min-h-[100px] rounded-lg bg-gray-100 p-4 dark:bg-gray-900/50"
          >
            {isLoading && (
              <div className="flex justify-center">
                <Spinner />
              </div>
            )}
            {answer && <p className="whitespace-pre-wrap break-words">{answer}</p>}
          </div>
        </div>
      )}
    </Modal>
  );
};

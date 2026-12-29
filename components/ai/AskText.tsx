import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useId, useState } from 'react';
import { FIELD, FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useAiOperation } from '@/hooks/useAiOperation';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration, findArchivedItemAnalysis } from '@/services/aiPersistenceService';
import { answerFromText } from '@/services/aiService';
import { addAIArchiveEntryAtom, aiArchiveAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom } from '@/store/settings';
import { AIGenerationType, type ArchiveItemSummary, type Language } from '@/types';
import type { AiOrigin } from '@/types/ai';
import { AiFailure, AiWorking } from './AiTask';

interface Answer {
  question: string;
  content: string;
  /** The text and the language it was given for. */
  text: string;
  language: Language;
}

/** Answers a question from the text alone. A stored answer is shown without paying again. */
export const AskText: React.FC<{ item: ArchiveItemSummary; text: string }> = ({ item, text }) => {
  const { t, language } = useLanguage();
  const id = useId();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const { pending: isPending, failure, run, cancel } = useAiOperation();
  const archive = useAtomValue(aiArchiveAtom);
  const addEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);

  const show = (asked: string, content: string) => {
    setAnswer({ question: asked, content, text, language });
    setQuestion('');
  };

  const ask = (event: React.FormEvent) => {
    event.preventDefault();
    const asked = question.trim();
    if (!asked) return;
    const stored = findArchivedItemAnalysis<string>(archive, {
      identifier: item.identifier,
      type: AIGenerationType.Answer,
      language,
      prompt: asked,
    });
    if (stored) {
      cancel();
      show(asked, stored);
      return;
    }
    void run(
      async (signal) => {
        let origin: AiOrigin | undefined;
        const content = await answerFromText(asked, text, language, {
          onReply: (info) => {
            origin = info;
          },
          signal,
        });
        return { content, origin };
      },
      ({ content, origin }) => {
        show(asked, content);
        archiveAIGeneration(
          { origin, type: AIGenerationType.Answer, content, language, prompt: asked, source: item },
          addEntry,
          autoArchive,
        );
      },
    );
  };

  return (
    <div className="space-y-4">
      <form onSubmit={ask} className="max-w-[70ch]">
        <label htmlFor={id} className={FIELD_LABEL}>
          {t('aiTools:question')}
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id={id}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={t('aiTools:askPlaceholder')}
            readOnly={isPending}
            className={`${FIELD} min-w-0 flex-1 basis-56`}
          />
          <button
            type="submit"
            aria-disabled={isPending || !question.trim()}
            className={SECONDARY_ACTION}
          >
            {t('aiTools:ask')}
          </button>
        </div>
      </form>
      {isPending && <AiWorking work="answer" onCancel={cancel} />}
      {!!failure && <AiFailure failure={failure} />}
      <div aria-live="polite">
        {answer?.language === language && answer.text === text && (
          <div className="max-w-[70ch] space-y-1 [overflow-wrap:anywhere]">
            <p className="font-bold text-ink">{answer.question}</p>
            <p className="whitespace-pre-wrap leading-relaxed text-ink">{answer.content}</p>
          </div>
        )}
      </div>
    </div>
  );
};

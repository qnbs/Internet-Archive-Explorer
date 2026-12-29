import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useId, useState } from 'react';
import { FIELD, FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useAiOperation } from '@/hooks/useAiOperation';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration } from '@/services/aiPersistenceService';
import { answerFromText } from '@/services/aiService';
import { addAIArchiveEntryAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom } from '@/store/settings';
import { AIGenerationType, type ArchiveItemSummary } from '@/types';
import type { AiOrigin } from '@/types/ai';
import { AiFailure, AiWorking } from './AiTask';

/** Answers a question from the text alone. */
export const AskText: React.FC<{ item: ArchiveItemSummary; text: string }> = ({ item, text }) => {
  const { t, language } = useLanguage();
  const id = useId();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<{ question: string; text: string } | null>(null);
  const { pending: isPending, failure, run, cancel } = useAiOperation();
  const addEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);

  const ask = (event: React.FormEvent) => {
    event.preventDefault();
    const asked = question.trim();
    if (!asked) return;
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
        setAnswer({ question: asked, text: content });
        setQuestion('');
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
            disabled={isPending || !question.trim()}
            className={SECONDARY_ACTION}
          >
            {t('aiTools:ask')}
          </button>
        </div>
      </form>
      {isPending && <AiWorking work="answer" onCancel={cancel} />}
      {!!failure && <AiFailure failure={failure} />}
      <div aria-live="polite">
        {answer && (
          <div className="max-w-[70ch] space-y-1 [overflow-wrap:anywhere]">
            <p className="font-bold text-ink">{answer.question}</p>
            <p className="whitespace-pre-wrap leading-relaxed text-ink">{answer.text}</p>
          </div>
        )}
      </div>
    </div>
  );
};

import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useAiOperation } from '@/hooks/useAiOperation';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration } from '@/services/aiPersistenceService';
import { generateStory } from '@/services/aiService';
import { addAIArchiveEntryAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom } from '@/store/settings';
import { storyAtom, storyDraftAtom } from '@/store/storyteller';
import { AIGenerationType } from '@/types';
import type { AiOrigin } from '@/types/ai';

/** The draft, the latest story and the way from one to the other. */
export const useStoryteller = () => {
  const { language } = useLanguage();
  const [draft, setDraft] = useAtom(storyDraftAtom);
  const [story, setStory] = useAtom(storyAtom);
  const addAIEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const { run, pending, failure, cancel } = useAiOperation();

  const write = () => {
    const prompt = draft.trim();
    if (!prompt) return;
    let origin: AiOrigin | undefined;
    const onReply = (info: AiOrigin) => {
      origin = info;
    };
    void run(
      (signal) => generateStory(prompt, language, onReply, signal),
      (text) => {
        setStory({ draft: prompt, text });
        archiveAIGeneration(
          { origin, type: AIGenerationType.Story, content: text, language, prompt },
          addAIEntry,
          autoArchive,
        );
      },
    );
  };

  return { draft, setDraft, story, write, pending, failure, cancel };
};

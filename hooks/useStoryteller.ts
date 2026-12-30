import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useAiOperation } from '@/hooks/useAiOperation';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration } from '@/services/aiPersistenceService';
import { generateStory } from '@/services/aiService';
import { addAIArchiveEntryAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom } from '@/store/settings';
import { storyAtom, storyDraftAtom, storyFindsAtom } from '@/store/storyteller';
import { AIGenerationType } from '@/types';
import type { AiOrigin } from '@/types/ai';
import { storyPrompt } from '@/utils/storyFinds';

/** The draft, the latest story and the way from one to the other. */
export const useStoryteller = () => {
  const { language } = useLanguage();
  const [draft, setDraft] = useAtom(storyDraftAtom);
  const finds = useAtomValue(storyFindsAtom);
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
      (signal) => generateStory(storyPrompt(prompt, finds), language, onReply, signal),
      (text) => {
        setStory({ draft: prompt, text, finds, language });
        archiveAIGeneration(
          { origin, type: AIGenerationType.Story, content: text, language, prompt, sources: finds },
          addAIEntry,
          autoArchive,
        );
      },
    );
  };

  return { draft, setDraft, story, write, pending, failure, cancel };
};

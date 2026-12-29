import { useAtomValue, useSetAtom } from 'jotai';
import { useState } from 'react';
import { archiveAIGeneration, findArchivedItemAnalysis } from '@/services/aiPersistenceService';
import { extractEntities, getSummary } from '@/services/aiService';
import { addAIArchiveEntryAtom, aiArchiveAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom, summaryToneAtom } from '@/store/settings';
import {
  AIGenerationType,
  type ArchiveItemSummary,
  type ExtractedEntities,
  type Language,
} from '@/types';
import type { AiOrigin } from '@/types/ai';
import { useAiOperation } from './useAiOperation';
import { useLanguage } from './useLanguage';

const SHORTEST_TEXT = 250;

interface Results {
  summary: string;
  entities: ExtractedEntities;
}

interface TextAnalysisTask<Kind extends keyof Results> {
  item: ArchiveItemSummary;
  text: string | null;
  type: AIGenerationType;
  /** What the answer depends on, besides the text and the language. */
  options?: Record<string, unknown>;
  request: (
    text: string,
    language: Language,
    onReply: (origin: AiOrigin) => void,
    signal: AbortSignal,
  ) => Promise<Results[Kind]>;
}

/** An answer that is stored already is shown without asking and paying again. */
function useTextAnalysis<Kind extends keyof Results>({
  item,
  text,
  type,
  options,
  request,
}: TextAnalysisTask<Kind>) {
  const { language } = useLanguage();
  const archive = useAtomValue(aiArchiveAtom);
  const addEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const { run, pending, failure, cancel } = useAiOperation();
  const prompt = options && JSON.stringify(options);
  const variant = `${language} ${prompt}`;
  const [fresh, setFresh] = useState<{ variant: string; content: Results[Kind] } | null>(null);

  const content =
    fresh?.variant === variant
      ? fresh.content
      : findArchivedItemAnalysis<Results[Kind]>(archive, {
          identifier: item.identifier,
          type,
          language,
          options,
        });

  const start = () => {
    if (!text) return;
    void run(
      async (signal) => {
        let origin: AiOrigin | undefined;
        const answer = await request(
          text,
          language,
          (info) => {
            origin = info;
          },
          signal,
        );
        return { answer, origin };
      },
      ({ answer, origin }) => {
        setFresh({ variant, content: answer });
        archiveAIGeneration(
          { origin, type, content: answer, language, source: item, prompt },
          addEntry,
          autoArchive,
        );
      },
    );
  };

  return { content, start, isPending: pending, failure, cancel };
}

export const useSummary = (item: ArchiveItemSummary, text: string | null) => {
  const tone = useAtomValue(summaryToneAtom);
  const analysis = useTextAnalysis<'summary'>({
    item,
    text,
    type: AIGenerationType.Summary,
    options: { tone },
    request: (content, language, onReply, signal) =>
      getSummary(content, language, tone, onReply, signal),
  });
  return { ...analysis, isTooShort: !!text && text.trim().length < SHORTEST_TEXT };
};

export const useFoundNames = (item: ArchiveItemSummary, text: string | null) =>
  useTextAnalysis<'entities'>({
    item,
    text,
    type: AIGenerationType.Entities,
    request: extractEntities,
  });

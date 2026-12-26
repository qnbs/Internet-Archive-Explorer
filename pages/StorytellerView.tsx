import { useAtomValue, useSetAtom } from 'jotai';
import React, { useState } from 'react';
import { AILoadingIndicator } from '@/components/AILoadingIndicator';
import { SparklesIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration } from '@/services/aiPersistenceService';
import { generateStory } from '@/services/aiService';
import { addAIArchiveEntryAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom } from '@/store/settings';
import { AIGenerationType } from '@/types';
import type { AiOrigin } from '@/types/ai';
import { formatAiError } from '@/utils/aiErrorMessage';
import { sanitizeHtml } from '@/utils/sanitizer';

const StorytellerView: React.FC = () => {
  const { t, language } = useLanguage();
  const [prompt, setPrompt] = useState('');
  const [story, setStory] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addAIEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setStory('');

    try {
      let origin: AiOrigin | undefined;
      const result = await generateStory(prompt, language, (info) => {
        origin = info;
      });
      setStory(result);
      archiveAIGeneration(
        { origin, type: AIGenerationType.Story, content: result, language, prompt: prompt },
        addAIEntry,
        autoArchive,
      );
    } catch (err) {
      setError(formatAiError(err, t));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 sm:space-y-8 animate-page-fade-in">
      <header className="text-center">
        <h1 className="text-2xl sm:text-4xl font-bold text-accent-600 dark:text-accent-400 flex flex-wrap items-center justify-center gap-2 sm:gap-3 break-words">
          <SparklesIcon className="w-8 h-8 sm:w-10 sm:h-10 flex-shrink-0" aria-hidden="true" />
          <span>{t('storyteller:title')}</span>
        </h1>
        <p className="mt-2 text-base sm:text-lg text-gray-600 dark:text-gray-400">
          {t('storyteller:description')}
        </p>
      </header>

      <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={t('storyteller:promptPlaceholder')}
          aria-label={t('storyteller:promptPlaceholder')}
          className="w-full min-w-0 sm:flex-1 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700/50 focus-within:border-accent-500 rounded-lg py-3 px-4 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none transition-colors"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || !prompt.trim()}
          className="w-full sm:w-auto sm:flex-shrink-0 flex items-center justify-center bg-accent-600 hover:bg-accent-500 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-300 shadow-lg disabled:bg-gray-500 disabled:cursor-not-allowed"
        >
          <SparklesIcon className="w-5 h-5 mr-2 flex-shrink-0" aria-hidden="true" />
          {isLoading ? t('storyteller:generating') : t('storyteller:generateButton')}
        </button>
      </form>

      <div className="p-6 bg-white dark:bg-gray-800/60 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700/50 min-h-[300px] flex flex-col justify-center">
        {isLoading ? (
          <AILoadingIndicator type="story" />
        ) : error ? (
          <div className="text-center text-red-500 dark:text-red-400">
            <h3 className="font-bold text-lg mb-2">Error</h3>
            <p>{error}</p>
          </div>
        ) : story ? (
          <div
            className="prose prose-lg dark:prose-invert max-w-none whitespace-pre-wrap animate-fade-in"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(story.replace(/\n/g, '<br />')) }}
          />
        ) : (
          <p className="text-center text-gray-500 dark:text-gray-400">
            {t('storyteller:initialMessage')}
          </p>
        )}
      </div>
    </div>
  );
};

export default StorytellerView;

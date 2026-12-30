import { useAtomValue } from 'jotai';
import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { StoryForm } from '@/components/storyteller/StoryForm';
import { StoryText } from '@/components/storyteller/StoryText';
import { EmptyState } from '@/components/ui/EmptyState';
import { useLanguage } from '@/hooks/useLanguage';
import { useStoryteller } from '@/hooks/useStoryteller';
import { aiReadyAtom } from '@/store/aiAccess';
import { formatAiError } from '@/utils/aiErrorMessage';

const StorytellerView: React.FC = () => {
  const { t } = useLanguage();
  const isReady = useAtomValue(aiReadyAtom);
  const { draft, setDraft, story, write, pending, failure, cancel } = useStoryteller();

  return (
    <div className="mx-auto max-w-4xl space-y-8 pt-2 animate-page-fade-in motion-reduce:animate-none">
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-label text-label-ink shadow-[inset_0_-3px_0_rgb(var(--stripe))]">
            <Icon name="story" className="h-6 w-6" />
          </span>
          <h1 className="min-w-0 text-2xl font-bold text-ink sm:text-3xl">
            {t('storyteller:title')}
          </h1>
        </div>
        <p className="max-w-[66ch] text-soft">{t('storyteller:description')}</p>
      </header>

      <StoryForm
        draft={draft}
        isReady={isReady}
        isWriting={pending}
        onChange={setDraft}
        onWrite={write}
        onCancel={cancel}
      />

      {failure !== null && (
        <EmptyState
          isError
          isCompact
          title={t('storyteller:failed')}
          text={formatAiError(failure, t)}
        />
      )}
      {story && <StoryText key={story.text} story={story} />}
    </div>
  );
};

export default StorytellerView;

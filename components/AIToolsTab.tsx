import { useAtomValue } from 'jotai';
import type React from 'react';
import { useEffect } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { useLanguage } from '@/hooks/useLanguage';
import { useFoundNames, useSummary } from '@/hooks/useTextAnalysis';
import { aiReadyAtom } from '@/store/aiAccess';
import { autoRunEntityExtractionAtom } from '@/store/settings';
import type { ArchiveItemSummary } from '@/types';
import { AskText } from './ai/AskText';
import { FoundNames, Summary } from './ai/TextAnalysis';
import { Spinner } from './Spinner';
import { LoadFailed } from './ui/LoadFailed';

interface AIToolsTabProps {
  item: ArchiveItemSummary;
  textContent: string | null;
  isLoadingText: boolean;
  textError: string | null;
  isRetrying: boolean;
  onRetry: () => void;
  /** Called when a name leads to the search, e.g. to close the surrounding dialog. */
  onClose?: () => void;
}

/** Asked without a click. Coming back or changing the language must not cost once more. */
const askedByItself = new Set<string>();

function useAutomaticStart(identifier: string, isWanted: boolean, start: () => void) {
  const isEnabled = useAtomValue(autoRunEntityExtractionAtom);
  useEffect(() => {
    if (!isEnabled || !isWanted || askedByItself.has(identifier)) return;
    // Waiting a moment keeps a view that is closed right away from asking.
    const timer = setTimeout(() => {
      askedByItself.add(identifier);
      start();
    });
    return () => clearTimeout(timer);
  }, [isEnabled, isWanted, identifier, start]);
}

export const AIToolsTab: React.FC<AIToolsTabProps> = ({
  item,
  textContent,
  isLoadingText,
  textError,
  isRetrying,
  onRetry,
  onClose,
}) => {
  const { t } = useLanguage();
  const isReady = useAtomValue(aiReadyAtom);
  const summary = useSummary(item, textContent);
  const names = useFoundNames(item, textContent);
  useAutomaticStart(
    item.identifier,
    isReady && !!textContent && !names.content && !names.isPending,
    names.start,
  );

  if (!isReady) return <GeminiKeyPrompt className="my-4" />;
  if (isLoadingText) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Spinner />
      </div>
    );
  }
  if (!textContent) {
    return textError ? (
      <LoadFailed isCompact message={textError} isRetrying={isRetrying} onRetry={onRetry} />
    ) : (
      <p className="text-soft">{t('aiTools:noText')}</p>
    );
  }

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-ink">{t('aiTools:summary.title')}</h3>
        <Summary analysis={summary} />
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-ink">{t('aiTools:names.title')}</h3>
        <FoundNames analysis={names} onLeave={onClose} />
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-ink">{t('aiTools:askAboutText')}</h3>
        <AskText item={item} text={textContent} />
      </section>
    </div>
  );
};

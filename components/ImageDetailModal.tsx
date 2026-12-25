import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useEffect, useState } from 'react';
import { ItemDetailProvider, useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useToast } from '@/contexts/ToastContext';
// FIX: Corrected import from useItemMetadata to useItemDetail, which is the correct hook.
import { useImageViewer } from '@/hooks/useImageViewer';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import { archiveAIGeneration, findArchivedItemAnalysis } from '@/services/aiPersistenceService';
import { analyzeImage, askAboutImage } from '@/services/geminiService';
import { addAIArchiveEntryAtom, aiArchiveAtom } from '@/store/aiArchive';
import {
  addLibraryItemAtom,
  libraryItemIdentifiersAtom,
  removeLibraryItemAtom,
} from '@/store/favorites';
import { autoArchiveAIAtom, enableAiFeaturesAtom } from '@/store/settings';
import {
  AIGenerationType,
  type ArchiveItemSummary,
  type ImageAnalysisResult,
  MediaType,
} from '@/types';
import { findBestImageUrl, ImageCorsFetchError, urlToBase64 } from '@/utils/imageUtils';
import { logger } from '@/utils/logger';
import { AILoadingIndicator } from './AILoadingIndicator';
import { ChevronDownIcon, ChevronUpIcon, SparklesIcon, StarIcon } from './Icons';
import { ImageStage } from './ImageStage';
import { ItemDetailSidebar } from './ItemDetailSidebar';
import { Spinner } from './Spinner';
import { FIELD } from './ui/formStyles';
import { Modal } from './ui/Modal';

const TagButton: React.FC<{ tag: string; onCloseModal: () => void }> = ({ tag, onCloseModal }) => {
  const searchAndGo = useSearchAndGo();
  const handleTagClick = () => {
    onCloseModal();
    setTimeout(() => searchAndGo(tag, { mediaType: new Set([MediaType.Image]) }), 300);
  };
  return (
    <button
      onClick={handleTagClick}
      className="bg-gray-200 text-gray-800 hover:bg-accent-700 hover:text-white dark:bg-gray-700 dark:text-gray-200 text-xs font-medium px-2 py-1 rounded-full transition-colors"
    >
      {tag}
    </button>
  );
};

interface Conversation {
  q: string;
  a: string;
}
interface AnalysisPanelProps {
  initialAnalysis: ImageAnalysisResult | null;
  isInitiallyAnalyzing: boolean;
  onAskFollowUp: (question: string) => Promise<string | null>;
  onCloseModal: () => void;
}
const AnalysisPanel: React.FC<AnalysisPanelProps> = ({
  initialAnalysis,
  isInitiallyAnalyzing,
  onAskFollowUp,
  onCloseModal,
}) => {
  const { t } = useLanguage();
  const [question, setQuestion] = useState('');
  const [conversation, setConversation] = useState<Conversation[]>([]);
  const [isAnswering, setIsAnswering] = useState(false);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setIsAnswering(true);
    const answer = await onAskFollowUp(question);

    setConversation((prev) => [
      ...prev,
      {
        q: question,
        a: answer || t('aiTools:summaryErrorApi'),
      },
    ]);

    setQuestion('');
    setIsAnswering(false);
  };

  return (
    <div className="space-y-4">
      {isInitiallyAnalyzing ? (
        <AILoadingIndicator type="summary" />
      ) : (
        initialAnalysis && (
          <div className="space-y-3 text-sm animate-fade-in">
            <p className="italic text-gray-700 dark:text-gray-300">
              "{initialAnalysis.description}"
            </p>
            {initialAnalysis.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {initialAnalysis.tags.map((tag) => (
                  <TagButton key={tag} tag={tag} onCloseModal={onCloseModal} />
                ))}
              </div>
            )}
          </div>
        )
      )}
      <div className="space-y-3">
        {conversation.map((turn, i) => (
          <div key={i} className="space-y-1 text-sm animate-fade-in">
            <p className="font-semibold text-gray-600 dark:text-gray-400">Q: {turn.q}</p>
            <p>A: {turn.a}</p>
          </div>
        ))}
      </div>
      <form onSubmit={handleAsk} className="flex gap-2 items-center">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t('aiTools:image.askPlaceholder')}
          aria-label={t('aiTools:image.askPlaceholder')}
          className={FIELD}
          disabled={isAnswering}
        />
        <button
          type="submit"
          disabled={isAnswering || !question.trim()}
          aria-label={t('aiTools:ask')}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-700 text-white disabled:bg-gray-500"
        >
          {isAnswering ? <Spinner size="sm" /> : <SparklesIcon className="w-4 h-4" />}
        </button>
      </form>
    </div>
  );
};

// --- Main Modal Component ---

interface ImageDetailModalProps {
  item: ArchiveItemSummary;
  onClose: () => void;
  onCreatorSelect: (creator: string) => void;
  onUploaderSelect: (uploader: string) => void;
}

const ImageDetailModalContent: React.FC<Omit<ImageDetailModalProps, 'item'>> = ({
  onClose,
  onCreatorSelect,
  onUploaderSelect,
}) => {
  const { addToast } = useToast();
  const { t, language } = useLanguage();

  const enableAiFeatures = useAtomValue(enableAiFeaturesAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const libraryItemIdentifiers = useAtomValue(libraryItemIdentifiersAtom);
  const addLibraryItem = useSetAtom(addLibraryItemAtom);
  const removeLibraryItem = useSetAtom(removeLibraryItemAtom);
  const aiArchive = useAtomValue(aiArchiveAtom);
  const addAIEntry = useSetAtom(addAIArchiveEntryAtom);

  const { item, metadata, isLoading, error } = useItemDetailContext();
  const viewer = useImageViewer();

  const [imageUrl, setImageUrl] = useState<string>(
    `https://archive.org/services/get-item-image.php?identifier=${item.identifier}`,
  );

  const [analysisResult, setAnalysisResult] = useState<ImageAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  const [hasCheckedCache, setHasCheckedCache] = useState(false);

  const isFavorite = libraryItemIdentifiers.has(item.identifier);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Typing a question must not zoom or rotate the image.
      if ((e.target as Element | null)?.closest?.('input, textarea')) return;
      const actions: Record<string, () => void> = {
        '+': viewer.zoomIn,
        '=': viewer.zoomIn,
        '-': viewer.zoomOut,
        r: viewer.rotateCW,
        R: viewer.rotateCCW,
        '0': viewer.reset,
      };
      actions[e.key]?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewer]);

  useEffect(() => {
    if (metadata?.files) {
      const bestUrl = findBestImageUrl(metadata.files, item.identifier);
      if (bestUrl) setImageUrl(bestUrl);
    }
  }, [metadata, item.identifier]);

  useEffect(() => {
    if (!metadata || !enableAiFeatures || hasCheckedCache) return;

    const archivedAnalysis = findArchivedItemAnalysis<ImageAnalysisResult>(
      item.identifier,
      AIGenerationType.ImageAnalysis,
      aiArchive,
    );
    if (archivedAnalysis) {
      setAnalysisResult(archivedAnalysis);
      setIsAiPanelOpen(true);
    }
    setHasCheckedCache(true);
  }, [metadata, item.identifier, aiArchive, enableAiFeatures, hasCheckedCache]);

  const handleFavoriteClick = () => {
    if (isFavorite) {
      removeLibraryItem(item.identifier);
      addToast(t('favorites:removed'), 'info');
    } else {
      addLibraryItem(item);
      addToast(t('favorites:added'), 'success');
    }
  };

  const handleAnalyze = async () => {
    if (isAnalyzing || analysisResult) return;

    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const { base64, mimeType } = await urlToBase64(imageUrl, item.identifier);
      const result = await analyzeImage(base64, mimeType, language);
      setAnalysisResult(result);
      archiveAIGeneration(
        {
          type: AIGenerationType.ImageAnalysis,
          content: result,
          language,
          source: item,
        },
        addAIEntry,
        autoArchive,
      );
    } catch (err) {
      const message =
        err instanceof ImageCorsFetchError
          ? t(err.i18nKey)
          : err instanceof Error
            ? err.message
            : t('common:imageViewer.analysisCorsUnavailable');
      addToast(message, 'error');
      setIsAiPanelOpen(false); // Close panel on error
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAskFollowUp = async (question: string): Promise<string | null> => {
    try {
      const { base64, mimeType } = await urlToBase64(imageUrl, item.identifier);
      const answer = await askAboutImage(base64, mimeType, question, language);

      archiveAIGeneration(
        {
          type: AIGenerationType.Answer,
          content: answer,
          language,
          prompt: question,
          source: item,
        },
        addAIEntry,
        autoArchive,
      );

      return answer;
    } catch (err) {
      logger.error('Follow-up question failed:', err);
      if (err instanceof ImageCorsFetchError) {
        addToast(t(err.i18nKey), 'error');
      }
      return null;
    }
  };

  return (
    <Modal
      title={item.title}
      onClose={onClose}
      size="xl"
      bodyClassName="md:flex md:overflow-hidden"
      leading={
        <button
          type="button"
          onClick={handleFavoriteClick}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:text-yellow-500 dark:text-gray-300"
          aria-label={isFavorite ? t('itemCard:removeFavorite') : t('itemCard:addFavorite')}
        >
          <StarIcon filled={isFavorite} className="h-6 w-6" />
        </button>
      }
    >
      <ImageStage
        imageUrl={imageUrl}
        alt={item.title}
        viewer={viewer}
        className="h-[45dvh] min-h-[200px] md:h-auto md:min-w-0 md:flex-1"
      />
      <div className="space-y-4 p-4 md:w-80 md:shrink-0 md:overflow-y-auto lg:w-96">
        {isLoading && (
          <div className="flex justify-center py-10">
            <Spinner size="lg" />
          </div>
        )}
        {error && <div className="p-4 text-center text-red-600 dark:text-red-400">{error}</div>}
        {metadata && (
          <>
            <ItemDetailSidebar
              showCover={false}
              onEmulate={() => {
                /* no emulator path for images */
              }}
              onCreatorSelect={onCreatorSelect}
              onUploaderSelect={onUploaderSelect}
            />
            {enableAiFeatures && (
              <div className="rounded-lg border border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  aria-expanded={isAiPanelOpen}
                  onClick={() => {
                    if (!isAiPanelOpen) void handleAnalyze();
                    setIsAiPanelOpen((open) => !open);
                  }}
                  className="flex w-full items-center justify-between p-3 text-left"
                >
                  <span className="flex items-center gap-2 font-semibold text-accent-700 dark:text-accent-400">
                    <SparklesIcon className="h-5 w-5" /> {t('common:aiAnalysis')}
                  </span>
                  {isAiPanelOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
                </button>
                {isAiPanelOpen && (
                  <div className="border-t border-gray-200 p-3 dark:border-gray-700">
                    <AnalysisPanel
                      initialAnalysis={analysisResult}
                      isInitiallyAnalyzing={isAnalyzing}
                      onAskFollowUp={handleAskFollowUp}
                      onCloseModal={onClose}
                    />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};

export const ImageDetailModal: React.FC<ImageDetailModalProps> = (props) => (
  <ItemDetailProvider item={props.item}>
    <ImageDetailModalContent {...props} />
  </ItemDetailProvider>
);

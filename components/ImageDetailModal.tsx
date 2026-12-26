import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useEffect, useState } from 'react';
import { ItemDetailProvider, useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useToast } from '@/contexts/ToastContext';
import { useAiOperation } from '@/hooks/useAiOperation';
// FIX: Corrected import from useItemMetadata to useItemDetail, which is the correct hook.
import { useImageViewer } from '@/hooks/useImageViewer';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import { bindRequest } from '@/services/ai/session';
import { archiveAIGeneration, findArchivedItemAnalysis } from '@/services/aiPersistenceService';
import { analyzeImage, askAboutImage } from '@/services/aiService';
import { aiSelectionAtom } from '@/store/aiAccess';
import { addAIArchiveEntryAtom, aiArchiveAtom } from '@/store/aiArchive';
import { autoArchiveAIAtom, enableAiFeaturesAtom } from '@/store/settings';
import {
  AIGenerationType,
  type ArchiveItemSummary,
  type ImageAnalysisResult,
  MediaType,
} from '@/types';
import type { AiOrigin } from '@/types/ai';
import { formatAiError } from '@/utils/aiErrorMessage';
import { findBestImageUrl, ImageCorsFetchError, urlToBase64 } from '@/utils/imageUtils';
import { AILoadingIndicator } from './AILoadingIndicator';
import { ItemFacts } from './detail/ItemFacts';
import { ChevronDownIcon, ChevronUpIcon, SparklesIcon } from './Icons';
import { ImageStage } from './ImageStage';
import { Spinner } from './Spinner';
import { creditLine } from './shelf/finds';
import { SaveButton } from './shelf/SaveButton';
import { FIELD } from './ui/formStyles';
import { LoadFailed } from './ui/LoadFailed';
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
      className="min-h-11 rounded bg-raised px-3 text-sm font-semibold text-ink hover:bg-board hover:text-page focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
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
  onAskFollowUp: (question: string, signal: AbortSignal) => Promise<string | null>;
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
  const { pending: isAnswering, run } = useAiOperation();
  const busy = isInitiallyAnalyzing || isAnswering;
  const canAsk = !busy && !!question.trim();
  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAsk) return;
    void run(
      (signal) => onAskFollowUp(question, signal),
      (answer) => {
        if (!answer) return;
        setConversation((prev) => [...prev, { q: question, a: answer }]);
        setQuestion('');
      },
    );
  };

  return (
    <div className="space-y-4">
      {isInitiallyAnalyzing ? (
        <AILoadingIndicator type="summary" />
      ) : (
        initialAnalysis && (
          <div className="space-y-3 text-sm animate-fade-in">
            <p className="text-ink">"{initialAnalysis.description}"</p>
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
            <p className="font-semibold text-soft">{turn.q}</p>
            <p>{turn.a}</p>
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
          disabled={busy}
        />
        <button
          type="submit"
          disabled={!canAsk}
          aria-label={t('aiTools:ask')}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-2 border-edge text-ink disabled:opacity-50"
        >
          {isAnswering ? <Spinner size="sm" /> : <SparklesIcon className="w-4 h-4" />}
        </button>
      </form>
    </div>
  );
};

// Bind the selected destination before the image download, which may take seconds.
async function imageRequest<T>(
  item: ArchiveItemSummary,
  url: string,
  send: (image: { base64: string; mimeType: string }, signal: AbortSignal) => Promise<T>,
  caller?: AbortSignal,
) {
  const request = bindRequest(caller);
  try {
    const image = await urlToBase64(url, item.identifier);
    request.signal.throwIfAborted();
    const answer = await send(image, request.signal);
    request.signal.throwIfAborted();
    return answer;
  } finally {
    request.release();
  }
}

function ImageAnalysis({
  item,
  imageUrl,
  onClose,
}: {
  item: ArchiveItemSummary;
  imageUrl: string;
  onClose: () => void;
}) {
  const { t, language } = useLanguage();
  const { addToast } = useToast();
  const archive = useAtomValue(aiArchiveAtom);
  const addAIEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const { run, cancel, pending: isAnalyzing } = useAiOperation();
  const cached = findArchivedItemAnalysis<ImageAnalysisResult>(archive, {
    identifier: item.identifier,
    language,
    type: AIGenerationType.ImageAnalysis,
  });
  const [fresh, setFresh] = useState<ImageAnalysisResult | null>(null);
  const analysisResult = fresh ?? cached;
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(!!cached);
  function report(err: unknown) {
    addToast(err instanceof ImageCorsFetchError ? t(err.i18nKey) : formatAiError(err, t), 'error');
  }
  function handleAnalyze() {
    if (analysisResult) return;
    let origin: AiOrigin | undefined;
    void run(
      (signal) =>
        imageRequest(
          item,
          imageUrl,
          (image, active) =>
            analyzeImage(image.base64, image.mimeType, language, {
              onReply: (info) => {
                origin = info;
              },
              signal: active,
            }),
          signal,
        ),
      (result) => {
        setFresh(result);
        archiveAIGeneration(
          { origin, type: AIGenerationType.ImageAnalysis, content: result, language, source: item },
          addAIEntry,
          autoArchive,
        );
      },
      (err) => {
        report(err);
        setIsAiPanelOpen(false);
      },
    );
  }
  const handleAskFollowUp = async (question: string, caller: AbortSignal) => {
    try {
      let origin: AiOrigin | undefined;
      const answer = await imageRequest(
        item,
        imageUrl,
        ({ base64, mimeType }, signal) =>
          askAboutImage({ data: base64, mimeType }, question, language, {
            onReply: (info) => {
              origin = info;
            },
            signal,
          }),
        caller,
      );
      archiveAIGeneration(
        {
          origin,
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
      if (!caller.aborted) report(err);
      return null;
    }
  };
  return (
    <div className="rounded border border-line">
      <button
        type="button"
        aria-expanded={isAiPanelOpen}
        onClick={() => {
          if (isAiPanelOpen) cancel();
          else handleAnalyze();
          setIsAiPanelOpen((open) => !open);
        }}
        className="flex min-h-12 w-full items-center justify-between px-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board text-left"
      >
        <span className="flex items-center gap-2 font-semibold">
          <SparklesIcon className="h-5 w-5" /> {t('common:aiAnalysis')}
        </span>
        {isAiPanelOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
      </button>
      {isAiPanelOpen && (
        <div className="border-t border-line p-3">
          <AnalysisPanel
            initialAnalysis={analysisResult}
            isInitiallyAnalyzing={isAnalyzing}
            onAskFollowUp={handleAskFollowUp}
            onCloseModal={onClose}
          />
        </div>
      )}
    </div>
  );
}

// --- Main Modal Component ---

interface ImageDetailModalProps {
  item: ArchiveItemSummary;
  onClose: () => void;
  onCreatorSelect: (creator: string) => void;
  onUploaderSelect: (uploader: string) => void;
}

function useImageShortcuts(viewer: ReturnType<typeof useImageViewer>) {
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
}
const ImageDetailModalContent: React.FC<Omit<ImageDetailModalProps, 'item'>> = ({
  onClose,
  onCreatorSelect,
  onUploaderSelect,
}) => {
  const { language } = useLanguage();
  const route = useAtomValue(aiSelectionAtom);
  const enableAiFeatures = useAtomValue(enableAiFeaturesAtom);
  const { item, metadata, isLoading, isFetching, error, fetchMetadata } = useItemDetailContext();
  const viewer = useImageViewer();

  useImageShortcuts(viewer);
  const imageUrl =
    (metadata?.files && findBestImageUrl(metadata.files, item.identifier)) ||
    'https://archive.org/services/get-item-image.php?identifier=' +
      encodeURIComponent(item.identifier);
  return (
    <Modal
      title={item.title}
      onClose={onClose}
      size="xl"
      bodyClassName="md:flex md:overflow-hidden"
      subtitle={creditLine(item, metadata)}
      actions={<SaveButton item={item} className="shrink-0 !items-center" />}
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
        {error && (
          <LoadFailed
            message={error}
            isRetrying={isFetching}
            onRetry={() => void fetchMetadata()}
          />
        )}
        {metadata && (
          <>
            <ItemFacts onCreatorSelect={onCreatorSelect} onUploaderSelect={onUploaderSelect} />
            {enableAiFeatures && (
              <ImageAnalysis
                key={JSON.stringify([item.identifier, language, route])}
                item={item}
                imageUrl={imageUrl}
                onClose={onClose}
              />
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

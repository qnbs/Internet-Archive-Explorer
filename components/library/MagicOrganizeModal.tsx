import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useState } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { useToast } from '@/contexts/ToastContext';
import { useAiOperation } from '@/hooks/useAiOperation';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration } from '@/services/aiPersistenceService';
import { organizeLibraryItems } from '@/services/aiService';
import { aiReadyAtom } from '@/store/aiAccess';
import { addAIArchiveEntryAtom } from '@/store/aiArchive';
import {
  addItemsToCollectionAtom,
  addTagsToItemsAtom,
  createCollectionAtom,
  libraryItemsAtom,
  userCollectionsAtom,
} from '@/store/favorites';
import { autoArchiveAIAtom } from '@/store/settings';
import type { MagicOrganizeResult } from '@/types';
import { AIGenerationType as AIGenEnum } from '@/types';
import type { AiOrigin } from '@/types/ai';
import { formatAiError } from '@/utils/aiErrorMessage';
import { AILoadingIndicator } from '../AILoadingIndicator';
import { PRIMARY_ACTION } from '../ui/formStyles';
import { Modal } from '../ui/Modal';

interface SuggestionGroupProps {
  title: string;
  suggestions: string[];
  selected: Set<string>;
  onToggle: (suggestion: string) => void;
}

const SuggestionGroup: React.FC<SuggestionGroupProps> = ({
  title,
  suggestions,
  selected,
  onToggle,
}) => (
  <div>
    <h3 className="mb-2 font-semibold text-ink">{title}</h3>
    <div className="flex flex-wrap gap-2">
      {suggestions.map((suggestion) => (
        <button
          type="button"
          key={suggestion}
          onClick={() => onToggle(suggestion)}
          aria-pressed={selected.has(suggestion)}
          className="min-h-11 rounded-md border-2 border-edge text-ink px-3 py-1 text-sm hover:border-board aria-pressed:bg-label aria-pressed:text-label-ink focus-visible:outline focus-visible:outline-board"
        >
          {suggestion}
        </button>
      ))}
    </div>
  </div>
);

interface MagicOrganizeModalProps {
  itemIds: string[];
  onClose: () => void;
}

export const MagicOrganizeModal: React.FC<MagicOrganizeModalProps> = ({ itemIds, onClose }) => {
  const { t, language } = useLanguage();
  const allLibraryItems = useAtomValue(libraryItemsAtom);
  const existingCollections = useAtomValue(userCollectionsAtom);
  const addTagsToItems = useSetAtom(addTagsToItemsAtom);
  const addItemsToCollection = useSetAtom(addItemsToCollectionAtom);
  const createCollection = useSetAtom(createCollectionAtom);
  const { addToast } = useToast();
  const addAIEntry = useSetAtom(addAIArchiveEntryAtom);
  const autoArchive = useAtomValue(autoArchiveAIAtom);
  const ready = useAtomValue(aiReadyAtom);

  const [suggestions, setSuggestions] = useState<MagicOrganizeResult | null>(null);
  const { pending: isLoading, run } = useAiOperation();
  const [error, setError] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [selectedCollections, setSelectedCollections] = useState<Set<string>>(new Set());

  const ask = () => {
    if (isLoading || !ready) return;

    setError(null);
    const itemsToOrganize = itemIds.map((id) => allLibraryItems[id]).filter(Boolean);

    if (itemsToOrganize.length === 0) {
      setError(t('settings:provider.empty'));

      return;
    }

    let origin: AiOrigin | undefined;
    void run(
      (signal) =>
        organizeLibraryItems(
          itemsToOrganize.map((item) => ({
            title: item.title,
            description: item.creator?.toString(),
          })),
          language,
          (info) => {
            origin = info;
          },
          signal,
        ),
      (res) => {
        setSuggestions(res);
        setSelectedTags(new Set(res.tags));
        setSelectedCollections(new Set(res.collections));

        // Archive the generation
        archiveAIGeneration(
          {
            origin,
            type: AIGenEnum.MagicOrganize,
            content: res,
            language,
            sources: itemsToOrganize,
            prompt: `Organize the following items:\n${itemsToOrganize.map((i) => `- ${i.title}`).join('\n')}`,
          },
          addAIEntry,
          autoArchive,
        );
      },
      (err) => setError(formatAiError(err, t)),
    );
  };

  const toggleSelection = (set: Set<string>, item: string) => {
    const newSet = new Set(set);
    if (newSet.has(item)) {
      newSet.delete(item);
    } else {
      newSet.add(item);
    }
    return newSet;
  };

  const handleApply = () => {
    // Apply Tags
    if (selectedTags.size > 0) {
      addTagsToItems({ itemIds, tags: Array.from(selectedTags) });
      addToast(t('favorites:magicOrganize.tagsApplied'), 'success');
    }

    // Apply Collections
    if (selectedCollections.size > 0) {
      Array.from(selectedCollections).forEach((collectionName: string) => {
        let collection = existingCollections.find(
          (c) => c.name.toLowerCase() === collectionName.toLowerCase(),
        );
        if (!collection) {
          collection = createCollection(collectionName);
        }
        addItemsToCollection({ collectionId: collection.id, itemIds });
        addToast(
          t('favorites:magicOrganize.collectionCreated', { name: collection.name }),
          'success',
        );
      });
    }

    onClose();
  };

  return (
    <Modal
      title={t('favorites:bulkActions.magicOrganize')}
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={handleApply}
          disabled={!suggestions}
          className={PRIMARY_ACTION}
        >
          {t('common:confirm')}
        </button>
      }
    >
      <div className="space-y-4">
        {!ready && <GeminiKeyPrompt onNavigate={onClose} />}
        {ready && !suggestions && (
          <div className="space-y-3">
            <p>{t('settings:provider.share')}</p>
            <button
              type="button"
              className={PRIMARY_ACTION + ' aria-disabled:opacity-60'}
              aria-disabled={isLoading}
              onClick={ask}
            >
              {t('settings:provider.suggest')}
            </button>
          </div>
        )}
        {ready && isLoading && <AILoadingIndicator type="collections" />}
        {error && (
          <p role="alert" className="text-ink">
            {error}
          </p>
        )}
        {suggestions && (
          <>
            <SuggestionGroup
              title={t('favorites:magicOrganize.suggestedTags')}
              suggestions={suggestions.tags}
              selected={selectedTags}
              onToggle={(tag) => setSelectedTags((s) => toggleSelection(s, tag))}
            />
            <SuggestionGroup
              title={t('favorites:magicOrganize.suggestedCollections')}
              suggestions={suggestions.collections}
              selected={selectedCollections}
              onToggle={(name) => setSelectedCollections((s) => toggleSelection(s, name))}
            />
          </>
        )}
      </div>
    </Modal>
  );
};

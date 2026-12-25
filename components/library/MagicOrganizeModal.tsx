import { useAtomValue, useSetAtom } from 'jotai';
import type React from 'react';
import { useEffect, useState } from 'react';
import { GeminiKeyPrompt } from '@/components/GeminiKeyPrompt';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { archiveAIGeneration } from '@/services/aiPersistenceService';
import { organizeLibraryItems } from '@/services/geminiService';
import { addAIArchiveEntryAtom } from '@/store/aiArchive';
import {
  addItemsToCollectionAtom,
  addTagsToItemsAtom,
  createCollectionAtom,
  libraryItemsAtom,
  userCollectionsAtom,
} from '@/store/favorites';
import { hasGeminiApiKeyAtom } from '@/store/geminiApiKey';
import { autoArchiveAIAtom } from '@/store/settings';
import type { MagicOrganizeResult } from '@/types';
import { AIGenerationType as AIGenEnum } from '@/types';
import { formatGeminiError } from '@/utils/geminiErrorMessage';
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
    <h3 className="mb-2 font-semibold text-gray-700 dark:text-gray-300">{title}</h3>
    <div className="flex flex-wrap gap-2">
      {suggestions.map((suggestion) => (
        <button
          type="button"
          key={suggestion}
          onClick={() => onToggle(suggestion)}
          aria-pressed={selected.has(suggestion)}
          className={`min-h-9 rounded-full border-2 px-3 py-1 text-sm transition-colors ${selected.has(suggestion) ? 'border-accent-600 bg-accent-500/20 text-accent-800 dark:border-accent-500 dark:text-accent-100' : 'border-gray-300 text-gray-700 hover:border-gray-500 dark:border-gray-600 dark:text-gray-300'}`}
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
  const hasGeminiKey = useAtomValue(hasGeminiApiKeyAtom);

  const [suggestions, setSuggestions] = useState<MagicOrganizeResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [selectedCollections, setSelectedCollections] = useState<Set<string>>(new Set());

  useEffect(() => {
    const itemsToOrganize = itemIds.map((id) => allLibraryItems[id]).filter(Boolean);

    if (itemsToOrganize.length === 0) {
      setError('No items selected for organization.');
      setIsLoading(false);
      return;
    }

    if (!hasGeminiKey) {
      setIsLoading(false);
      return;
    }

    organizeLibraryItems(
      itemsToOrganize.map((item) => ({ title: item.title, description: item.creator?.toString() })),
      language,
    )
      .then((res) => {
        setSuggestions(res);
        setSelectedTags(new Set(res.tags));
        setSelectedCollections(new Set(res.collections));

        // Archive the generation
        archiveAIGeneration(
          {
            type: AIGenEnum.MagicOrganize,
            content: res,
            language,
            sources: itemsToOrganize,
            prompt: `Organize the following items:\n${itemsToOrganize.map((i) => `- ${i.title}`).join('\n')}`,
          },
          addAIEntry,
          autoArchive,
        );
      })
      .catch((err) => setError(formatGeminiError(err, t)))
      .finally(() => setIsLoading(false));
  }, [itemIds, allLibraryItems, language, t, addAIEntry, autoArchive, hasGeminiKey]);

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
        {!hasGeminiKey && <GeminiKeyPrompt onNavigate={onClose} />}
        {hasGeminiKey && isLoading && <AILoadingIndicator type="summary" />}
        {error && <p className="text-center text-red-600 dark:text-red-400">{error}</p>}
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

import { useSetAtom } from 'jotai';
import type React from 'react';
import { TrashIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';
import { deleteAIArchiveEntryAtom } from '@/store/aiArchive';
import { modalAtom } from '@/store/app';
import type {
  AIArchiveEntry,
  ExtractedEntities,
  ImageAnalysisResult,
  MagicOrganizeResult,
} from '@/types';
import { AIGenerationType } from '@/types';
import { Modal } from '../ui/Modal';
import { SourceItemCard } from './SourceItemCard';

const ContentRenderer: React.FC<{ entry: AIArchiveEntry }> = ({ entry }) => {
  const { t } = useLanguage();
  const content = entry.content;

  if (typeof content === 'string') {
    return <p className="whitespace-pre-wrap">{content}</p>;
  }

  if (entry.type === AIGenerationType.Entities) {
    const entities = content as ExtractedEntities;
    return (
      <div className="space-y-3 text-sm">
        {entities.people.length > 0 && (
          <div>
            <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
              {t('common:people')}
            </h4>
            <p>{entities.people.join(', ')}</p>
          </div>
        )}
        {entities.places.length > 0 && (
          <div>
            <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
              {t('common:places')}
            </h4>
            <p>{entities.places.join(', ')}</p>
          </div>
        )}
        {entities.organizations.length > 0 && (
          <div>
            <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
              {t('common:organizations')}
            </h4>
            <p>{entities.organizations.join(', ')}</p>
          </div>
        )}
        {entities.dates.length > 0 && (
          <div>
            <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
              {t('common:dates')}
            </h4>
            <p>{entities.dates.join(', ')}</p>
          </div>
        )}
      </div>
    );
  }

  if (entry.type === AIGenerationType.ImageAnalysis) {
    const analysis = content as ImageAnalysisResult;
    return (
      <div className="space-y-3 text-sm">
        <p className="italic">"{analysis.description}"</p>
        <div className="flex flex-wrap gap-2">
          {analysis.tags.map((t) => (
            <span
              key={t}
              className="bg-gray-100 dark:bg-gray-700 text-accent-700 dark:text-accent-300 px-2 py-1 rounded-full text-xs"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (entry.type === AIGenerationType.MagicOrganize) {
    const suggestions = content as MagicOrganizeResult;
    return (
      <div className="space-y-3 text-sm">
        <div>
          <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
            {t('favorites:magicOrganize.suggestedTags')}
          </h4>
          <p>{suggestions.tags.join(', ')}</p>
        </div>
        <div>
          <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-1">
            {t('favorites:magicOrganize.suggestedCollections')}
          </h4>
          <p>{suggestions.collections.join(', ')}</p>
        </div>
      </div>
    );
  }

  return <p className="text-gray-600 dark:text-gray-500">Cannot display this content type.</p>;
};

interface AIArchiveDetailModalProps {
  entry: AIArchiveEntry;
  onClose: () => void;
}

export const AIArchiveDetailModal: React.FC<AIArchiveDetailModalProps> = ({ entry, onClose }) => {
  const { t, language } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const deleteEntry = useSetAtom(deleteAIArchiveEntryAtom);

  const handleDelete = () => {
    setModal({
      type: 'confirmation',
      options: {
        title: t('aiArchive:details.deleteTitle'),
        message: t('aiArchive:details.deleteMessage'),
        onConfirm: () => {
          deleteEntry(entry.id);
          onClose();
        },
      },
    });
  };

  const date = new Date(entry.timestamp).toLocaleString(language, {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  return (
    <Modal
      title={t(`aiArchive:types.${entry.type}`)}
      subtitle={date}
      onClose={onClose}
      actions={
        <button
          type="button"
          onClick={handleDelete}
          aria-label={t('common:delete')}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-gray-600 hover:text-red-600 dark:text-gray-300 dark:hover:text-red-400"
        >
          <TrashIcon className="h-5 w-5" />
        </button>
      }
    >
      <div className="space-y-4">
        {entry.source && <SourceItemCard source={entry.source} />}
        <div className="prose prose-sm max-w-none dark:prose-invert">
          <ContentRenderer entry={entry} />
        </div>
      </div>
    </Modal>
  );
};

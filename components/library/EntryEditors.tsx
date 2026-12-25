import type React from 'react';
import { useState } from 'react';
import { BookIcon, CloseIcon, TagIcon } from '@/components/Icons';
import { useAutosavedText } from '@/hooks/useAutosavedText';
import { useLanguage } from '@/hooks/useLanguage';
import { RichTextEditor } from '../RichTextEditor';
import { FIELD } from '../ui/formStyles';

const HEADING = 'flex items-center gap-2 font-semibold text-gray-700 dark:text-gray-300';

interface TagsEditorProps {
  tags: string[];
  onChange: (tags: string[]) => void;
}

/** Tags of a library item or AI archive entry. */
export const TagsEditor: React.FC<TagsEditorProps> = ({ tags, onChange }) => {
  const { t } = useLanguage();
  const [draft, setDraft] = useState('');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const tag = draft.trim();
    if (e.key !== 'Enter' || !tag) return;
    e.preventDefault();
    onChange([...new Set([...tags, tag])]);
    setDraft('');
  };

  return (
    <section>
      <h3 className={`${HEADING} mb-2`}>
        <TagIcon className="h-5 w-5" /> {t('favorites:details.tags')}
      </h3>
      <div className="mb-2 flex flex-wrap gap-2">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex max-w-full items-center gap-1 rounded-full bg-accent-700 py-1 pl-3 pr-1 text-sm font-medium text-white"
          >
            <span className="truncate">{tag}</span>
            <button
              type="button"
              onClick={() => onChange(tags.filter((other) => other !== tag))}
              aria-label={t('favorites:details.removeTag', { tag })}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </span>
        ))}
      </div>
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t('favorites:details.addTagPlaceholder')}
        aria-label={t('favorites:details.addTagPlaceholder')}
        className={FIELD}
      />
    </section>
  );
};

interface NotesEditorProps {
  savedNotes: string;
  onSave: (notes: string) => void;
  /** Plain entries keep line breaks only; rich ones offer formatting. */
  isRich?: boolean;
}

/** Notes that save themselves. Use a `key` per entry, see `useAutosavedText`. */
export const NotesEditor: React.FC<NotesEditorProps> = ({ savedNotes, onSave, isRich = false }) => {
  const { t } = useLanguage();
  const { text, change, status } = useAutosavedText(savedNotes, onSave);
  const placeholder = t('favorites:details.notesPlaceholder');

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className={HEADING}>
          <BookIcon className="h-5 w-5" /> {t('favorites:details.notes')}
        </h3>
        <span role="status" className="text-sm text-gray-600 dark:text-gray-400">
          {status === 'saving' && t('favorites:details.notesSaving')}
          {status === 'saved' && t('favorites:details.notesSaved')}
        </span>
      </div>
      {isRich ? (
        <RichTextEditor value={text} onChange={change} placeholder={placeholder} className="h-48" />
      ) : (
        <textarea
          value={text}
          onChange={(e) => change(e.target.value)}
          placeholder={placeholder}
          aria-label={t('favorites:details.notes')}
          className={`${FIELD} h-32 resize-none`}
        />
      )}
    </section>
  );
};

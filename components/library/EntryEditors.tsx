import { X } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useAutosavedText } from '@/hooks/useAutosavedText';
import { useLanguage } from '@/hooks/useLanguage';
import { MAX_TAG_LENGTH } from '@/types';
import { RichTextEditor } from '../RichTextEditor';
import { FIELD } from '../ui/formStyles';

const HEADING = 'font-semibold text-ink';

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
      <h3 className={`${HEADING} mb-2`}>{t('favorites:details.tags')}</h3>
      <div className="mb-2 flex flex-wrap gap-2">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex max-w-full items-center rounded-md bg-label pl-3 font-semibold text-label-ink"
          >
            <span className="truncate">{tag}</span>
            <button
              type="button"
              onClick={() => onChange(tags.filter((other) => other !== tag))}
              aria-label={t('favorites:details.removeTag', { tag })}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-black/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-label-ink"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </span>
        ))}
      </div>
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={MAX_TAG_LENGTH}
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
        <h3 className={HEADING}>{t('favorites:details.notes')}</h3>
        <span role="status" className="text-sm text-soft">
          {status === 'saving' && t('favorites:details.notesSaving')}
          {status === 'saved' && t('favorites:details.notesSaved')}
        </span>
      </div>
      {isRich ? (
        <RichTextEditor
          value={text}
          onChange={change}
          placeholder={placeholder}
          label={t('favorites:details.notes')}
          className="h-48"
        />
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

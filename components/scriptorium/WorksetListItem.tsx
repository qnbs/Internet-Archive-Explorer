import { ChevronRight, Pencil, Trash2 } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { FIELD } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { Workset } from '@/types';

interface WorksetListItemProps {
  workset: Workset;
  onSelect: (workset: Workset) => void;
  onDelete: (id: string) => void;
  onRename: (args: { id: string; newName: string }) => void;
}

export const WorksetListItem: React.FC<WorksetListItemProps> = ({
  workset,
  onSelect,
  onDelete,
  onRename,
}) => {
  const { t } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(workset.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(workset.name);
  }, [workset.name]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const commitRename = () => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== workset.name) {
      onRename({ id: workset.id, newName: trimmed });
    } else {
      setName(workset.name);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') commitRename();
    if (e.key === 'Escape') {
      setName(workset.name);
      setIsEditing(false);
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-[10px] border-2 border-edge bg-raised p-2 text-ink transition-colors hover:border-board">
      {isEditing ? (
        <div className="min-w-0 flex-1 px-2 py-1">
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitRename}
            onKeyDown={handleKeyDown}
            aria-label={t('scriptorium:renameWorkset')}
            className={FIELD}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onSelect(workset)}
          aria-label={t('scriptorium:openWorkset', { name: workset.name })}
          className="group flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
        >
          <div className="min-w-0">
            <p className="font-bold text-ink [overflow-wrap:anywhere] group-hover:text-link">
              {workset.name}
            </p>
            <p className="text-sm text-soft">
              {t('scriptorium:documentCount', { count: workset.documents.length })}
            </p>
          </div>
          <ChevronRight
            className="h-5 w-5 shrink-0 text-soft transition-colors group-hover:text-link"
            aria-hidden="true"
          />
        </button>
      )}

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          aria-label={`${t('scriptorium:renameWorkset')}: ${workset.name}`}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-soft hover:bg-page hover:text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(workset.id)}
          aria-label={`${t('common:delete')}: ${workset.name}`}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-soft hover:bg-page hover:text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

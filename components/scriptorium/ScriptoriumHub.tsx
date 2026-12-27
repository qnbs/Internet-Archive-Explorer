import { Plus } from 'lucide-react';
import type React from 'react';
import { useId, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { EmptyState } from '@/components/ui/EmptyState';
import { FIELD, PRIMARY_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import type { Workset } from '@/types';
import { WorksetListItem } from './WorksetListItem';

interface ScriptoriumHubProps {
  worksets: Workset[];
  onSelectWorkset: (workset: Workset) => void;
  onCreateWorkset: (name: string) => Workset;
  onDeleteWorkset: (id: string) => void;
  onRenameWorkset: (args: { id: string; newName: string }) => void;
}

export const ScriptoriumHub: React.FC<ScriptoriumHubProps> = ({
  worksets,
  onSelectWorkset,
  onCreateWorkset,
  onDeleteWorkset,
  onRenameWorkset,
}) => {
  const { t } = useLanguage();
  const [newWorksetName, setNewWorksetName] = useState('');
  const inputId = useId();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newWorksetName.trim();
    if (!trimmed) return;
    onCreateWorkset(trimmed);
    setNewWorksetName('');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pt-2">
      <header className="space-y-2 border-b-2 border-board pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-label text-label-ink shadow-[inset_0_-3px_0_rgb(var(--stripe))]">
            <Icon name="scriptorium" className="h-6 w-6" />
          </span>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            {t('scriptorium:title')}
          </h1>
        </div>
        <p className="max-w-[66ch] text-soft">{t('scriptorium:description')}</p>
      </header>

      <section className="rounded-[10px] border-2 border-edge bg-raised p-4">
        <form onSubmit={handleCreate} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor={inputId} className="sr-only">
              {t('scriptorium:worksetNameLabel')}
            </label>
            <input
              id={inputId}
              type="text"
              value={newWorksetName}
              onChange={(e) => setNewWorksetName(e.target.value)}
              placeholder={t('scriptorium:newWorksetPlaceholder')}
              className={FIELD}
            />
          </div>
          <button
            type="submit"
            disabled={!newWorksetName.trim()}
            className={`shrink-0 ${PRIMARY_ACTION} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            <span>{t('scriptorium:create')}</span>
          </button>
        </form>
      </section>

      {worksets.length > 0 ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {worksets.map((ws) => (
            <li key={ws.id} className="min-w-0">
              <WorksetListItem
                workset={ws}
                onSelect={onSelectWorkset}
                onDelete={onDeleteWorkset}
                onRename={onRenameWorkset}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          isCompact
          title={t('scriptorium:emptyWorksetsTitle')}
          text={t('scriptorium:noWorksets')}
        />
      )}
    </div>
  );
};

import type React from 'react';
import { useEffect, useRef } from 'react';

export interface Tab<Id extends string> {
  id: Id;
  label: string;
}

interface TabsProps<Id extends string> {
  /** Connects the tabs with their `TabPanel`. */
  idBase: string;
  label: string;
  tabs: readonly Tab<Id>[];
  active: Id;
  onChange: (id: Id) => void;
}

const STEPS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

/** Tabs on a shelf edge; the active one is a label strip. Arrow keys move between them. */
export function Tabs<Id extends string>({ idBase, label, tabs, active, onChange }: TabsProps<Id>) {
  const listRef = useRef<HTMLDivElement>(null);

  // On a phone the active tab can lie outside the visible part of the row.
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector<HTMLElement>(`[id="${idBase}-tab-${active}"]`);
    if (list && tab) list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
  }, [idBase, active]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const current = tabs.findIndex(({ id }) => id === active);
    const next = (current + step + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className="relative flex overflow-x-auto border-b-[3px] border-board [scrollbar-width:none]"
    >
      {tabs.map(({ id, label: name }) => (
        <button
          key={id}
          type="button"
          role="tab"
          id={`${idBase}-tab-${id}`}
          aria-controls={`${idBase}-panel-${id}`}
          aria-selected={id === active}
          tabIndex={id === active ? 0 : -1}
          onClick={() => onChange(id)}
          className={`min-h-11 shrink-0 whitespace-nowrap rounded-t-[3px] px-4 font-semibold focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board ${
            id === active
              ? 'bg-label text-label-ink shadow-[inset_0_-4px_0_rgb(var(--stripe))]'
              : 'text-ink hover:bg-raised'
          }`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export const TabPanel: React.FC<{ idBase: string; id: string; children: React.ReactNode }> = ({
  idBase,
  id,
  children,
}) => (
  <div role="tabpanel" id={`${idBase}-panel-${id}`} aria-labelledby={`${idBase}-tab-${id}`}>
    {children}
  </div>
);

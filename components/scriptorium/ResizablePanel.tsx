import React, { useState } from 'react';
import { BookIcon, PencilAltIcon } from '@/components/Icons';
import { useLanguage } from '@/hooks/useLanguage';

interface ResizablePanelProps {
  panelA: React.ReactNode;
  panelB: React.ReactNode;
}

const TAB =
  'min-h-11 flex-1 flex items-center justify-center gap-2 text-sm font-bold text-soft aria-pressed:bg-label aria-pressed:text-label-ink focus-visible:outline focus-visible:-outline-offset-4 focus-visible:outline-board';

function ResizeHandle({ resize }: { resize: (width: number) => void }) {
  function drag(event: React.PointerEvent<HTMLDivElement>) {
    const element = event.currentTarget;
    const container = element.parentElement;
    if (!container || !element.hasPointerCapture(event.pointerId)) return;
    const bounds = container.getBoundingClientRect();
    const width = Math.round(((event.clientX - bounds.left) / bounds.width) * 100);
    resize(Math.max(20, Math.min(80, width)));
  }
  // The native range above the panes provides the same action without dragging.
  return (
    <div
      aria-hidden="true"
      className="hidden xl:block shrink-0 w-2 touch-none cursor-col-resize hover:bg-board"
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={drag}
    />
  );
}

export const ResizablePanel: React.FC<ResizablePanelProps> = ({ panelA, panelB }) => {
  const { t } = useLanguage();
  const [size, setSize] = useState(50);
  const [reading, setReading] = useState(true);
  return (
    <div className="flex-1 flex flex-col min-h-0 min-w-0">
      <div className="flex xl:hidden shrink-0 border-b border-line">
        <button
          type="button"
          className={TAB}
          aria-pressed={reading}
          onClick={() => setReading(true)}
        >
          <BookIcon className="w-4 h-4" />
          {t('scriptorium:reader.tabReader')}
        </button>
        <button
          type="button"
          className={TAB}
          aria-pressed={!reading}
          onClick={() => setReading(false)}
        >
          <PencilAltIcon className="w-4 h-4" />
          {t('scriptorium:reader.tabNotes')}
        </button>
      </div>
      <div className="hidden xl:flex items-center gap-3 px-4 text-sm text-soft border-b border-line">
        <span>{t('scriptorium:reader.tabNotes')}</span>
        <input
          type="range"
          min={20}
          max={80}
          value={size}
          onChange={(e) => setSize(e.currentTarget.valueAsNumber)}
          aria-label={t('scriptorium:reader.width')}
          aria-valuetext={size + '%'}
          className="h-11 flex-1 accent-board focus-visible:outline-board"
        />
        <span>{t('scriptorium:reader.tabReader')}</span>
      </div>
      <div className="flex flex-1 min-h-0 bg-line">
        <div
          className={`min-w-0 w-full xl:block ${reading ? 'block' : 'hidden'}`}
          style={{ flexGrow: size, flexBasis: 0 }}
        >
          {panelA}
        </div>
        <ResizeHandle resize={setSize} />
        <div
          className={`min-w-0 w-full xl:block ${reading ? 'hidden' : 'block'}`}
          style={{ flexGrow: 100 - size, flexBasis: 0 }}
        >
          {panelB}
        </div>
      </div>
    </div>
  );
};

import { ArrowLeft, BookOpenText, NotebookPen, Sparkles } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';

interface ReaderPanesProps {
  title: string;
  /** For screens without room for the list of documents. */
  onBack: () => void;
  text: React.ReactNode;
  notes: React.ReactNode;
  /** Missing while AI features are switched off. */
  aiTools: React.ReactNode;
}

type Pane = 'text' | 'notes' | 'ai';

const SWITCH =
  'inline-flex min-h-11 flex-1 items-center justify-center gap-2 px-3 text-sm font-bold text-soft hover:text-ink aria-pressed:bg-label aria-pressed:text-label-ink aria-pressed:shadow-[inset_0_-3px_0_rgb(var(--stripe))] focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board';

/** On wide screens the text is always there, so what lies next to it can be chosen. */
const startPane = (): Pane =>
  window.matchMedia?.('(min-width: 1280px)').matches ? 'notes' : 'text';

const clampWidth = (width: number) => Math.max(20, Math.min(80, Math.round(width)));

function ResizeHandle({ resize }: { resize: (width: number) => void }) {
  function drag(event: React.PointerEvent<HTMLDivElement>) {
    const element = event.currentTarget;
    const container = element.parentElement;
    if (!container || !element.hasPointerCapture(event.pointerId)) return;
    const bounds = container.getBoundingClientRect();
    resize(clampWidth(((event.clientX - bounds.left) / bounds.width) * 100));
  }
  // The slider above does the same without dragging.
  return (
    <div
      aria-hidden="true"
      className="hidden w-2 shrink-0 cursor-col-resize touch-none bg-line hover:bg-board xl:block"
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={drag}
    />
  );
}

/** The text next to the notes or the AI. On smaller screens one of the three at a time. */
export const ReaderPanes: React.FC<ReaderPanesProps> = ({
  title,
  onBack,
  text,
  notes,
  aiTools,
}) => {
  const { t } = useLanguage();
  const [pane, setPane] = useState<Pane>(startPane);
  const [wasAiOpened, setWasAiOpened] = useState(false);
  const [width, setWidth] = useState(50);
  const beside = pane === 'ai' && aiTools ? 'ai' : 'notes';

  const show = (next: Pane) => {
    setPane(next);
    if (next === 'ai') setWasAiOpened(true);
  };

  const besides = [
    { id: 'notes' as const, label: t('scriptorium:reader.tabNotes'), Icon: NotebookPen },
    ...(aiTools
      ? [{ id: 'ai' as const, label: t('scriptorium:reader.tabAi'), Icon: Sparkles }]
      : []),
  ];

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col text-ink">
      <header className="flex shrink-0 flex-wrap items-center gap-x-2 border-b-[3px] border-board md:flex-nowrap">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('scriptorium:reader.backToDocumentList')}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-link hover:bg-page focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board lg:hidden"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <h2 className="line-clamp-2 min-w-0 flex-1 py-1 pr-3 font-bold leading-tight [overflow-wrap:anywhere] lg:pl-4">
          {title}
        </h2>
        <input
          type="range"
          min={20}
          max={80}
          value={width}
          onChange={(event) => setWidth(event.currentTarget.valueAsNumber)}
          aria-label={t('scriptorium:reader.width')}
          title={t('scriptorium:reader.width')}
          aria-valuetext={`${width} %`}
          className="hidden h-11 w-32 shrink-0 accent-board focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-board xl:block"
        />
        <div className="flex w-full shrink-0 border-t border-line md:w-auto md:border-t-0">
          <button
            type="button"
            aria-pressed={pane === 'text'}
            onClick={() => show('text')}
            className={`${SWITCH} xl:hidden`}
          >
            <BookOpenText className="h-5 w-5 max-[359px]:hidden" aria-hidden="true" />
            {t('scriptorium:reader.tabReader')}
          </button>
          {besides.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={pane === id}
              onClick={() => show(id)}
              className={SWITCH}
            >
              <Icon className="h-5 w-5 max-[359px]:hidden" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <div
          className={`min-w-0 xl:block ${pane === 'text' ? '' : 'hidden'}`}
          style={{ flexGrow: width, flexBasis: 0 }}
        >
          {text}
        </div>
        <ResizeHandle resize={setWidth} />
        <div
          className={`min-w-0 xl:block ${pane === 'text' ? 'hidden' : ''}`}
          style={{ flexGrow: 100 - width, flexBasis: 0 }}
        >
          <div className={`h-full ${beside === 'notes' ? '' : 'hidden'}`}>{notes}</div>
          {/* Not before it is wanted, because opening it can already ask the AI. */}
          {wasAiOpened && (
            <div className={`h-full ${beside === 'ai' ? '' : 'hidden'}`}>{aiTools}</div>
          )}
        </div>
      </div>
    </div>
  );
};

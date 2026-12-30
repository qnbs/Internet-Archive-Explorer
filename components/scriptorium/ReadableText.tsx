import { Volume2 } from 'lucide-react';
import React, { useMemo, useRef, useState } from 'react';
import { ReadAloudBar } from '@/components/reading/ReadAloudBar';
import { ROW_ACTION } from '@/components/ui/formStyles';
import { useLanguage } from '@/hooks/useLanguage';
import { useReadAloud } from '@/hooks/useReadAloud';
import { useReadingMark } from '@/hooks/useReadingMark';
import { useReadingVoice } from '@/hooks/useReadingVoice';
import { takeLostFocus } from '@/utils/focus';
import { buildHighlightSegments } from '@/utils/literalTextSearch';
import { joinBrokenLines } from '@/utils/readableText';
import { placeToStart } from '@/utils/textPlaces';
import { DocumentSearchBar } from './DocumentSearchBar';

const HighlightedPlainText: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const segments = useMemo(() => buildHighlightSegments(text, query), [text, query]);

  return (
    <>
      {segments.map((segment) =>
        segment.highlight ? (
          <mark
            key={`${segment.start}-${segment.text}`}
            data-match-index={segment.start}
            className="bg-label text-label-ink"
          >
            {segment.text}
          </mark>
        ) : (
          <React.Fragment key={`${segment.start}-${segment.text}`}>{segment.text}</React.Fragment>
        ),
      )}
    </>
  );
};

interface ReadableTextProps {
  title: string;
  text: string;
  /** As the archive writes it, such as "eng" or "German". */
  language?: string | string[];
}

/** The text of a book in readable lines, with a search in it, and a voice that reads it. */
export const ReadableText: React.FC<ReadableTextProps> = ({ title, text, language }) => {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const readable = useMemo(() => joinBrokenLines(text), [text]);
  const boxRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const { voice, voices, pick, problem, language: code } = useReadingVoice(language);
  const reading = useReadAloud({ text: readable, voice, language: code });
  const { sentence, isOpen, hasFailed } = reading;

  useReadingMark(textRef, boxRef, sentence);

  const [wasOpen, setWasOpen] = useState(false);
  const start = () => {
    setWasOpen(true);
    if (textRef.current && boxRef.current) {
      reading.startAt(placeToStart(textRef.current, boxRef.current));
    }
  };

  return (
    <div className="flex h-full flex-col">
      <section
        ref={boxRef}
        aria-label={title}
        // Without a mouse the arrow keys scroll the text.
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto p-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
      >
        <div
          ref={textRef}
          lang={code}
          className="mx-auto max-w-[70ch] whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]"
        >
          <HighlightedPlainText text={readable} query={query} />
        </div>
      </section>
      {isOpen && (
        <ReadAloudBar
          reading={reading}
          voices={voices}
          voice={voice}
          onPickVoice={pick}
          problem={problem ?? (hasFailed ? t('readAloud:failed') : null)}
        />
      )}
      <div className="flex shrink-0 items-start border-t border-line bg-page">
        {!isOpen && (
          <button
            ref={wasOpen ? takeLostFocus : undefined}
            type="button"
            onClick={start}
            className={ROW_ACTION}
          >
            <Volume2 className="h-5 w-5" aria-hidden="true" />
            {t('readAloud:start')}
          </button>
        )}
        <DocumentSearchBar text={readable} onSearch={setQuery} />
      </div>
    </div>
  );
};

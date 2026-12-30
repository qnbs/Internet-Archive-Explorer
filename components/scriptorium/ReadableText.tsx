import React, { useMemo, useRef, useState } from 'react';
import { ReadAloudBar, ReadAloudButton } from '@/components/reading/ReadAloudBar';
import { useSpokenText } from '@/hooks/useSpokenText';
import { buildHighlightSegments } from '@/utils/literalTextSearch';
import { joinBrokenLines } from '@/utils/readableText';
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
  identifier: string;
  title: string;
  text: string;
  /** As the archive writes it, such as "eng" or "German". */
  language?: string | string[];
}

/** The text of a book in readable lines, with a search in it, and a voice that reads it. */
export const ReadableText: React.FC<ReadableTextProps> = ({
  identifier,
  title,
  text,
  language,
}) => {
  const [query, setQuery] = useState('');
  const readable = useMemo(() => joinBrokenLines(text), [text]);
  const boxRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const spoken = useSpokenText({ id: identifier, text: readable, language, textRef, boxRef });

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
          lang={spoken.language}
          className="mx-auto max-w-[70ch] whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]"
        >
          <HighlightedPlainText text={readable} query={query} />
        </div>
      </section>
      <ReadAloudBar spoken={spoken} />
      <div className="flex shrink-0 items-start border-t border-line bg-page">
        <ReadAloudButton spoken={spoken} />
        <DocumentSearchBar text={readable} onSearch={setQuery} />
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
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

/** The text of a book in readable lines, with a search in it. */
export const ReadableText: React.FC<{ title: string; text: string }> = ({ title, text }) => {
  const [query, setQuery] = useState('');
  const readable = useMemo(() => joinBrokenLines(text), [text]);
  return (
    <div className="flex h-full flex-col">
      <section
        aria-label={title}
        // Without a mouse the arrow keys scroll the text.
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto p-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
      >
        <div className="mx-auto max-w-[70ch] whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]">
          <HighlightedPlainText text={readable} query={query} />
        </div>
      </section>
      <DocumentSearchBar text={readable} onSearch={setQuery} />
    </div>
  );
};

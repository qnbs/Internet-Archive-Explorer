import React, { useState } from 'react';
import { useHelpViewContext } from '@/contexts/HelpViewContext';
import { sanitizeHtml } from '@/utils/sanitizer';

const AccordionItem: React.FC<{
  title: string;
  children: React.ReactNode;
  searchQuery: string;
}> = ({ title, children, searchQuery }) => {
  const [isOpen, setIsOpen] = useState(false);

  const highlight = (text: string) => {
    if (!searchQuery.trim()) return text;
    const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(
      regex,
      '<mark class="rounded-[3px] bg-label px-1 text-label-ink">$1</mark>',
    );
  };

  return (
    <div className="border-b border-line">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-3 py-4 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
        aria-expanded={isOpen}
      >
        <h3
          className="text-lg font-semibold text-ink"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(highlight(title)) }}
        />
        <svg
          className={`h-6 w-6 shrink-0 text-link transform motion-reduce:transition-none transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <div
        className={`grid overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="overflow-hidden">
          <div
            className="space-y-3 p-4 pt-0 leading-relaxed text-ink [&_a]:text-link [&_a]:underline [&_a]:underline-offset-2 [&_code]:rounded-[3px] [&_code]:bg-page [&_code]:px-1 [&_li]:mb-1 [&_ul]:list-disc [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(highlight(children as string)) }}
          />
        </div>
      </div>
    </div>
  );
};

export const HelpContent: React.FC = () => {
  const { t, activeTopic, searchQuery } = useHelpViewContext();

  const filteredQuestions = React.useMemo(() => {
    if (!activeTopic) return [];
    if (!searchQuery.trim()) return activeTopic.questions;

    const lowerQuery = searchQuery.toLowerCase();
    return activeTopic.questions.filter(
      (qa) => qa.q.toLowerCase().includes(lowerQuery) || qa.a.toLowerCase().includes(lowerQuery),
    );
  }, [activeTopic, searchQuery]);

  return (
    <section
      className="flex-1 p-6 rounded-[10px] border-2 border-edge bg-raised min-h-[50vh]"
      role="region"
      aria-label={t('help:contentRegion')}
    >
      {activeTopic ? (
        <div>
          <h2 className="mb-4 text-2xl font-bold text-ink">{activeTopic.title}</h2>
          <div className="space-y-2">
            {filteredQuestions.map((qa, index) => (
              <AccordionItem key={index} title={qa.q} searchQuery={searchQuery}>
                {qa.a}
              </AccordionItem>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-full">
          <p className="text-soft">
            {searchQuery ? t('common:noResultsFound') : t('help:selectTopic')}
          </p>
        </div>
      )}
    </section>
  );
};

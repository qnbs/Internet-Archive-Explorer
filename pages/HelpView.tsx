import type React from 'react';
import { useState } from 'react';
import { HelpNav } from '@/components/help/HelpNav';
import { HelpQuestions } from '@/components/help/HelpQuestions';
import { Icon } from '@/components/icons/Icon';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { ShelfPicker } from '@/components/shelf/ShelfNav';
import { SearchField } from '@/components/ui/SearchField';
import { useLanguage } from '@/hooks/useLanguage';
import { useMediaQuery, WIDE_LAYOUT } from '@/hooks/useMediaQuery';
import { findHelp, HELP_TOPICS } from '@/utils/helpTopics';

/** What fits the search, from all topics. */
const FoundAnswers: React.FC<{ query: string }> = ({ query }) => {
  const { t } = useLanguage();
  const found = findHelp(query, t);
  const count = found.reduce((sum, { questions }) => sum + questions.length, 0);
  return (
    <>
      <p role="status" className="pt-4 text-soft">
        {count > 0 ? t('help:find.count', { count }) : t('help:find.nothing')}
      </p>
      {found.map(({ id, questions }) => (
        <section key={id} aria-label={t(`help:topics.${id}`)} className="pt-6">
          <p className="border-b-2 border-line pb-1 text-sm font-semibold text-soft">
            {t(`help:topics.${id}`)}
          </p>
          <HelpQuestions questions={questions} query={query} />
        </section>
      ))}
    </>
  );
};

const HelpView: React.FC = () => {
  const { t } = useLanguage();
  const isWide = useMediaQuery(WIDE_LAYOUT);
  const [topicId, setTopicId] = useState(HELP_TOPICS[0].id);
  const [query, setQuery] = useState('');
  const isSearching = query.trim() !== '';
  const topic = HELP_TOPICS.find(({ id }) => id === topicId) ?? HELP_TOPICS[0];
  const name = t(`help:topics.${topic.id}`);

  const open = (next: string) => {
    setQuery('');
    setTopicId(next);
  };

  return (
    <div className="space-y-6 pt-2 animate-page-fade-in motion-reduce:animate-none">
      <header className="flex items-center gap-3">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-label text-label-ink shadow-[inset_0_-3px_0_rgb(var(--stripe))]">
          <Icon name="help" className="h-6 w-6" />
        </span>
        <h1 className="min-w-0 text-2xl font-bold text-ink sm:text-3xl">{t('help:title')}</h1>
      </header>
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <div className="shrink-0 space-y-3 lg:w-64">
          <SearchField label={t('help:find.label')} query={query} onChange={setQuery} />
          {isWide ? (
            <HelpNav active={isSearching ? null : topic.id} onPick={open} />
          ) : (
            !isSearching && (
              <ShelfPicker label={t('help:topicNamed', { name })} title={t('help:topicsLabel')}>
                {(close) => (
                  <HelpNav
                    active={topic.id}
                    onPick={(next) => {
                      open(next);
                      close();
                    }}
                  />
                )}
              </ShelfPicker>
            )
          )}
        </div>
        <section className="min-w-0 max-w-4xl flex-1">
          <div className="flex border-b-[3px] border-board">
            <LabelHeading>{isSearching ? t('help:find.title') : name}</LabelHeading>
          </div>
          {isSearching ? (
            <FoundAnswers query={query} />
          ) : (
            <HelpQuestions questions={topic.questions} query="" />
          )}
        </section>
      </div>
    </div>
  );
};

export default HelpView;

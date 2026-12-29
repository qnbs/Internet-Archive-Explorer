import type React from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { InterestPicker } from '@/components/for-you/InterestPicker';
import { SuggestionShelf } from '@/components/for-you/SuggestionShelf';
import { PopularFinds } from '@/components/home/PopularFinds';
import { Icon } from '@/components/icons/Icon';
import { OnThisDay } from '@/components/OnThisDay';
import { EmptyState } from '@/components/ui/EmptyState';
import { PRIMARY_ACTION } from '@/components/ui/formStyles';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useInterests } from '@/hooks/useInterests';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';

const NothingKnown: React.FC = () => {
  const { t } = useLanguage();
  const { navigateTo } = useNavigation();
  return (
    <EmptyState title={t('forYou:empty.title')} text={t('forYou:empty.text')}>
      <button type="button" onClick={() => navigateTo('explore')} className={PRIMARY_ACTION}>
        {t('forYou:empty.action')}
      </button>
    </EmptyState>
  );
};

/** What saved finds have in common may still be on its way. */
const NoInterests: React.FC<{ isLoading: boolean }> = ({ isLoading }) => {
  const { t } = useLanguage();
  if (!isLoading) return <NothingKnown />;
  return <ContentCarousel title={t('forYou:basedOn')} items={[]} isLoading error={null} />;
};

const ForYouView: React.FC = () => {
  const { t } = useLanguage();
  const { interests, chosen, isOwnChoice, toggle, letAppChoose, ...topics } = useInterests();
  const isEmpty = interests.length === 0;
  return (
    <div className="space-y-8 pt-2 animate-page-fade-in motion-reduce:animate-none">
      <header>
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-label text-label-ink shadow-[inset_0_-3px_0_rgb(var(--stripe))]">
            <Icon name="forYou" className="h-6 w-6" />
          </span>
          <h1 className="min-w-0 text-2xl font-bold text-ink sm:text-3xl">{t('forYou:title')}</h1>
        </div>
        <p className="mt-3 max-w-prose text-soft">{t('forYou:description')}</p>
      </header>
      {/* Creators and tags go on without the topics, but nobody should miss them without a word. */}
      {topics.failure && (
        <LoadFailed
          isCompact
          message={topics.failure}
          isRetrying={topics.isRetrying}
          onRetry={topics.retry}
        />
      )}
      {isEmpty ? (
        !topics.failure && <NoInterests isLoading={topics.isLoading} />
      ) : (
        <>
          <InterestPicker
            interests={interests}
            chosen={chosen}
            isOwnChoice={isOwnChoice}
            onToggle={toggle}
            onLetAppChoose={letAppChoose}
          />
          {interests
            .filter(({ key }) => chosen.has(key))
            .map((interest) => (
              <SuggestionShelf key={interest.key} interest={interest} />
            ))}
        </>
      )}
      <PopularFinds />
      <OnThisDay />
    </div>
  );
};

export default ForYouView;

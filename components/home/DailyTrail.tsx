import type React from 'react';
import { useId, useState } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { ChoiceField, LanguageField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL } from '@/components/ui/formStyles';
import { useIsNear } from '@/components/ui/WhenNear';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import { useTrail } from '@/hooks/useTrail';
import { TRAILS, type Trail, trailOfTheDay } from '@/utils/trails';

const titleKey = ({ key }: Trail) => `explorer:trail.${key}.title`;
const noteKey = ({ key }: Trail) => `explorer:trail.${key}.note`;

/** One theme through films, sound, books and pictures. Another one every day. */
export const DailyTrail: React.FC = () => {
  const { t } = useLanguage();
  const id = useId();
  const searchAndGo = useSearchAndGo();
  const { ref, isNear } = useIsNear();
  const [picked, setPicked] = useState<string>();
  const [language, setLanguage] = useState<string>();
  const today = trailOfTheDay(new Date());
  const trail = TRAILS.find(({ key }) => key === picked) ?? today;
  const { items, isLoading, error, refetch } = useTrail(trail, language, isNear);
  const isEmpty = items.length === 0 && !isLoading && !error;
  const options = [today, ...TRAILS.filter((one) => one !== today)].map((one) => ({
    value: one.key,
    label:
      one === today ? t('explorer:trail.today', { title: t(titleKey(one)) }) : t(titleKey(one)),
  }));

  return (
    <div ref={ref}>
      <ContentCarousel
        title={t(titleKey(trail))}
        note={t(noteKey(trail))}
        items={items}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        viewMoreAction={() => searchAndGo(trail.words, { language })}
        viewMoreLabel={t('explorer:trail.goOn')}
        controls={
          <div className="grid gap-3 sm:max-w-2xl sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor={`${id}-trail`} className={FIELD_LABEL}>
                {t('explorer:trail.choose')}
              </label>
              <ChoiceField
                id={`${id}-trail`}
                value={trail.key}
                options={options}
                onPick={setPicked}
              />
            </div>
            <div className="min-w-0">
              <label htmlFor={`${id}-language`} className={FIELD_LABEL}>
                {t('searchPopover:language')}
              </label>
              <LanguageField id={`${id}-language`} value={language} onPick={setLanguage} />
            </div>
          </div>
        }
      />
      <p role="status" className="text-soft">
        {isEmpty && t(language ? 'explorer:trail.empty' : 'common:noResultsFound')}
      </p>
    </div>
  );
};

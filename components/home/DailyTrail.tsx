import type React from 'react';
import { useId, useState } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { ChoiceField, LanguageField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL } from '@/components/ui/formStyles';
import { WhenNear } from '@/components/ui/WhenNear';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import { useTrail } from '@/hooks/useTrail';
import { TRAILS, type Trail, trailOfTheDay } from '@/utils/trails';

const titleKey = ({ key }: Trail) => `explorer:trail.${key}.title`;
const noteKey = ({ key }: Trail) => `explorer:trail.${key}.note`;

const TrailFinds: React.FC<{ trail: Trail; language?: string }> = ({ trail, language }) => {
  const { t } = useLanguage();
  const searchAndGo = useSearchAndGo();
  const { items, isLoading, error, refetch } = useTrail(trail, language);
  const isEmpty = items.length === 0 && !isLoading && !error;
  return (
    <>
      <ContentCarousel
        title={t(titleKey(trail))}
        note={t(noteKey(trail))}
        items={items}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        viewMoreAction={() => searchAndGo(trail.words, { language })}
        viewMoreLabel={t('explorer:trail.goOn')}
      />
      {isEmpty && <p className="pb-4 text-soft">{t('explorer:trail.empty')}</p>}
    </>
  );
};

/** One theme through films, sound, books and pictures. Another one every day. */
export const DailyTrail: React.FC = () => {
  const { t } = useLanguage();
  const id = useId();
  const [today] = useState(() => trailOfTheDay(new Date()));
  const [key, setKey] = useState(today.key);
  const [language, setLanguage] = useState<string>();
  const trail = TRAILS.find((one) => one.key === key) ?? today;
  const options = [today, ...TRAILS.filter((one) => one !== today)].map((one) => ({
    value: one.key,
    label:
      one === today ? t('explorer:trail.today', { title: t(titleKey(one)) }) : t(titleKey(one)),
  }));

  return (
    <div>
      <WhenNear
        placeholder={
          <ContentCarousel
            title={t(titleKey(trail))}
            note={t(noteKey(trail))}
            items={[]}
            isLoading
            error={null}
          />
        }
      >
        <TrailFinds trail={trail} language={language} />
      </WhenNear>
      <div className="grid gap-3 sm:max-w-2xl sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={`${id}-trail`} className={FIELD_LABEL}>
            {t('explorer:trail.choose')}
          </label>
          <ChoiceField id={`${id}-trail`} value={trail.key} options={options} onPick={setKey} />
        </div>
        <div className="min-w-0">
          <label htmlFor={`${id}-language`} className={FIELD_LABEL}>
            {t('searchPopover:language')}
          </label>
          <LanguageField id={`${id}-language`} value={language} onPick={setLanguage} />
        </div>
      </div>
    </div>
  );
};

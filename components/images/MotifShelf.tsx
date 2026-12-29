import type React from 'react';
import { useId, useState } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import { MediaType } from '@/types';
import { MOTIFS, type Motif } from '@/utils/motifs';
import { ofTheDay } from '@/utils/ofTheDay';
import { CompareImages } from './CompareImages';

type Translate = ReturnType<typeof useLanguage>['t'];

/** The motif of the day first. */
const motifOptions = (today: Motif, t: Translate) => [
  {
    value: today.key,
    label: t('imagesHub:motif.today', { motif: t(`imagesHub:motif.${today.key}`) }),
  },
  ...MOTIFS.filter((one) => one !== today).map(({ key }) => ({
    value: key,
    label: t(`imagesHub:motif.${key}`),
  })),
];

/** One motif across museums, times and places. Another one every day. */
export const MotifShelf: React.FC = () => {
  const { t } = useLanguage();
  const id = useId();
  const searchAndGo = useSearchAndGo();
  const [today] = useState(() => ofTheDay(MOTIFS, new Date()));
  const [key, setKey] = useState(today.key);
  const [isComparing, setIsComparing] = useState(false);
  const motif = MOTIFS.find((one) => one.key === key) ?? today;
  const { items, isLoading, error, refetch } = useArchivalItems(motif.query, 24);

  const title = t('imagesHub:motif.title', { motif: t(`imagesHub:motif.${motif.key}`) });
  const hasTwo = items.length > 1;

  return (
    <div>
      <ContentCarousel
        title={title}
        note={t('imagesHub:motif.note')}
        items={items}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        viewMoreAction={() => searchAndGo(motif.words, { mediaType: new Set([MediaType.Image]) })}
        viewMoreLabel={t('imagesHub:motif.goOn')}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 sm:w-80">
          <label htmlFor={id} className={FIELD_LABEL}>
            {t('imagesHub:motif.choose')}
          </label>
          <ChoiceField id={id} value={motif.key} options={motifOptions(today, t)} onPick={setKey} />
        </div>
        <button
          type="button"
          disabled={!hasTwo}
          onClick={() => setIsComparing(true)}
          className={SECONDARY_ACTION}
        >
          {t('imagesHub:compare.open')}
        </button>
      </div>
      {isComparing && hasTwo && (
        <CompareImages title={title} items={items} onClose={() => setIsComparing(false)} />
      )}
    </div>
  );
};

import type React from 'react';
import { useEffect, useId, useState } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { ChoiceField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useToast } from '@/contexts/ToastContext';
import { useArchivalItems } from '@/hooks/useArchivalItems';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import { type ArchiveItemSummary, MediaType, type Motif } from '@/types';
import { MOTIFS } from '@/utils/motifs';
import { ofTheDay } from '@/utils/ofTheDay';
import { CompareImages } from './CompareImages';

/** The motif of the day first. */
const motifOptions = (today: Motif, t: ReturnType<typeof useLanguage>['t']) => [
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
  const today = ofTheDay(MOTIFS, new Date());
  const [picked, setPicked] = useState<string | null>(null);
  // Kept as it was when it opened, whatever the shelf loads meanwhile.
  const [compared, setCompared] = useState<ArchiveItemSummary[] | null>(null);
  const motif = MOTIFS.find((one) => one.key === picked) ?? today;
  const { items, isLoading, error, refetch } = useArchivalItems(motif.query, 24);

  const { addToast } = useToast();
  useEffect(() => {
    if (error) addToast(error, 'error');
  }, [error, addToast]);

  const title = t('imagesHub:motif.title', { motif: t(`imagesHub:motif.${motif.key}`) });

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
          <ChoiceField
            id={id}
            value={motif.key}
            options={motifOptions(today, t)}
            onPick={setPicked}
          />
        </div>
        <button
          type="button"
          disabled={items.length < 2}
          onClick={() => setCompared(items)}
          className={SECONDARY_ACTION}
        >
          {t('imagesHub:compare.open')}
        </button>
      </div>
      {compared && (
        <CompareImages title={title} items={compared} onClose={() => setCompared(null)} />
      )}
    </div>
  );
};

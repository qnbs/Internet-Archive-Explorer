import { useId, useState } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { ChoiceField, LanguageField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useContributionSample } from '@/hooks/useContributionSample';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import type { ArchiveItemSummary, MediaType } from '@/types';
import {
  distinctContributions,
  matchesWords,
  SECTIONS,
  SOURCES,
  type Source,
} from '@/utils/sourceGuide';

function MoreUploads({
  source,
  item,
  language,
}: {
  source: Source;
  item: ArchiveItemSummary;
  language?: string;
}) {
  const { t } = useLanguage();
  const { data, isLoading, isError, refetch, online } = useContributionSample(
    source,
    item.uploader,
    language,
  );
  const items = (data ?? []).filter(
    (other) => other.identifier !== item.identifier && other.uploader === item.uploader,
  );
  if (!online && !data) return <p role="status">{t('uploaderHub:guide.offline')}</p>;
  if (data && !items.length) return <p role="status">{t('uploaderHub:guide.noMore')}</p>;
  return (
    <ContentCarousel
      title={t('uploaderHub:guide.same')}
      items={items}
      isLoading={isLoading}
      error={isError ? t('common:error') : null}
      onRetry={() => void refetch()}
    />
  );
}

/** One representative item per distinct uploader in the sample. */
function Contributors({ source, language }: { source: Source; language?: string }) {
  const { t } = useLanguage();
  const { data, isLoading, isError, refetch, online } = useContributionSample(
    source,
    undefined,
    language,
  );
  const [picked, setPicked] = useState('');
  if (!online && !data) return <p role="status">{t('uploaderHub:guide.offline')}</p>;
  if (isLoading) return <p role="status">{t('common:loading')}</p>;
  if (isError) {
    return (
      <button type="button" className={SECONDARY_ACTION} onClick={() => void refetch()}>
        {t('common:retry')}
      </button>
    );
  }
  const samples = distinctContributions(data ?? []);
  if (!samples.length) return <p role="status">{t('uploaderHub:guide.noSample')}</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-soft">{t('uploaderHub:guide.explain')}</p>
      <ContentCarousel
        title={t('uploaderHub:guide.examples')}
        items={samples}
        isLoading={false}
        error={null}
      />
      <ul className="space-y-1">
        {samples.map((item) => (
          <li key={item.identifier}>
            <button
              type="button"
              aria-expanded={picked === item.identifier}
              className="min-h-11 w-full rounded-md text-left font-semibold text-link underline underline-offset-2 [overflow-wrap:anywhere] focus-visible:outline focus-visible:outline-board"
              onClick={() => setPicked(picked === item.identifier ? '' : item.identifier)}
            >
              {t('uploaderHub:guide.more', { title: item.title })}
            </button>
            {picked === item.identifier && (
              <MoreUploads language={language} source={source} item={item} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SelectedSource({ source }: { source: Source }) {
  const { t } = useLanguage();
  const go = useSearchAndGo();
  const languageId = useId();
  const [language, setLanguage] = useState<string>();
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-4">
      <p>{t(`sources:tips.${source.id}`)}</p>
      <div className="max-w-sm">
        <label htmlFor={languageId} className={FIELD_LABEL}>
          {t('searchPopover:language')}
        </label>
        <LanguageField id={languageId} value={language} onPick={setLanguage} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-expanded={show}
          className={SECONDARY_ACTION}
          onClick={() => setShow(!show)}
        >
          {t(show ? 'uploaderHub:guide.close' : 'uploaderHub:guide.load')}
        </button>
        <button
          type="button"
          className={SECONDARY_ACTION}
          onClick={() =>
            go('', {
              collection: source.id,
              language,
              mediaType: new Set([source.media as MediaType]),
            })
          }
        >
          {t('uploaderHub:guide.browse')}
        </button>
      </div>
      {show && <Contributors key={language ?? ''} language={language} source={source} />}
    </div>
  );
}

export function SourceGuide({ query }: { query: string }) {
  const { t } = useLanguage();
  const [chosen, setChosen] = useState('');
  const id = useId();
  const displayTitle = (entry: Source) => (entry.titleKey ? t(entry.titleKey) : entry.title);
  const found = SOURCES.filter((entry) =>
    matchesWords(query, [
      displayTitle(entry),
      entry.title,
      entry.alias ?? '',
      entry.id,
      t(`uploaderHub:guide.${entry.media}`),
      t(`sources:tips.${entry.id}`),
    ]),
  );
  const current = found.find((entry) => entry.id === chosen) ?? found[0];
  return (
    <section aria-label={t('uploaderHub:guide.title')} className="min-w-0 space-y-4 text-ink">
      <div className="flex border-b-[3px] border-board">
        <LabelHeading>{t('uploaderHub:guide.title')}</LabelHeading>
      </div>
      {!current ? (
        <p>{t('uploaderHub:guide.empty')}</p>
      ) : (
        <>
          <div className="max-w-xl">
            <label htmlFor={id} className={FIELD_LABEL}>
              {t('searchPopover:collection')}
            </label>
            <ChoiceField
              id={id}
              value={current.id}
              onPick={setChosen}
              options={SECTIONS.flatMap((section) =>
                found
                  .filter((entry) => entry.media === section)
                  .map((entry) => ({
                    value: entry.id,
                    label: `${displayTitle(entry)} · ${t(`uploaderHub:guide.${section}`)}`,
                    keywords: `${entry.title} ${t(`sources:tips.${entry.id}`)}`,
                  })),
              )}
            />
            <p className="mt-2 text-sm text-soft">
              {t('uploaderHub:guide.count', { count: found.length })}
            </p>
          </div>
          <SelectedSource key={current.id} source={current} />
        </>
      )}
    </section>
  );
}

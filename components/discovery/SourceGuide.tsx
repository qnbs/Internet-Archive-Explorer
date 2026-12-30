import { ChevronDown } from 'lucide-react';
import type React from 'react';
import { useId, useState } from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/iconPaths';
import { LabelHeading } from '@/components/shelf/LabelHeading';
import { LanguageField } from '@/components/ui/ChoiceField';
import { FIELD_LABEL, SECONDARY_ACTION, TOGGLE } from '@/components/ui/formStyles';
import { ArchivePicture } from '@/components/uploader/ArchivePicture';
import { useContributionSample } from '@/hooks/useContributionSample';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import type { ArchiveItemSummary, MediaType } from '@/types';
import {
  distinctContributions,
  openSection,
  SECTIONS,
  type Section,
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

const SECTION_ICONS: Record<Section, IconName> = {
  texts: 'books',
  movies: 'film',
  audio: 'audio',
  image: 'image',
  software: 'game',
};

interface SourceRowProps {
  source: Source;
  title: string;
  isOpen: boolean;
  onToggle: () => void;
}

/** One collection. What can be done with it opens below, over the full width. */
const SourceRow: React.FC<SourceRowProps> = ({ source, title, isOpen, onToggle }) => {
  const { t } = useLanguage();
  const id = useId();
  return (
    <li className={`min-w-0 border-b-2 border-line ${isOpen ? 'col-span-full' : ''}`}>
      <h3>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? id : undefined}
          onClick={onToggle}
          className="flex min-h-11 w-full items-start gap-3 py-3 text-left hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
        >
          <ArchivePicture identifier={source.hasTemple ? '' : source.id}>
            <Icon name={SECTION_ICONS[source.media]} className="h-7 w-7" />
          </ArchivePicture>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold leading-tight text-ink [overflow-wrap:anywhere]">
              {title}
            </span>
            <span className="block font-normal text-ink max-[359px]:hyphens-auto [overflow-wrap:anywhere]">
              {t(`sources:tips.${source.id}`)}
            </span>
          </span>
          <ChevronDown
            aria-hidden
            className={`mt-1 h-5 w-5 shrink-0 text-soft ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </h3>
      {isOpen && (
        <div id={id} className="pb-4">
          <SelectedSource source={source} />
        </div>
      )}
    </li>
  );
};

interface SourceGuideProps {
  found: readonly Source[];
  titleOf: (source: Source) => string;
}

/** The directory of collections, one medium at a time. */
export const SourceGuide: React.FC<SourceGuideProps> = ({ found, titleOf }) => {
  const { t } = useLanguage();
  const [picked, setPicked] = useState<Section>('texts');
  const [openId, setOpenId] = useState('');
  const section = openSection(found, picked);
  return (
    <div className="min-w-0 space-y-4 text-ink">
      <fieldset className="flex min-w-0 flex-wrap gap-2">
        <legend className="sr-only">{t('uploaderHub:guide.media')}</legend>
        {SECTIONS.map((media) => {
          const count = found.filter((source) => source.media === media).length;
          return count === 0 ? null : (
            <button
              key={media}
              type="button"
              aria-pressed={media === section}
              onClick={() => setPicked(media)}
              className={TOGGLE}
            >
              {t(`uploaderHub:guide.${media}`)}
              <span className="font-normal tabular-nums">{count}</span>
            </button>
          );
        })}
      </fieldset>
      <section aria-label={t(`uploaderHub:guide.${section}`)}>
        <div className="flex border-b-[3px] border-board">
          <LabelHeading>{t(`uploaderHub:guide.${section}`)}</LabelHeading>
        </div>
        <ul className="grid gap-x-8 md:grid-cols-2 2xl:grid-cols-3">
          {found
            .filter(({ media }) => media === section)
            .map((source) => (
              <SourceRow
                key={source.id}
                source={source}
                title={titleOf(source)}
                isOpen={source.id === openId}
                onToggle={() => setOpenId(source.id === openId ? '' : source.id)}
              />
            ))}
        </ul>
      </section>
    </div>
  );
};

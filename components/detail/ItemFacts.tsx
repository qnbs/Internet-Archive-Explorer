import type React from 'react';
import { useId } from 'react';
import { kindOf } from '@/components/shelf/finds';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useLanguage } from '@/hooks/useLanguage';
import { formatIdentifierForDisplay } from '@/utils/formatter';
import { licenseName, toList, yearOfWork } from '@/utils/itemFacts';
import { itemLanguageValues, nameOfLanguage } from '@/utils/itemLanguages';

interface ItemFactsProps {
  onCreatorSelect: (creator: string) => void;
  onUploaderSelect: (uploader: string) => void;
}

const LINK =
  'inline-flex min-h-11 min-w-11 items-center text-right font-semibold underline decoration-stripe decoration-2 underline-offset-4 hover:decoration-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-label-ink';

const Fact: React.FC<{ name: string; children: React.ReactNode }> = ({ name, children }) => (
  <div className="flex min-h-11 items-center justify-between gap-4 border-b border-label-ink/20 last:border-0">
    <dt className="shrink-0">{name}</dt>
    <dd className="min-w-0 text-right font-semibold [overflow-wrap:anywhere]">{children}</dd>
  </div>
);

const ExternalFact: React.FC<{ name: string; href: string; children: React.ReactNode }> = ({
  name,
  href,
  children,
}) => (
  <Fact name={name}>
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
    </a>
  </Fact>
);

const CreatorFact: React.FC<{ creators: string[]; onSelect: (creator: string) => void }> = ({
  creators,
  onSelect,
}) => {
  const { t } = useLanguage();
  return (
    <Fact name={t('modals:details.by')}>
      {creators.map((name) => (
        <button
          key={name}
          type="button"
          onClick={() => onSelect(name)}
          aria-label={t('modals:details.searchByCreator', { creator: name })}
          className={`${LINK} ml-3`}
        >
          {name}
        </button>
      ))}
    </Fact>
  );
};

const LicenseFact: React.FC<{ href: string }> = ({ href }) => {
  const { t } = useLanguage();
  const name = licenseName(href);
  return (
    <ExternalFact name={t('common:license')} href={href}>
      {name ?? t(name === null ? 'modals:details.publicDomain' : 'common:viewLicense')}
    </ExternalFact>
  );
};

const LanguageFact: React.FC<{ values: string[] }> = ({ values }) => {
  const { t, language } = useLanguage();
  return (
    <Fact name={t('modals:details.language')}>
      {values.map((raw, i) => {
        const display = nameOfLanguage(raw, language);
        const showRaw = display.toLowerCase() !== raw.toLowerCase();
        return (
          <span key={raw}>
            {i > 0 && ' · '}
            <bdi dir="auto" title={raw}>
              {display}
            </bdi>
            {showRaw && (
              <span className="text-xs font-normal text-label-ink/80">
                {' '}
                (<bdi dir="auto">{raw}</bdi>)
              </span>
            )}
          </span>
        );
      })}
    </Fact>
  );
};

const resolveSpokenLanguages = (metadataLanguage: unknown, summaryLanguage: unknown): string[] => {
  const fromMetadata = itemLanguageValues(metadataLanguage);
  return fromMetadata.length > 0 ? fromMetadata : itemLanguageValues(summaryLanguage);
};

/** The index card of a find. */
export const ItemFacts: React.FC<ItemFactsProps> = ({ onCreatorSelect, onUploaderSelect }) => {
  const { t, language } = useLanguage();
  const { item, metadata } = useItemDetailContext();
  const titleId = useId();
  if (!metadata) return null;
  const { creator, uploader, publicdate, licenseurl, language: languages } = metadata.metadata;
  const creators = toList(creator);
  const year = yearOfWork(metadata.metadata);
  const spoken = resolveSpokenLanguages(languages, item.language);
  const added = new Date(publicdate);

  return (
    <section
      aria-labelledby={titleId}
      className="overflow-hidden rounded bg-label text-[15px] text-label-ink"
    >
      <h3
        id={titleId}
        className="px-4 pb-3 pt-2.5 font-title text-base font-bold shadow-[inset_0_-5px_0_rgb(var(--stripe))]"
      >
        {t('modals:details.facts')}
      </h3>
      <dl className="px-4 py-1">
        <Fact name={t('modals:details.kind')}>{t(`itemCard:kinds.${kindOf(item)}`)}</Fact>
        {creators.length > 0 && <CreatorFact creators={creators} onSelect={onCreatorSelect} />}
        {year && <Fact name={t('modals:details.year')}>{year}</Fact>}
        {spoken.length > 0 && <LanguageFact values={spoken} />}
        {licenseurl && <LicenseFact href={licenseurl} />}
        {typeof item.downloads === 'number' && (
          <Fact name={t('modals:details.views')}>{item.downloads.toLocaleString(language)}</Fact>
        )}
        {uploader && (
          <Fact name={t('modals:details.addedBy')}>
            <button
              type="button"
              onClick={() => onUploaderSelect(uploader)}
              aria-label={t('modals:details.viewUploaderProfile', {
                uploader: formatIdentifierForDisplay(uploader),
              })}
              className={LINK}
            >
              {formatIdentifierForDisplay(uploader)}
            </button>
          </Fact>
        )}
        {!Number.isNaN(added.getTime()) && (
          <Fact name={t('modals:details.addedOn')}>
            {added.toLocaleDateString(language, { dateStyle: 'medium' })}
          </Fact>
        )}
        <ExternalFact
          name={t('modals:details.source')}
          href={`https://archive.org/details/${encodeURIComponent(item.identifier)}`}
        >
          archive.org
        </ExternalFact>
      </dl>
    </section>
  );
};

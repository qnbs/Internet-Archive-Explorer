import { useSetAtom } from 'jotai';
import { Check } from 'lucide-react';
import type React from 'react';
import { ContentCarousel } from '@/components/ContentCarousel';
import { useLanguage } from '@/hooks/useLanguage';
import { selectItemAtom } from '@/store/app';
import {
  FREED_WORKS,
  type FreedWork,
  NOT_HERE,
  PUBLIC_DOMAIN_SOURCES,
} from '@/utils/publicDomainWorks';
import { Cover } from './Cover';
import { COVER_HEIGHT, WIDTHS } from './FindCard';
import { creditOf, kindOf } from './finds';
import { KindLabel } from './KindLabel';

const LINK =
  'inline-flex min-h-11 items-center font-semibold text-link underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board';

const FreedCard: React.FC<{ work: FreedWork }> = ({ work }) => {
  const { t } = useLanguage();
  const selectItem = useSetAtom(selectItemAtom);
  const { key, item, author, died, published } = work;
  const kind = kindOf(item);
  return (
    <article className="flex h-full w-[264px] flex-col md:w-[296px]">
      <button
        type="button"
        onClick={() => selectItem(item)}
        className="group block w-full text-left focus-visible:outline-none"
      >
        <span className="block px-2">
          <Cover
            item={item}
            className={`rounded-t ${COVER_HEIGHT} ${WIDTHS[kind]} group-focus-visible:outline group-focus-visible:outline-[3px] group-focus-visible:outline-offset-2 group-focus-visible:outline-board`}
          />
        </span>
        <span className="block border-t-[3px] border-board pl-2">
          <KindLabel kind={kind} />
        </span>
        <span className="block px-2 pt-1.5">
          <span className="block font-semibold leading-snug text-ink group-hover:underline">
            {item.title}
          </span>
          <span className="block text-sm text-soft">{creditOf(item)}</span>
        </span>
      </button>
      <p className="px-2 pt-2 text-[15px] leading-snug">{t(`publicDomain:why.${key}`)}</p>
      <ul className="space-y-1 px-2 pb-1 pt-2 text-sm text-soft">
        <FreeIn text={t('publicDomain:freeInUs', { year: published })} />
        <FreeIn text={t('publicDomain:freeInGermany', { name: author, year: died })} />
      </ul>
    </article>
  );
};

const FreeIn: React.FC<{ text: string }> = ({ text }) => (
  <li className="flex gap-1.5">
    <Check className="mt-0.5 h-4 w-4 shrink-0 text-link" aria-hidden="true" />
    {text}
  </li>
);

const WORK_OF = new Map(FREED_WORKS.map((work) => [work.item.identifier, work]));
const ITEMS = FREED_WORKS.map(({ item }) => item);

/**
 * Works that became free on 1 January 2027, or were free in one of the two countries before. The
 * list is fixed, so nothing is asked of the archive.
 */
const PublicDomainShelf: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div>
      <ContentCarousel
        title={t('publicDomain:title')}
        note={t('publicDomain:note')}
        items={ITEMS}
        isLoading={false}
        error={null}
        renderItem={({ identifier }) => {
          const work = WORK_OF.get(identifier);
          return work && <FreedCard work={work} />;
        }}
      />
      <details className="mt-2 max-w-[72ch]">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-link hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board">
          {t('publicDomain:notHere.title')}
        </summary>
        <dl className="space-y-3 pb-3 pt-1">
          {NOT_HERE.map((key) => (
            <div key={key}>
              <dt className="font-semibold">{t(`publicDomain:notHere.${key}.title`)}</dt>
              <dd className="text-soft">{t(`publicDomain:notHere.${key}.reason`)}</dd>
            </div>
          ))}
        </dl>
      </details>
      <p className="max-w-[72ch] pt-1 text-sm text-soft">{t('publicDomain:noAdvice')}</p>
      <p className="flex flex-wrap gap-x-6 text-sm">
        <a href={PUBLIC_DOMAIN_SOURCES.us} target="_blank" rel="noreferrer" className={LINK}>
          {t('publicDomain:sourceUs')}
        </a>
        <a href={PUBLIC_DOMAIN_SOURCES.germany} target="_blank" rel="noreferrer" className={LINK}>
          {t('publicDomain:sourceGermany')}
        </a>
      </p>
    </div>
  );
};

export default PublicDomainShelf;

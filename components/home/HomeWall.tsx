import type React from 'react';
import { MediaObject, type MediaObjectName } from '@/components/icons/MediaObject';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigation } from '@/hooks/useNavigation';
import type { View } from '@/types';

const SHELF: readonly { view: View; object: MediaObjectName; label: string }[] = [
  { view: 'movies', object: 'film', label: 'videothek' },
  { view: 'audio', object: 'audio', label: 'audiothek' },
  { view: 'recroom', object: 'game', label: 'recRoom' },
  { view: 'books', object: 'books', label: 'books' },
  { view: 'image', object: 'image', label: 'imagesHub' },
  { view: 'webArchive', object: 'web', label: 'webArchive' },
];

/** With one of these keys a link opens in a new tab or window. */
const opensElsewhere = (event: React.MouseEvent) =>
  [event.metaKey, event.ctrlKey, event.shiftKey, event.altKey].some(Boolean);

/** The entrance: six objects on a shelf, each one the door to an area. */
export const HomeWall: React.FC = () => {
  const { t } = useLanguage();
  const { navigateTo } = useNavigation();
  return (
    <section className="-mx-4 bg-wall text-on-wall sm:mx-0 sm:rounded-[10px]">
      <h1 className="px-4 pt-4 text-xl font-bold leading-tight md:px-8 md:pt-6 lg:text-[34px]">
        {t('explorer:welcome')}
      </h1>
      <p className="hidden max-w-[72ch] px-8 pt-1 text-[17px] text-on-wall-soft lg:block">
        {t('explorer:welcomeText')}
      </p>
      <ul className="flex pb-3 pt-3 sm:px-3 md:px-5 md:pb-6 md:pt-5">
        {SHELF.map(({ view, object, label }) => (
          <li key={view} className="min-w-0 flex-1">
            <a
              href={`?view=${view}`}
              onClick={(event) => {
                if (opensElsewhere(event)) return;
                event.preventDefault();
                navigateTo(view);
              }}
              className="group flex w-full flex-col items-center focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-brand-bright"
            >
              <MediaObject
                name={object}
                className="h-11 w-[84%] transition-transform duration-150 group-hover:-translate-y-1 motion-reduce:transform-none lg:h-24"
              />
              <span className="block w-full border-t-4 border-brand-bright text-center md:border-t-[6px]">
                <span className="inline-block max-w-full truncate rounded-b-[3px] bg-label px-1.5 pb-1.5 pt-0.5 align-top text-[13px] font-bold text-label-ink shadow-[inset_0_-3px_0_rgb(var(--stripe))] md:px-3.5 md:pb-2 md:pt-1 md:text-[15.5px]">
                  {t(`sideMenu:short.${label}`)}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
};

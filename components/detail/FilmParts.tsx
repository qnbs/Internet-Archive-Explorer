import { Check, Pause } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { LIST_ROW, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useLanguage } from '@/hooks/useLanguage';
import { formatTime } from '@/utils/audioUtils';
import type { FilmPart } from '@/utils/mediaUtils';

/** Some finds have more than a thousand parts. */
const SHOWN_AT_FIRST = 20;

const PartFacts: React.FC<{ part: FilmPart; isRunning: boolean; isSeen: boolean }> = ({
  part,
  isRunning,
  isSeen,
}) => {
  const { t } = useLanguage();
  const facts = [
    part.folder.replace(/\//g, ' / '),
    part.seconds && formatTime(part.seconds),
    isRunning && t('modals:details.partPlaying'),
    isSeen && t('modals:details.partSeen'),
  ].filter(Boolean);
  if (facts.length === 0) return null;
  return (
    <span className="block text-sm text-soft [overflow-wrap:anywhere]">{facts.join(', ')}</span>
  );
};

const PartRow: React.FC<{ part: FilmPart }> = ({ part }) => {
  const { t } = useLanguage();
  const { film, isPlaying, handlePlayPause } = useItemDetailContext();
  const isCurrent = part.url === film.part?.url;
  const isRunning = isCurrent && isPlaying;
  const isSeen = film.seenUrls.has(part.url);
  return (
    <li>
      <button
        type="button"
        aria-current={isCurrent || undefined}
        onClick={() => (isRunning ? handlePlayPause() : film.playPart(part.url))}
        className={`${LIST_ROW} w-full border-l-4 px-3 ${
          isCurrent ? 'border-stripe bg-raised' : 'border-transparent'
        }`}
      >
        {isRunning ? (
          <Pause className="h-5 w-5 shrink-0 text-link" fill="currentColor" aria-hidden />
        ) : (
          <Icon name="play" className="h-5 w-5 shrink-0 text-link" />
        )}
        <span className="min-w-0 flex-1">
          <span className="sr-only">{t(isRunning ? 'common:pause' : 'common:play')}: </span>
          <span className="block font-semibold [overflow-wrap:anywhere]">{part.title}</span>
          <PartFacts part={part} isRunning={isRunning} isSeen={isSeen} />
        </span>
        {isSeen && <Check className="h-5 w-5 shrink-0 text-soft" aria-hidden />}
      </button>
    </li>
  );
};

/** All films of a find, such as the episodes of a series. */
export const FilmParts: React.FC = () => {
  const { t } = useLanguage();
  const { parts, part } = useItemDetailContext().film;
  const [showsAll, setShowsAll] = useState(false);
  const current = parts.findIndex(({ url }) => url === part?.url);
  // The one that is on is always there, also if the app went on to it by itself.
  const shown = showsAll ? parts : parts.slice(0, Math.max(SHOWN_AT_FIRST, current + 1));

  return (
    <div className="space-y-4">
      <ol className="divide-y divide-line">
        {shown.map((own) => (
          <PartRow key={own.url} part={own} />
        ))}
      </ol>
      {parts.length > SHOWN_AT_FIRST && (
        <button
          type="button"
          onClick={() => setShowsAll(!showsAll)}
          aria-expanded={showsAll}
          className={SECONDARY_ACTION}
        >
          {showsAll
            ? t('modals:details.fewerParts')
            : t('modals:details.allParts', { count: parts.length })}
        </button>
      )}
    </div>
  );
};

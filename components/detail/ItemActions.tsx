import { useSetAtom } from 'jotai';
import { Pause } from 'lucide-react';
import type React from 'react';
import { Icon } from '@/components/icons/Icon';
import { type FindKind, kindOf } from '@/components/shelf/finds';
import { PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useToast } from '@/contexts/ToastContext';
import { useLanguage } from '@/hooks/useLanguage';
import { useSavedItem } from '@/hooks/useSavedItem';
import { modalAtom } from '@/store/app';
import type { ArchiveItemSummary } from '@/types';

const PLAY_LABELS: Readonly<Partial<Record<FindKind, string>>> = {
  film: 'modals:details.playFilm',
  audio: 'modals:details.playAudio',
  book: 'modals:details.read',
  game: 'modals:details.playGame',
};

const MainAction: React.FC<{ onEmulate: (item: ArchiveItemSummary) => void }> = ({ onEmulate }) => {
  const { t } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const { item, isLoading, playableMedia, isPlaying, handlePlayPause } = useItemDetailContext();
  const kind = kindOf(item);
  const label = PLAY_LABELS[kind];
  const directActions: Readonly<Partial<Record<FindKind, () => void>>> = {
    book: () => setModal({ type: 'bookReader', item }),
    game: () => onEmulate(item),
  };
  const action = directActions[kind] ?? (playableMedia ? handlePlayPause : undefined);
  const isPossible = !!action || isLoading;
  if (!label || !isPossible) return null;

  return (
    <button
      type="button"
      onClick={action}
      disabled={!action}
      className={`w-full sm:w-auto ${PRIMARY_ACTION}`}
    >
      {isPlaying ? (
        <Pause className="h-5 w-5" fill="currentColor" aria-hidden />
      ) : (
        <Icon name="play" className="h-5 w-5" />
      )}
      {t(isPlaying ? 'common:pause' : label)}
    </button>
  );
};

const ShareButton: React.FC<{ item: ArchiveItemSummary }> = ({ item }) => {
  const { t } = useLanguage();
  const { addToast } = useToast();

  const share = async () => {
    const address = new URL(import.meta.env.BASE_URL, window.location.origin);
    address.search = new URLSearchParams({ modal: 'itemDetail', id: item.identifier }).toString();
    try {
      if (navigator.share) {
        await navigator.share({ title: item.title, url: address.href });
      } else {
        await navigator.clipboard.writeText(address.href);
        addToast(t('modals:details.linkCopied'), 'success');
      }
    } catch (error) {
      const wasCancelled = error instanceof DOMException && error.name === 'AbortError';
      if (!wasCancelled) addToast(t('modals:details.shareFailed'), 'error');
    }
  };

  return (
    <button type="button" onClick={share} className={`flex-1 sm:flex-none ${SECONDARY_ACTION}`}>
      <Icon name="share" className="h-5 w-5" />
      {t('modals:details.share')}
    </button>
  );
};

/** One orange button for the find itself, and next to it saving and sharing. */
export const ItemActions: React.FC<{ onEmulate: (item: ArchiveItemSummary) => void }> = ({
  onEmulate,
}) => {
  const { t } = useLanguage();
  const { item } = useItemDetailContext();
  const { isSaved, toggleSaved } = useSavedItem(item);
  return (
    <div className="flex flex-wrap gap-3">
      <MainAction onEmulate={onEmulate} />
      <button
        type="button"
        onClick={toggleSaved}
        className={`flex-1 sm:flex-none ${SECONDARY_ACTION}`}
      >
        <Icon name="save" className={`h-5 w-5 ${isSaved ? 'text-board' : ''}`} />
        {t(isSaved ? 'modals:details.saved' : 'modals:details.save')}
      </button>
      <ShareButton item={item} />
    </div>
  );
};

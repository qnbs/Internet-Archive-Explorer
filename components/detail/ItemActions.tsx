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

type Emulate = (item: ArchiveItemSummary) => void;

/** What the orange button does. `undefined` as long as nothing can be started. */
const useMainAction = (onEmulate: Emulate): (() => void) | undefined => {
  const setModal = useSetAtom(modalAtom);
  const { item, metadata, isRestricted, playableMedia, handlePlayPause } = useItemDetailContext();
  switch (kindOf(item)) {
    case 'book':
      return () => setModal({ type: 'bookReader', item, isRestricted });
    case 'game':
      // The archive has many programs without a machine that could run them.
      return metadata?.metadata.emulator ? () => onEmulate(item) : undefined;
    default:
      return playableMedia ? handlePlayPause : undefined;
  }
};

const resolveMainLabel = (kind: FindKind, isRestrictedBook: boolean): string | undefined =>
  isRestrictedBook ? 'modals:details.preview' : PLAY_LABELS[kind];

const isUnplayableGame = (
  kind: FindKind,
  metadata: ReturnType<typeof useItemDetailContext>['metadata'],
): boolean =>
  kind === 'game' && Boolean(metadata) && metadata?.metadata['access-restricted-item'] !== 'true';

const MainAction: React.FC<{ onEmulate: Emulate }> = ({ onEmulate }) => {
  const { t } = useLanguage();
  const { item, metadata, isRestricted, isLoading, isPlaying } = useItemDetailContext();
  const action = useMainAction(onEmulate);
  const kind = kindOf(item);
  const isRestrictedBook = kind === 'book' && isRestricted;
  const label = resolveMainLabel(kind, isRestrictedBook);
  if (!label) return null;
  if (!action && !isLoading) {
    // A restricted item has its own note about borrowing.
    return isUnplayableGame(kind, metadata) ? (
      <p className="w-full">{t('modals:details.notPlayable')}</p>
    ) : null;
  }

  const buttonStyle = isRestrictedBook ? SECONDARY_ACTION : PRIMARY_ACTION;

  return (
    <button
      type="button"
      onClick={action}
      disabled={!action}
      className={`w-full sm:w-auto ${buttonStyle}`}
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

/** One orange button for the find itself, and next to it saving, handoff (for books), and sharing. */
export const ItemActions: React.FC<{ onEmulate: (item: ArchiveItemSummary) => void }> = ({
  onEmulate,
}) => {
  const { t } = useLanguage();
  const { item, metadata } = useItemDetailContext();
  const setModal = useSetAtom(modalAtom);
  const { isSaved, toggleSaved } = useSavedItem(item);
  const isBook = kindOf(item) === 'book';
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
      {isBook && (
        <button
          type="button"
          onClick={() => setModal({ type: 'addToScriptorium', item, metadata })}
          className={`flex-1 sm:flex-none ${SECONDARY_ACTION}`}
        >
          <Icon name="scriptorium" className="h-5 w-5" />
          {t('books:handoff.action')}
        </button>
      )}
      <ShareButton item={item} />
    </div>
  );
};

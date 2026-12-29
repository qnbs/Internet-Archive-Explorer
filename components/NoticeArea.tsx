import { useAtomValue } from 'jotai';
import type React from 'react';
import InstallBanner from '@/components/InstallBanner';
import { ToastList } from '@/components/Toast';
import UpdateNotification from '@/components/UpdateNotification';
import { isModalOpenAtom } from '@/store/app';
import { playlistAtom } from '@/store/audioPlayer';
import { waitingWorkerAtom } from '@/store/pwa';

/** Below the search field and the headings, above the menu and the player at the lower edge. */
const PLACE = 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-4';
const PLACE_ABOVE_PLAYER =
  'bottom-[calc(12rem+env(safe-area-inset-bottom))] md:bottom-32 lg:bottom-24';

/** The one place for messages above the page, so that they never cover each other. */
export const NoticeArea: React.FC = () => {
  const hasPlayer = useAtomValue(playlistAtom).length > 0;
  // They can wait. Above a dialog they would cover its buttons.
  const hasUpdate = useAtomValue(waitingWorkerAtom) !== null;
  const isDialogOpen = useAtomValue(isModalOpenAtom);
  return (
    <div
      className={`pointer-events-none fixed left-3 right-3 z-[60] flex flex-col gap-2 md:left-64 md:right-auto md:w-96 ${hasPlayer ? PLACE_ABOVE_PLAYER : PLACE}`}
    >
      {!isDialogOpen && (hasUpdate ? <UpdateNotification /> : <InstallBanner />)}
      <ToastList />
    </div>
  );
};

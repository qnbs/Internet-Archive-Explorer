import { useSetAtom } from 'jotai';
import {
  Info,
  Keyboard,
  type LucideIcon,
  Maximize,
  Minimize,
  RotateCcw,
  Scaling,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { usePictureFit } from '@/hooks/usePictureFit';
import { modalAtom } from '@/store/app';
import { pausePlayerAtom } from '@/store/audioPlayer';
import { rememberGameAtom } from '@/store/games';
import type { ArchiveItemSummary } from '@/types';
import { gameTitle, isMadeForKeyboard, type PictureSize, pictureSizeOf } from '@/utils/games';
import { logger } from '@/utils/logger';
import { Cartridge } from './games/Cartridge';
import { useGameCredit } from './games/GameFacts';
import { GamePanel } from './games/GamePanel';
import { Icon } from './icons/Icon';
import { Spinner } from './Spinner';
import { PRIMARY_ACTION } from './ui/formStyles';
import { Modal } from './ui/Modal';

interface EmulatorModalProps {
  item: ArchiveItemSummary;
  onClose: () => void;
}

const LOOK =
  'h-11 w-11 shrink-0 items-center justify-center rounded-md text-white/85 hover:bg-white/15 hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-white';

const HEADER_BUTTON = `inline-flex ${LOOK}`;

/** Phones and tablets without a mouse. */
const TOUCH_ONLY = '(hover: none) and (pointer: coarse)';

/** Here the title needs the whole header, and there is room below the game. */
const UPRIGHT_PHONE = '(orientation: portrait) and (max-width: 639px)';

/** Here the keys fit next to the game without making its picture smaller. */
const HAS_ROOM = '(orientation: landscape) and (min-width: 1024px) and (min-height: 560px)';

/** Turning the picture works in full screen only, and not in every browser. */
const enterFullscreen = async (stage: HTMLElement) => {
  await stage.requestFullscreen();
  const orientation = window.screen.orientation as ScreenOrientation & {
    lock?: (direction: 'landscape') => Promise<void>;
  };
  await orientation?.lock?.('landscape').catch(() => undefined);
};

/** Says on a phone what to expect, before anything is loaded. */
const BeforeStart: React.FC<{ game: ArchiveItemSummary; onStart: () => void }> = ({
  game,
  onStart,
}) => {
  const { t } = useLanguage();
  const isUpright = useMediaQuery('(orientation: portrait)');
  const needsKeyboard = isMadeForKeyboard(game);
  return (
    <div className="m-auto flex max-w-xl flex-col items-center gap-5 p-5 landscape:flex-row landscape:items-start">
      <Cartridge game={game} className="w-36 shrink-0" />
      <div className="space-y-4">
        <h3 className="text-xl font-bold">{t('modals:emulator.beforeStart')}</h3>
        <p className="flex gap-3">
          <Icon name={needsKeyboard ? 'keyboard' : 'gamepad'} className="mt-0.5 h-6 w-6" />
          <span>
            {t(needsKeyboard ? 'modals:emulator.needsKeyboard' : 'modals:emulator.unchecked')}
          </span>
        </p>
        {isUpright && <p>{t('modals:emulator.turnPhone')}</p>}
        <button type="button" onClick={onStart} className={`w-full ${PRIMARY_ACTION}`}>
          <Icon name="play" className="h-5 w-5" />
          {t('modals:emulator.startAnyway')}
        </button>
      </div>
    </div>
  );
};

/**
 * The machine itself runs at archive.org, in a frame. Keys cannot be sent into it from here.
 * The loading note lies behind the frame: the game can run long before the frame reports it.
 */
const Machine: React.FC<{
  game: ArchiveItemSummary;
  picture: PictureSize | undefined;
}> = ({ game, picture }) => {
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = useState(true);
  const pausePlayer = useSetAtom(pausePlayerAtom);
  // The sound of the frame cannot be controlled from here, so the player makes room.
  useEffect(pausePlayer, [pausePlayer]);
  const boxRef = useRef<HTMLDivElement>(null);
  const fit = usePictureFit(boxRef, picture);
  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden">
      {isLoading && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-4"
          role="status"
        >
          <Spinner size="lg" />
          <p>{t('modals:emulator.loading')}</p>
        </div>
      )}
      <iframe
        src={`https://archive.org/embed/${encodeURIComponent(game.identifier)}`}
        title={t('modals:emulator.frame', { title: gameTitle(game.title) })}
        // Without these a frame gets no gamepad (Firefox, Safari) and stays silent.
        allow="autoplay; fullscreen; gamepad"
        allowFullScreen
        onLoad={() => setIsLoading(false)}
        style={fit}
        className={`absolute max-w-none border-0 ${fit ? '' : 'inset-0 h-full w-full'}`}
      />
    </div>
  );
};

interface WindowButton {
  id: string;
  label: string;
  Icon: LucideIcon;
  action: () => void;
  isShown: boolean;
  /** Only for a button that opens something. */
  isExpanded?: boolean;
  controls?: string;
}

const WindowButtons: React.FC<{ buttons: WindowButton[] }> = ({ buttons }) => (
  <>
    {buttons
      .filter(({ isShown }) => isShown)
      .map(({ id, label, Icon: ButtonIcon, action, isExpanded, controls }) => (
        <button
          key={id}
          type="button"
          onClick={action}
          title={label}
          aria-label={label}
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? controls : undefined}
          className={HEADER_BUTTON}
        >
          <ButtonIcon className="h-5 w-5" aria-hidden />
        </button>
      ))}
  </>
);

/** A phone has no Escape key, and in full screen the buttons of the window are out of sight. */
const LeaveFullscreen: React.FC = () => {
  const { t } = useLanguage();
  const label = t('modals:emulator.leaveFullscreen');
  return (
    <button
      type="button"
      onClick={() => void document.exitFullscreen()}
      title={label}
      aria-label={label}
      className={`absolute right-2 top-2 z-10 hidden bg-black/70 [@media(hover:none)]:[:fullscreen>&]:inline-flex ${LOOK}`}
    >
      <Minimize className="h-5 w-5" aria-hidden />
    </button>
  );
};

/** The buttons of the game window and what they change. */
const useGameWindow = (item: ArchiveItemSummary, isRunning: boolean) => {
  const { t } = useLanguage();
  const [restarts, setRestarts] = useState(0);
  const [isOriginalSize, setIsOriginalSize] = useState(false);
  const hasRoom = useMediaQuery(HAS_ROOM);
  const [isPanelWanted, setIsPanelWanted] = useState<boolean>();
  const isPanelOpen = isRunning && (isPanelWanted ?? hasRoom);
  const panelId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const setModal = useSetAtom(modalAtom);
  const picture = pictureSizeOf(item);

  const handleFullscreen = () => {
    if (stageRef.current) {
      enterFullscreen(stageRef.current).catch((error) => logger.error('Full screen failed', error));
    }
  };

  const buttons: WindowButton[] = [
    {
      id: 'keys',
      label: t(isPanelOpen ? 'gameCard:keys.hide' : 'gameCard:keys.show'),
      Icon: Keyboard,
      action: () => setIsPanelWanted(!isPanelOpen),
      isShown: isRunning,
      isExpanded: isPanelOpen,
      controls: panelId,
    },
    {
      id: 'details',
      label: t('modals:emulator.details'),
      Icon: Info,
      action: () => setModal({ type: 'itemDetail', item }),
      isShown: true,
    },
    {
      id: 'reset',
      label: t('modals:emulator.reset'),
      Icon: RotateCcw,
      action: () => setRestarts((count) => count + 1),
      isShown: isRunning,
    },
    {
      id: 'size',
      label: t(isOriginalSize ? 'modals:emulator.fitSize' : 'modals:emulator.originalSize'),
      Icon: Scaling,
      action: () => setIsOriginalSize((isOriginal) => !isOriginal),
      isShown: isRunning && !!picture,
    },
    {
      id: 'fullscreen',
      label: t('modals:emulator.fullscreen'),
      Icon: Maximize,
      action: handleFullscreen,
      // The iPhone has no full screen for parts of a page.
      isShown: isRunning && document.fullscreenEnabled,
    },
  ];

  return {
    stageRef,
    restarts,
    picture: isOriginalSize ? undefined : picture,
    buttons,
    isPanelOpen,
    panelId,
  };
};

export const EmulatorModal: React.FC<EmulatorModalProps> = ({ item, onClose }) => {
  const { t } = useLanguage();
  const creditOf = useGameCredit();
  const isTouchOnly = useMediaQuery(TOUCH_ONLY);
  const isNarrow = useMediaQuery(UPRIGHT_PHONE);
  const [hasAgreed, setHasAgreed] = useState(false);
  const rememberGame = useSetAtom(rememberGameAtom);
  const isRunning = hasAgreed || !isTouchOnly;
  const { stageRef, restarts, picture, buttons, isPanelOpen, panelId } = useGameWindow(
    item,
    isRunning,
  );

  useEffect(() => {
    if (isRunning) rememberGame(item);
  }, [isRunning, item, rememberGame]);

  return (
    <Modal
      title={gameTitle(item.title)}
      subtitle={creditOf(item)}
      onClose={onClose}
      size="full"
      tone="media"
      closeLabel={t('modals:emulator.close')}
      bodyClassName="flex flex-col"
      actions={isNarrow ? undefined : <WindowButtons buttons={buttons} />}
    >
      {isRunning ? (
        <>
          <div className="flex min-h-0 flex-1 flex-col landscape:flex-row">
            <div ref={stageRef} className="relative min-h-[160px] flex-1 bg-black">
              <Machine key={restarts} game={item} picture={picture} />
              <LeaveFullscreen />
            </div>
            {isPanelOpen && <GamePanel id={panelId} game={item} />}
          </div>
          <p className="hidden shrink-0 px-4 py-2 text-center text-sm text-white/80 [@media(hover:hover)_and_(min-height:480px)]:block">
            {t('modals:emulator.hint')}
          </p>
        </>
      ) : (
        <BeforeStart game={item} onStart={() => setHasAgreed(true)} />
      )}
      {isNarrow && (
        <div className="flex shrink-0 justify-around border-t border-white/20 p-1">
          <WindowButtons buttons={buttons} />
        </div>
      )}
    </Modal>
  );
};

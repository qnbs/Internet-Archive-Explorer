import { useAtom, useAtomValue, useSetAtom, useStore } from 'jotai';
import React, { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useCommandPaletteShortcut } from '@/hooks/useCommandPaletteShortcut';
import { useLanguage } from '@/hooks/useLanguage';
import { loadPart } from '@/utils/loadPart';
import { resolveToastMessage } from '@/utils/resolveToastMessage';
import { AppearanceManager } from './components/AppearanceManager';
import AudioPlayer from './components/audiothek/AudioPlayer';
import { DownloadManager } from './components/DownloadManager';
import { Header } from './components/Header';
import HubErrorBoundary from './components/HubErrorBoundary';
import InstallBanner from './components/InstallBanner';
import { ModalManager } from './components/ModalManager';
import { BottomBar } from './components/navigation/BottomBar';
import { PhoneMenu } from './components/navigation/PhoneMenu';
// Layout Components
import { SideNav } from './components/navigation/SideNav';
import { OfflineHubBanner } from './components/pwa/OfflineHubBanner';
import { PwaWorkerBridge } from './components/pwa/PwaWorkerBridge';
import { Spinner } from './components/Spinner';
import { ToastContainer } from './components/Toast';
import UpdateNotification from './components/UpdateNotification';
// Providers & Contexts
import { ToastProvider, useToast } from './contexts/ToastContext';
// Hooks
import { useModalUrlSync } from './hooks/useModalUrlSync';
import { useNavigation } from './hooks/useNavigation';
import { useUrlSync } from './hooks/useUrlSync';
import {
  activeViewAtom,
  deferredPromptAtom,
  isAppInstalledAtom,
  modalAtom,
  playlistAtom,
  profileReturnViewAtom,
  selectedProfileAtom,
  toastAtom,
  waitingWorkerAtom,
} from './store';
import type { BeforeInstallPromptEvent } from './store/pwa';
import type { ConfirmationOptions } from './types';

const ForYouView = lazy(() => loadPart(() => import('./pages/ForYouView')));
const ExplorerView = lazy(() => loadPart(() => import('./pages/ExplorerView')));
const LibraryView = lazy(() => loadPart(() => import('./pages/LibraryView')));
const ScriptoriumView = lazy(() => loadPart(() => import('./pages/ScriptoriumView')));
const RecRoomView = lazy(() => loadPart(() => import('./pages/RecRoomView')));
const VideothekView = lazy(() => loadPart(() => import('./pages/VideothekView')));
const AudiothekView = lazy(() => loadPart(() => import('./pages/AudiothekView')));
const ImagesHubView = lazy(() => loadPart(() => import('./pages/ImagesHubView')));
const UploaderHubView = lazy(() => loadPart(() => import('./pages/UploaderHubView')));
const UploaderDetailView = lazy(() => loadPart(() => import('./pages/UploaderDetailView')));
const SettingsView = lazy(() => loadPart(() => import('./pages/SettingsView')));
const HelpView = lazy(() => loadPart(() => import('./pages/HelpView')));
const StorytellerView = lazy(() => loadPart(() => import('./pages/StorytellerView')));
const MyArchiveView = lazy(() => loadPart(() => import('./pages/MyArchiveView')));
const AIArchiveView = lazy(() => loadPart(() => import('./pages/AIArchiveView')));
const WebArchiveView = lazy(() => loadPart(() => import('./pages/WebArchiveView')));

const PageSpinner: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div
      className="flex justify-center items-center h-full pt-20"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">{t('common:loading')}</span>
      <Spinner size="lg" />
    </div>
  );
};

// This component bridges the Jotai toastAtom to the ToastContext
const ToastBridge: React.FC = () => {
  const { addToast } = useToast();
  const { t } = useLanguage();
  const [toast, setToast] = useAtom(toastAtom);
  const store = useStore();

  useEffect(() => {
    if (toast && store.get(toastAtom) === toast) {
      const message = resolveToastMessage(toast, t);
      if (message) {
        addToast(message, toast.type, toast.duration);
      }
      setToast(null);
    }
  }, [toast, addToast, setToast, store, t]);

  return null;
};

const AppContent: React.FC = () => {
  const { t } = useLanguage();
  const [activeView] = useAtom(activeViewAtom);
  const setModal = useSetAtom(modalAtom);
  const selectedProfile = useAtomValue(selectedProfileAtom);
  const profileReturnView = useAtomValue(profileReturnViewAtom);
  const [deferredPrompt, setDeferredPrompt] = useAtom(deferredPromptAtom);
  const [isAppInstalled, setIsAppInstalled] = useAtom(isAppInstalledAtom);
  const [waitingWorker, setWaitingWorker] = useAtom(waitingWorkerAtom);
  const [playlist] = useAtom(playlistAtom);

  const { navigateTo, goBackFromProfile } = useNavigation();
  const [isPhoneMenuOpen, setIsPhoneMenuOpen] = useState(false);

  // Dynamically adjust main content padding to account for the persistent audio player
  const mainContentPadding = playlist.length > 0 ? 'pb-48 md:pb-32 lg:pb-20' : 'pb-24 md:pb-6';

  useEffect(() => {
    const loader = document.getElementById('app-loader');
    if (loader) {
      loader.style.transition = 'opacity 0.5s ease';
      loader.style.opacity = '0';
      loader.addEventListener('transitionend', () => loader.remove());
    }
  }, []);

  useUrlSync();
  useModalUrlSync();

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const viewParam = urlParams.get('view');

    if (viewParam === 'webArchive' && urlParams.has('url')) {
      const sharedUrl = urlParams.get('url');
      if (sharedUrl) {
        sessionStorage.setItem('sharedUrl', sharedUrl);
      }
    }

    // Check and keep PWA installation state in sync. Browsers do not fire an
    // uninstall event, so we re-evaluate whenever the tab becomes visible and
    // whenever the standalone display-mode changes.
    const checkStandalone = () => {
      setIsAppInstalled(window.matchMedia('(display-mode: standalone)').matches);
    };

    checkStandalone();

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsAppInstalled(
        'matches' in e && typeof e.matches === 'boolean'
          ? e.matches
          : (e as MediaQueryList).matches,
      );
    };

    if ('addEventListener' in mediaQuery) {
      mediaQuery.addEventListener('change', handleChange);
    } else {
      // Legacy Safari
      (mediaQuery as MediaQueryList).addListener(handleChange);
    }

    const handleVisibility = () => {
      if (!document.hidden) checkStandalone();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if ('removeEventListener' in mediaQuery) {
        mediaQuery.removeEventListener('change', handleChange);
      } else {
        (mediaQuery as MediaQueryList).removeListener(handleChange);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [setIsAppInstalled]);

  // Effect for PWA installation management
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsAppInstalled(false);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsAppInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [setDeferredPrompt, setIsAppInstalled]);

  // Effect for PWA update management
  useEffect(() => {
    const handleUpdateReady = () => {
      if (window.waitingServiceWorker) {
        setWaitingWorker(window.waitingServiceWorker);
      }
    };

    window.addEventListener('swUpdateReady', handleUpdateReady as EventListener);

    return () => {
      window.removeEventListener('swUpdateReady', handleUpdateReady as EventListener);
    };
  }, [setWaitingWorker]);

  // The new service worker is already in charge, so loading the page again is all it needs.
  const handleUpdate = () => window.location.reload();

  const openCommandPalette = useCallback(() => setModal({ type: 'commandPalette' }), [setModal]);
  useCommandPaletteShortcut(openCommandPalette);

  const showConfirmation = useCallback(
    (options: ConfirmationOptions) => {
      setModal({ type: 'confirmation', options });
    },
    [setModal],
  );

  const renderView = () => {
    switch (activeView) {
      case 'explore':
        return <ExplorerView />;
      case 'forYou':
        return <ForYouView />;
      case 'library':
        return <LibraryView />;
      case 'scriptorium':
        return <ScriptoriumView showConfirmation={showConfirmation} />;
      case 'recroom':
        return <RecRoomView />;
      case 'movies':
        return <VideothekView />;
      case 'audio':
        return <AudiothekView />;
      case 'image':
        return <ImagesHubView />;
      case 'uploaderHub':
        return <UploaderHubView />;
      case 'uploaderDetail':
        if (!selectedProfile) return <ExplorerView />;
        return (
          <UploaderDetailView
            profile={selectedProfile}
            onBack={goBackFromProfile}
            returnView={profileReturnView}
          />
        );
      case 'settings':
        return <SettingsView showConfirmation={showConfirmation} />;
      case 'help':
        return <HelpView />;
      case 'storyteller':
        return <StorytellerView />;
      case 'myArchive':
        return <MyArchiveView />;
      case 'aiArchive':
        return <AIArchiveView />;
      case 'webArchive':
        return <WebArchiveView />;
      default:
        return <ExplorerView />;
    }
  };

  // Set before the first paint, so that the room does not light up for a moment.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('game-room', activeView === 'recroom');
  }, [activeView]);

  return (
    <div className="md:pl-60">
      {/* Skip-link for keyboard / screen-reader users (WCAG 2.2 AA) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-accent-600 focus:text-white focus:rounded-md focus:shadow-lg focus:outline-none"
      >
        {t('common:skipToMain')}
      </a>
      <AppearanceManager />
      <SideNav activeView={activeView} onNavigate={navigateTo} />
      {isPhoneMenuOpen && (
        <PhoneMenu
          activeView={activeView}
          onNavigate={navigateTo}
          onClose={() => setIsPhoneMenuOpen(false)}
        />
      )}

      <Header
        onMenuClick={() => setIsPhoneMenuOpen(true)}
        onHomeClick={() => navigateTo('explore')}
        onOpenCommandPalette={openCommandPalette}
      />
      <main
        id="main-content"
        tabIndex={-1}
        className={`focus:outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board p-4 pt-3 sm:px-6 ${mainContentPadding}`}
      >
        <PwaWorkerBridge />
        <OfflineHubBanner />
        <HubErrorBoundary key={activeView}>
          <Suspense fallback={<PageSpinner />}>{renderView()}</Suspense>
        </HubErrorBoundary>
      </main>

      <Suspense fallback={null}>
        <InstallBanner deferredPrompt={deferredPrompt} isAppInstalled={isAppInstalled} />
        <UpdateNotification waitingWorker={waitingWorker} onUpdate={handleUpdate} />
        {playlist.length > 0 && <AudioPlayer />}
      </Suspense>
      <DownloadManager />
      <BottomBar activeView={activeView} onNavigate={navigateTo} />
      <ModalManager />
    </div>
  );
};

const App = () => (
  <ToastProvider>
    <ToastContainer />
    <ToastBridge />
    <AppContent />
  </ToastProvider>
);

export default App;

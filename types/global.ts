declare global {
  interface Window {
    waitingServiceWorker?: ServiceWorker;
    isAppShown?: boolean;
    MSStream?: unknown;
  }
}

export {};

(() => {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  const registrationScript =
    document.currentScript ?? document.querySelector('script[src$="/sw-register.js"]');
  if (!(registrationScript instanceof HTMLScriptElement) || !registrationScript.src) {
    return;
  }

  const scriptUrl = new URL(registrationScript.src);
  const appBase = scriptUrl.pathname.endsWith('/sw-register.js')
    ? scriptUrl.pathname.replace(/sw-register\.js$/, '')
    : '/';
  const appScope = new URL(appBase, window.location.origin).href;

  const { hostname } = window.location;
  const isDevLikeHost =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname.endsWith('.app.github.dev') ||
    hostname.endsWith('.vercel.app');

  if (isDevLikeHost) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        Promise.all(
          registrations
            .filter((registration) => registration.scope === appScope)
            .map((registration) => registration.unregister()),
        ),
      )
      .catch(() => {
        // no-op in development-like environments
      });
    return;
  }

  const workers = navigator.serviceWorker;
  const ownVersion = document.querySelector('meta[name="app-version"]')?.content;

  /** Workers before this one do not answer. Then nothing happens. */
  const ask = (worker) =>
    new Promise((resolve) => {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = ({ data }) => resolve(data);
      worker.postMessage({ type: 'WHICH_VERSION' }, [port2]);
    });

  /** The worker already has the new version, so loading the page again is all it takes. */
  const announceNewVersion = async () => {
    const worker = workers.controller;
    if (!worker || (await ask(worker)) === ownVersion) return;
    window.waitingServiceWorker = worker;
    window.dispatchEvent(new CustomEvent('swUpdateReady'));
  };

  const HOUR_MS = 60 * 60 * 1000;
  let lookedAt = Date.now();
  /** Some tabs stay open for days, and the browser itself only looks when a page loads. */
  const lookForNewVersion = (registration) => {
    if (document.visibilityState !== 'visible' || Date.now() - lookedAt < HOUR_MS) return;
    lookedAt = Date.now();
    registration.update().catch(() => undefined);
  };

  const register = async () => {
    const registration = await workers.register(`${appBase}sw.js`, {
      scope: appBase,
      updateViaCache: 'none',
    });
    document.addEventListener('visibilitychange', () => lookForNewVersion(registration));
    workers.controller?.postMessage({ type: 'PAGE_IS_THERE' });
    // Without a connection the worker that is there can still be newer than this page, if the page
    // came out of the browser's own cache.
    await registration.update().catch(() => undefined);
    if (!registration.installing && !registration.waiting) await announceNewVersion();
  };

  workers.addEventListener('message', ({ data, ports }) => {
    if (data?.type !== 'WHAT_DO_YOU_RUN') return;
    ports[0]?.postMessage({ version: ownVersion, language: document.documentElement.lang });
  });
  workers.addEventListener('controllerchange', announceNewVersion);

  /** Then the language is known as well. An app that does not start still gets a new version. */
  const appShown = new Promise((resolve) => {
    if (window.isAppShown) resolve();
    window.addEventListener('appShown', resolve, { once: true });
    setTimeout(resolve, 15_000);
  });
  const pageLoaded = new Promise((resolve) => {
    if (document.readyState === 'complete') resolve();
    window.addEventListener('load', resolve, { once: true });
  });
  /** The first visit has the connection for itself. After that the rest of the app is loaded. */
  const quietMoment = () =>
    new Promise((resolve) => {
      if (window.requestIdleCallback) requestIdleCallback(resolve, { timeout: 3000 });
      else setTimeout(resolve, 1);
    });

  Promise.all([appShown, pageLoaded])
    .then(quietMoment)
    .then(register)
    .catch(() => {
      // Without a connection, or without permission, the app works as before.
    });
})();

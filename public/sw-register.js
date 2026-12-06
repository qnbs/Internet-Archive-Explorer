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

  navigator.serviceWorker
    .register(`${appBase}sw.js`, { scope: appBase, updateViaCache: 'none' })
    .then((reg) => {
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) {
          return;
        }

        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            window.waitingServiceWorker = newWorker;
            window.dispatchEvent(new CustomEvent('swUpdateReady'));
          }
        });
      });
    })
    .catch(() => {
      // no-op in production
    });
})();

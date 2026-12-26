// Match the current cache families in public/sw.js and the original single-cache releases.
const APP_CACHE_NAME =
  /^(?:ia-explorer-(?:shell|api|images|static)|internet-archive-explorer)-v\d+$/;

async function unregisterAppWorker() {
  if (!('serviceWorker' in navigator)) return;
  const appScope = new URL(import.meta.env.BASE_URL, window.location.origin).href;
  const registrations = await navigator.serviceWorker.getRegistrations();
  await registrations.find(({ scope }) => scope === appScope)?.unregister();
}

async function clearAppCaches() {
  if (!('caches' in window)) return;
  const cacheNames = await window.caches.keys();
  await Promise.all(
    cacheNames.filter((name) => APP_CACHE_NAME.test(name)).map((name) => caches.delete(name)),
  );
}

export async function resetAppOfflineCache() {
  try {
    await unregisterAppWorker();
  } finally {
    await clearAppCaches();
  }
}

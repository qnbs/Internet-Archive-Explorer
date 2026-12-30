import { expect, test } from '@playwright/test';
import { mockArchive, seedStorage } from './support/archiveFixtures';

test.use({ serviceWorkers: 'block' });

test('resetting the app preserves caches and registrations of other apps on the same origin', async ({
  page,
}) => {
  if (!process.env.CI) test.setTimeout(240_000);
  await seedStorage(page);
  await mockArchive(page);
  await page.goto('./?view=settings');
  await page.getByRole('button', { name: 'Daten und App' }).click();
  await page.evaluate(async () => {
    await caches.open('ia-explorer-shell-v1');
    await caches.open('ia-explorer-app-0a1b2c3d4e');
    await caches.open('internet-archive-explorer-v5');
    await caches.open('ia-explorer-sibling-v1');
    const siblingCache = await caches.open('sibling-app-cache');
    await siblingCache.put('/sibling-offline.html', new Response('Sibling offline page'));

    function registration(scope: string, marker: string) {
      return {
        scope,
        unregister: async () => {
          sessionStorage.setItem(marker, 'unregistered');
          return true;
        },
      };
    }

    const app = registration(location.origin + location.pathname, 'app-worker');
    const sibling = registration(
      new URL(location.pathname === '/' ? '/other-app/' : '/', location.origin).href,
      'sibling-worker',
    );
    // getRegistration can return a wider-scope worker if this app is not registered.
    Object.defineProperties(navigator.serviceWorker, {
      getRegistration: { value: async () => sibling },
      getRegistrations: { value: async () => [sibling, app] },
    });
  });

  const reset = 'Neu laden';
  await page.getByRole('button', { name: reset, exact: true }).click();
  const reloaded = page.waitForEvent('load');
  await page.getByRole('dialog').getByRole('button', { name: reset, exact: true }).click();
  await reloaded;

  expect(
    await page.evaluate(async () => {
      const siblingResponse = await caches.match('/sibling-offline.html');
      return {
        appCache: await caches.has('ia-explorer-shell-v1'),
        versionCache: await caches.has('ia-explorer-app-0a1b2c3d4e'),
        legacyAppCache: await caches.has('internet-archive-explorer-v5'),
        similarForeignCache: await caches.has('ia-explorer-sibling-v1'),
        siblingContent: await siblingResponse?.text(),
        appWorker: sessionStorage.getItem('app-worker'),
        siblingWorker: sessionStorage.getItem('sibling-worker'),
      };
    }),
  ).toEqual({
    appCache: false,
    versionCache: false,
    legacyAppCache: false,
    similarForeignCache: true,
    siblingContent: 'Sibling offline page',
    appWorker: 'unregistered',
    siblingWorker: null,
  });
});

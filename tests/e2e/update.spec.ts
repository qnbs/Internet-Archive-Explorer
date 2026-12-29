import { expect, type Page, test } from '@playwright/test';
import { mockArchive, seedStorage } from './support/archiveFixtures';

const FILMS_FILE = /\/assets\/VideothekView-[^/]+\.js$/;

/** Publishing a new version removes the old files, while the app is still open somewhere. */
const removeFilmsFile = async (page: Page, { forever }: { forever: boolean }) => {
  const seen = { requests: 0 };
  await page.route(FILMS_FILE, (route) => {
    seen.requests += 1;
    return forever || seen.requests === 1 ? route.fulfill({ status: 404 }) : route.continue();
  });
  return seen;
};

const openFilms = (page: Page) =>
  page.getByRole('navigation').getByRole('button', { name: 'Filme' }).first().click();

/** The home view has a heading of its own, so wait for the address as well. */
const expectFilms = async (page: Page) => {
  await expect(page).toHaveURL(/view=movies/);
  await expect(page.locator('#main-content').getByRole('heading').first()).toBeAttached();
  await expect(page.locator('#main-content').getByRole('alert')).toHaveCount(0);
};

test.beforeEach(async ({ page }) => {
  await mockArchive(page);
  await seedStorage(page);
  await page.goto('./');
  await expect(page.getByRole('navigation').first()).toBeVisible();
});

test('an open app gets the new version by itself when an old file is gone', async ({ page }) => {
  await removeFilmsFile(page, { forever: false });
  await openFilms(page);
  await expectFilms(page);
});

test('a file that stays missing leads to a message, and trying again works', async ({ page }) => {
  const seen = await removeFilmsFile(page, { forever: true });
  await openFilms(page);
  const retry = page.getByRole('alert').getByRole('button');
  await expect(retry).toBeVisible();
  // One reload, not an endless circle of them.
  await page.waitForTimeout(1500);
  expect(seen.requests).toBeLessThanOrEqual(2);

  await page.unroute(FILMS_FILE);
  await retry.click();
  await expectFilms(page);
});

test('the button of the update notice loads the new version', async ({ page }) => {
  await page.evaluate(() => {
    // The new service worker activates itself while it is installed, so it needs no message.
    Object.assign(window, { waitingServiceWorker: {} });
    window.dispatchEvent(new CustomEvent('swUpdateReady'));
  });
  const reloaded = page.waitForEvent('load');
  const notice = page.getByRole('status').filter({ hasText: /^(Neue Version|New version)/ });
  await notice.getByRole('button').first().click();
  await reloaded;
  await expect(notice).toHaveCount(0);
});

import { expect, type Locator, type Page, test } from '@playwright/test';
import { fixtureSummary, mockArchive, seededStorage, seedStorage } from './support/archiveFixtures';

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 320, height: 640 },
  { width: 844, height: 390 },
  { width: 1280, height: 720 },
];

const track = {
  ...fixtureSummary('fixture-audio'),
  playableUrl: 'https://archive.org/download/fixture-audio/track.mp3',
};

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Not visible');
  return box;
};

const overlap = async (one: Locator, other: Locator) => {
  const [a, b] = [await boxOf(one), await boxOf(other)];
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
};

/** Saves the first find, or takes it out again. Either way a notice says so. */
const showNotice = async (page: Page) => {
  await page
    .getByRole('button', { name: /merken$/ })
    .first()
    .click();
  const notice = page.getByRole('status').filter({ hasText: /Bibliothek/ });
  await expect(notice).toBeVisible();
  await expect(notice).toBeInViewport({ ratio: 1 });
  return notice;
};

const open = async (page: Page, storage: Record<string, unknown> = {}) => {
  await mockArchive(page);
  await seedStorage(page, { ...seededStorage, 'app-library-items-v2': {}, ...storage });
  await page.goto('./?q=moon');
};

test('a notice covers neither the search, nor the heading, nor the menu', async ({ page }) => {
  await open(page);
  for (const viewport of VIEWPORTS) {
    await test.step(`${viewport.width}x${viewport.height}`, async () => {
      await page.setViewportSize(viewport);
      const notice = await showNotice(page);
      const menu = page.getByRole('navigation').filter({ visible: true }).first();
      for (const other of [
        page.getByRole('searchbox').first(),
        page.getByRole('heading').first(),
        menu,
      ]) {
        expect(await overlap(notice, other)).toBe(false);
      }
      await notice.getByRole('button').click();
      await expect(notice).toBeHidden();
    });
  }
});

test('a notice stays above the player', async ({ page }) => {
  await open(page, { 'audio-playlist': [track], 'audio-current-index': 0 });
  const player = page.getByRole('region', { name: 'Aktuelle Wiedergabe' });
  for (const viewport of VIEWPORTS) {
    await test.step(`${viewport.width}x${viewport.height}`, async () => {
      await page.setViewportSize(viewport);
      await expect(player).toBeVisible();
      const notice = await showNotice(page);
      expect(await overlap(notice, player)).toBe(false);
      await notice.getByRole('button').click();
      await expect(notice).toBeHidden();
    });
  }
});

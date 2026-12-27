import { expect, type Page, test } from '@playwright/test';
import {
  fixtureMetadata,
  fixtureSummary,
  LONG_TITLE,
  mockArchive,
  seedStorage,
} from './support/archiveFixtures';

async function mockBookRoutes(page: Page) {
  await page.route('https://archive.org/advancedsearch.php**', (route) =>
    route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({
        response: { numFound: 1, start: 0, docs: [fixtureSummary('fixture-text')] },
      }),
    }),
  );

  await page.route('https://archive.org/metadata/fixture-text', (route) =>
    route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(fixtureMetadata('fixture-text')),
    }),
  );
}

test('books: opens daily pick and reader with archive.org fallback while keeping Scriptorium independent', async ({
  page,
}) => {
  await seedStorage(page, { 'app-language': 'de' });
  await mockArchive(page);
  await mockBookRoutes(page);

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./?view=books');

  await expect(page.getByRole('region', { name: 'Buch des Tages' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Weltliteratur' })).toBeVisible();

  await page.getByRole('button', { name: 'Öffnen' }).click();
  const detailDialog = page.getByRole('dialog');
  await expect(detailDialog).toBeVisible();

  await detailDialog.getByRole('button', { name: 'Lesen' }).click();
  const readerFrame = page.locator(`iframe[title="Buchansicht: ${LONG_TITLE}"]`);
  await expect(readerFrame).toBeVisible();
  const originalLink = page.getByRole('link', { name: 'Auf archive.org öffnen' });
  await expect(originalLink).toHaveAttribute('href', 'https://archive.org/details/fixture-text');

  await page.keyboard.press('Escape');
  await expect(readerFrame).toBeHidden();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('region', { name: 'Buch des Tages' })).toBeVisible();

  const storedWorksets = await page.evaluate(() => localStorage.getItem('scriptorium-worksets-v2'));
  expect(storedWorksets).toBeNull();
});

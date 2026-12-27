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

test('books: opens daily pick, filters and resets, reads with fallback, and hands off explicitly to Scriptorium', async ({
  page,
}) => {
  await seedStorage(page, { 'app-language': 'de' });
  await mockArchive(page);
  await mockBookRoutes(page);

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./?view=books');

  await expect(page.getByRole('region', { name: 'Buch des Tages' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Weltliteratur' })).toBeVisible();

  // Scoped Books filter + reset returns to shelves
  await page.getByLabel('Sprache').selectOption('German');
  await expect(page.getByRole('region', { name: 'Gefilterte Bücher' })).toBeVisible();
  await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
  await expect(page.getByRole('region', { name: 'Buch des Tages' })).toBeVisible();

  // Open detail, launch BookReaderModal, check archive.org fallback, and close via Escape
  await page.getByRole('button', { name: 'Öffnen' }).click();
  const detailDialog = page.getByRole('dialog');
  await expect(detailDialog).toBeVisible();

  await detailDialog.getByRole('button', { name: 'Lesen' }).click();
  const readerFrame = page.locator(`iframe[title="Buchansicht: ${LONG_TITLE}"]`);
  await expect(readerFrame).toBeVisible();
  const originalLink = page.getByRole('link', { name: 'Auf archive.org öffnen' });
  await expect(originalLink).toHaveAttribute('href', 'https://archive.org/details/fixture-text');

  // Opening Books and reading must still never auto-create a workset
  const beforeHandoff = await page.evaluate(() => localStorage.getItem('scriptorium-worksets-v2'));
  expect(beforeHandoff).toBeNull();

  // Escape closes the reader cleanly
  await page.keyboard.press('Escape');
  await expect(readerFrame).toBeHidden();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('region', { name: 'Buch des Tages' })).toBeVisible();

  // Explicit "Add to Scriptorium" handoff from item detail
  await page.getByRole('button', { name: 'Öffnen' }).click();
  const handoffTrigger = page.getByRole('dialog').getByRole('button', { name: 'Ins Scriptorium' });
  await handoffTrigger.click();

  const handoffDialog = page.getByRole('dialog');
  await expect(handoffDialog).toBeVisible();
  await handoffDialog.getByLabel('Name des neuen Worksets').fill('Klassiker');
  await handoffDialog.getByRole('button', { name: 'Zum Workset hinzufügen' }).click();
  await expect(handoffDialog.getByText('Zum Workset „Klassiker“ hinzugefügt.')).toBeVisible();

  // Open independently in Scriptorium and verify persistence after reload
  await handoffDialog.getByRole('button', { name: 'Im Scriptorium öffnen' }).click();
  await expect(page.getByText('Klassiker')).toBeVisible();
  await expect(page.getByText(LONG_TITLE).first()).toBeVisible();

  await page.reload();
  await expect(page.getByText('Klassiker')).toBeVisible();
  await expect(page.getByText(LONG_TITLE).first()).toBeVisible();
});

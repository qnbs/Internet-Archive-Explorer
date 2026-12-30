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
  await page.getByRole('button', { name: 'Sprache', exact: true }).click();
  const picker = page.getByRole('dialog', { name: 'Sprache' });
  await expect(picker.getByRole('searchbox')).not.toBeFocused();
  await picker.getByRole('searchbox').fill('deu');
  await picker.getByRole('button', { name: 'Deutsch', exact: true }).click();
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
  await expect(page.getByRole('heading', { name: 'Klassiker' })).toBeVisible();
  await expect(page.getByText(LONG_TITLE).first()).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Klassiker' })).toBeVisible();
  await expect(page.getByText(LONG_TITLE).first()).toBeVisible();
});

const LENDING_SINGLE_OL = {
  identifier: 'lending-book-single-ol',
  title: 'Lending Monograph with Single Edition',
  creator: ['M. Archiv'],
  publicdate: '2021-03-01T00:00:00Z',
  mediatype: 'texts',
  collection: ['inlibrary', 'internetarchivebooks'],
  'access-restricted-item': 'true',
};

const LENDING_MULTI_OL = {
  identifier: 'lending-book-multi-ol',
  title: 'Lending Anthology with Ambiguous Editions',
  creator: ['K. Editor'],
  publicdate: '2021-04-01T00:00:00Z',
  mediatype: 'texts',
  collection: ['inlibrary'],
  'access-restricted-item': 'true',
};

async function mockLendingRoutes(page: Page) {
  const queries: string[] = [];
  const corsRequests: string[] = [];

  await page.route('https://archive.org/advancedsearch.php**', (route) => {
    const q = new URL(route.request().url()).searchParams.get('q') ?? '';
    queries.push(q);
    const docs = q.includes('collection:inlibrary')
      ? [LENDING_SINGLE_OL, LENDING_MULTI_OL]
      : [fixtureSummary('fixture-text')];
    return route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ response: { numFound: docs.length, start: 0, docs } }),
    });
  });

  await page.route('https://archive.org/metadata/lending-book-single-ol', (route) =>
    route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({
        metadata: {
          ...LENDING_SINGLE_OL,
          openlibrary_edition: 'OL987654M',
          description: 'Restricted book description',
        },
        files: [
          {
            name: 'lending_encrypted.pdf',
            source: 'derivative',
            format: 'LCP Encrypted PDF',
            size: '500',
          },
          {
            name: 'lending_djvu.txt',
            source: 'derivative',
            format: 'DjVuTXT',
            size: '300',
            private: 'true',
          },
        ],
      }),
    }),
  );

  await page.route('https://archive.org/metadata/lending-book-multi-ol', (route) =>
    route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({
        metadata: {
          ...LENDING_MULTI_OL,
          openlibrary_edition: ['OL111M', 'OL222M'],
          description: 'Ambiguous edition description',
        },
        files: [{ name: 'multi.lcpl', source: 'derivative', format: 'LCP License', size: '120' }],
      }),
    }),
  );

  await page.route('https://archive.org/cors/**', (route) => {
    const url = route.request().url();
    // Covers are for everybody. The text of a locked book is not.
    if (!url.endsWith('/__ia_thumb.jpg')) corsRequests.push(url);
    return route.fulfill({
      status: 200,
      contentType: 'text/plain',
      headers: { 'access-control-allow-origin': '*' },
      body: 'Public OCR text',
    });
  });

  return { queries, corsRequests };
}

test('books lending: filters inlibrary, validates single OL edition, blocks restricted files/AI, and persists Scriptorium reference (#143)', async ({
  page,
}) => {
  await seedStorage(page, { 'app-language': 'de' });
  await mockArchive(page);
  const { queries, corsRequests } = await mockLendingRoutes(page);

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./?view=books');
  await expect(
    page.getByRole('link', { name: 'Meine Ausleihen bei Open Library' }),
  ).toHaveAttribute('href', 'https://openlibrary.org/account/loans');
  await expect(page.getByRole('link', { name: 'Offizielle Ausleihhilfe' })).toHaveAttribute(
    'href',
    'https://help.archive.org/help/borrowing-from-the-lending-library/',
  );

  const lendingCheckbox = page.getByLabel('Nur im Leihkatalog suchen');
  await expect(lendingCheckbox).not.toBeChecked();
  await lendingCheckbox.check();
  await expect(page.getByText(LENDING_SINGLE_OL.title)).toBeVisible();
  expect(
    queries.some(
      (q) => q === 'mediatype:texts AND collection:inlibrary' && !q.includes('gutenberg'),
    ),
  ).toBe(true);

  await page.getByText(LENDING_SINGLE_OL.title).first().click();
  const detailDialog = page.getByRole('dialog');
  await expect(
    detailDialog.getByRole('link', { name: 'Ausleihe auf archive.org prüfen' }),
  ).toHaveAttribute('href', 'https://archive.org/details/lending-book-single-ol');
  await expect(
    detailDialog.getByRole('link', { name: 'Ausgabe bei Open Library' }),
  ).toHaveAttribute('href', 'https://openlibrary.org/books/OL987654M');
  await expect(detailDialog.getByRole('button', { name: 'Vorschau öffnen' })).toBeVisible();

  await detailDialog.getByRole('tab', { name: 'KI-Analyse' }).click();
  await expect(detailDialog.getByText(/Explorer lädt keinen gesperrten Volltext/)).toBeVisible();
  expect(corsRequests).toHaveLength(0);

  await detailDialog.getByRole('tab', { name: 'Dateien' }).click();
  await expect(detailDialog.getByText('lending_encrypted.pdf')).toBeVisible();
  await expect(detailDialog.locator('a[href*="/download/"]')).toHaveCount(0);

  await detailDialog.getByRole('button', { name: 'Ins Scriptorium' }).click();
  const handoffDialog = page.getByRole('dialog');
  await handoffDialog.getByLabel('Name des neuen Worksets').fill('Leihreferenzen');
  await handoffDialog.getByRole('button', { name: 'Zum Workset hinzufügen' }).click();
  await handoffDialog.getByRole('button', { name: 'Im Scriptorium öffnen' }).click();

  await expect(page.getByText('Nur ausleihbar')).toBeVisible();
  expect(corsRequests).toHaveLength(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Leihreferenzen' })).toBeVisible();
});

test('books lending: omits ambiguous OL editions and hides lending panel on non-books (#143)', async ({
  page,
}) => {
  await seedStorage(page, { 'app-language': 'de' });
  await mockArchive(page);
  await mockLendingRoutes(page);

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./?view=books');
  await page.getByLabel('Nur im Leihkatalog suchen').check();
  await page.getByText(LENDING_MULTI_OL.title).first().click();

  const multiDialog = page.getByRole('dialog');
  await expect(
    multiDialog.getByRole('link', { name: 'Ausleihe auf archive.org prüfen' }),
  ).toBeVisible();
  await expect(multiDialog.getByRole('link', { name: 'Ausgabe bei Open Library' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.goto('./?modal=itemDetail&id=fixture-movie');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Ausleihe & offizielle Ausgabe' })).toHaveCount(0);
});

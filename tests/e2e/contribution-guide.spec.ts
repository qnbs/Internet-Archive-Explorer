import { expect, test } from '@playwright/test';
import { mockArchive, seedStorage } from './support/archiveFixtures';

test.beforeEach(async ({ page }) => {
  await seedStorage(page, { 'app-language': 'de' });
  await mockArchive(page);
});

test('the directory only samples a collection after an explicit action', async ({ page }) => {
  const calls: string[] = [];
  await page.route('https://archive.org/advancedsearch.php**', (route) => {
    const q = new URL(route.request().url()).searchParams.get('q') ?? '';
    calls.push(q);
    const docs = ['one', 'one', 'two'].map((uploader, index) => ({
      uploader,
      identifier: `source-${index}`,
      mediatype: 'image',
      title: `Object ${index}`,
      publicdate: '2020-01-01',
    }));
    return route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { response: { start: 0, numFound: docs.length, docs } },
    });
  });
  await page.goto('./?view=uploaderHub');
  const guide = page.getByRole('region', { name: 'Wer lädt hier hoch?' });
  await guide.getByRole('button', { name: 'Sammlung', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^NASA ·/ })
    .click();
  expect(calls.filter((q) => q.includes('collection:"nasa"'))).toHaveLength(0);
  await guide.getByRole('button', { name: 'Beiträge anzeigen' }).click();
  await expect(guide.getByRole('button', { name: /weitere Beiträge zeigen/ })).toHaveCount(2);
  await guide.getByRole('button', { name: /Wer „Object 0“/ }).click();
  await expect.poll(() => calls.includes('uploader:("one")')).toBe(true);
  await guide.getByRole('button', { name: 'Sammlung', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Project Gutenberg ·/ })
    .click();
  await expect(guide.getByRole('button', { name: /weitere Beiträge zeigen/ })).toHaveCount(0);
});

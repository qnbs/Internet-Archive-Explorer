import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { fixtureMetadata, mockArchive, seedStorage } from './support/archiveFixtures';

test('files: retry offers the original bytes and basename once', async ({ page }) => {
  await seedStorage(page);
  await mockArchive(page);
  const bytes = Buffer.alloc(200000, 42);
  const name = fixtureMetadata('fixture-audio').files[0].name;
  let requests = 0;
  await page.route('https://archive.org/cors/fixture-audio/' + name, (route) =>
    route.fulfill({
      status: ++requests === 1 ? 404 : 200,
      headers: { 'access-control-allow-origin': '*' },
      body: bytes,
    }),
  );
  await page.goto('./');
  await page
    .getByRole('button', { name: /^Audio A very long/ })
    .first()
    .click();
  await page.getByRole('tab', { name: /Dateien/ }).click();
  const file = page.getByRole('button', { name: /scan-001/ });
  await file.press('Enter', { timeout: 5000 });
  const panel = page.getByRole('dialog', { name: 'Downloads' });
  await expect(panel.getByRole('listitem')).toHaveCount(1);
  await expect(panel.getByText(name)).toBeVisible();
  const offered = page.waitForEvent('download');
  await panel.getByRole('button', { name: /Erneut versuchen/ }).press('Enter');
  const download = await offered;
  expect(download.suggestedFilename()).toBe(name);
  expect((await readFile(await download.path())).equals(bytes)).toBe(true);
  await expect(panel.getByText('An den Browser übergeben')).toBeVisible();
  expect(requests).toBe(2);
  await page.keyboard.press('Escape');
  await expect(file).toBeFocused();
});

test('files: cancelling an active download keeps a retryable cancelled row', async ({ page }) => {
  await seedStorage(page);
  await mockArchive(page);
  const bytes = Buffer.alloc(200000, 7);
  const name = fixtureMetadata('fixture-audio').files[0].name;
  let requests = 0;
  let releaseFirst!: () => void;
  const firstPending = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });
  await page.route('https://archive.org/cors/fixture-audio/' + name, async (route) => {
    requests += 1;
    if (requests === 1) {
      await firstPending;
      await route.abort();
      return;
    }
    await route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*' },
      body: bytes,
    });
  });

  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('./?modal=itemDetail&id=fixture-audio');
  await page.getByRole('tab', { name: /Dateien/ }).click();
  await page.getByRole('button', { name: /scan-001/ }).click();

  const panel = page.getByRole('dialog', { name: 'Downloads' });
  await expect(panel.getByRole('progressbar')).toBeVisible();
  await panel.getByRole('button', { name: /Abbrechen/ }).click();
  releaseFirst();

  await expect(panel.getByText('Abgebrochen')).toBeVisible();
  const offered = page.waitForEvent('download');
  await panel.getByRole('button', { name: /Erneut versuchen/ }).click();
  const download = await offered;
  expect((await readFile(await download.path())).equals(bytes)).toBe(true);
  await expect(panel.getByText('An den Browser übergeben')).toBeVisible();
});

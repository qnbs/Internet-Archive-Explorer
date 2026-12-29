import { expect, test } from '@playwright/test';
import { mockArchive, seedStorage } from './support/archiveFixtures';

test('reference', async ({ browser }) => {
  test.setTimeout(600000);
  for (const lang of ['de', 'en'])
    for (const theme of ['light', 'dark', 'sepia']) {
      const page = await browser.newPage({ reducedMotion: 'reduce' });
      await mockArchive(page);
      await page.route(/services\/img|__ia_thumb|image.php/, (r) => r.fulfill({ status: 404 }));
      await seedStorage(page, { 'app-language': lang, 'app-theme': theme });
      await page.goto('http://127.0.0.1:4173/Internet-Archive-Explorer/');
      await page
        .getByRole('button', { name: /^Audio A very long/ })
        .first()
        .click();
      await page.getByRole('tab', { name: /Dateien|Files/ }).click({ timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);
      for (const [width, height] of [
        [390, 844],
        [390, 664],
        [844, 390],
        [1280, 720],
      ]) {
        await page.setViewportSize({ width, height });
        const target = page.getByText(/^scan-001/).first();
        await target.scrollIntoViewIfNeeded();
        const path = '/tmp/iae-astra.1EEKxs/' + lang + '-' + theme + '-' + width + 'x' + height;
        await page.screenshot({ path: path + '-' + process.env.SHOT + '.png' });
        if (process.env.SHOT === 'after') {
          await target.click();
          const panel = page.getByRole('dialog', { name: 'Downloads' });
          await expect(
            panel.getByRole('button', { name: /Erneut versuchen|Try again/ }),
          ).toBeVisible();
          await page.screenshot({ path: path + '-error.png' });
          await page.keyboard.press('Escape');
          await expect(panel).toBeHidden();
        }
      }
      await page.close();
    }
});

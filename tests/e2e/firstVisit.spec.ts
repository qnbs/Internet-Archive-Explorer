import { readFileSync } from 'node:fs';
import { brotliCompressSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { mockArchive } from './support/archiveFixtures';

// The service worker loads more in the background. Nobody waits for that.
test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });

const { firstVisitKB } = JSON.parse(readFileSync('.github/bundle-budgets.json', 'utf8')) as {
  firstVisitKB: number;
};

test('the first visit to the start page stays within its budget', async ({ page, baseURL }) => {
  test.skip(!process.env.CI, 'The development server sends the code unbundled.');
  const sizes = new Map<string, Promise<number>>();
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.origin !== new URL(baseURL ?? '').origin || !response.ok()) return;
    const size = response.body().then((body) => {
      // Fonts and pictures are packed already.
      const isPacked = /\.(woff2|png|webp|avif|jpg)$/.test(url.pathname);
      return isPacked ? body.length : brotliCompressSync(body).length;
    });
    sizes.set(url.pathname, size);
  });
  await mockArchive(page);
  await page.goto('./');
  await expect(page.getByRole('article').first()).toBeVisible();
  await page.waitForLoadState('networkidle');

  const files = await Promise.all(
    [...sizes].map(async ([file, size]) => ({ file, kB: (await size) / 1024 })),
  );
  const total = files.reduce((sum, { kB }) => sum + kB, 0);
  const largest = files.sort((a, b) => b.kB - a.kB).slice(0, 12);
  const report = largest.map(({ file, kB }) => `${kB.toFixed(1)} KB ${file}`).join('\n');
  console.log(`First visit: ${total.toFixed(1)} KB in ${files.length} files\n${report}`);
  expect(total, report).toBeLessThanOrEqual(firstVisitKB);
});

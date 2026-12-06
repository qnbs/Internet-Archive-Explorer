/**
 * Capture deterministic PWA manifest screenshots from a production preview build.
 * Requires: pnpm run build (with matching VITE_BASE_PATH), Playwright Chromium.
 *
 * Usage: VITE_BASE_PATH=/Internet-Archive-Explorer/ pnpm run capture:pwa-screenshots
 */

import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function normalizeBasePath(raw) {
  const value = (raw ?? '').trim();
  if (!value) return '/Internet-Archive-Explorer/';
  const withLeadingSlash = value.startsWith('/') ? value : `/${value}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

const basePath = normalizeBasePath(process.env.VITE_BASE_PATH);
const previewOrigin = 'http://127.0.0.1:4173';
const baseURL = `${previewOrigin}${basePath}`;

const shotsDir = join(root, 'public/screenshots');
const iconsDir = join(root, 'public/icons');
mkdirSync(shotsDir, { recursive: true });
mkdirSync(iconsDir, { recursive: true });

const ICON_CAPTURES = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
];

const SCREENSHOT_ITEMS = [
  {
    identifier: 'iae-synthetic-film',
    title: 'Synthetic Preview: Sample Film',
    creator: 'Project demo fixture',
    publicdate: '2024-01-01',
    mediatype: 'movies',
    downloads: 12400,
    week: 840,
    avg_rating: 4.8,
    'access-restricted-item': 'false',
  },
  {
    identifier: 'iae-synthetic-book',
    title: 'Synthetic Preview: Field Notes',
    creator: 'Project demo fixture',
    publicdate: '2023-06-15',
    mediatype: 'texts',
    downloads: 8600,
    week: 520,
    avg_rating: 4.6,
    'access-restricted-item': 'false',
  },
  {
    identifier: 'iae-synthetic-audio',
    title: 'Synthetic Preview: Sound Study',
    creator: 'Project demo fixture',
    publicdate: '2022-09-10',
    mediatype: 'audio',
    downloads: 5100,
    week: 310,
    avg_rating: 4.5,
    'access-restricted-item': 'false',
  },
  {
    identifier: 'iae-synthetic-image',
    title: 'Synthetic Preview: Color Study',
    creator: 'Project demo fixture',
    publicdate: '2021-04-20',
    mediatype: 'image',
    downloads: 3200,
    week: 190,
    avg_rating: 4.4,
    'access-restricted-item': 'false',
  },
  {
    identifier: 'iae-synthetic-software',
    title: 'Synthetic Preview: Small Tools',
    creator: 'Project demo fixture',
    publicdate: '2020-12-05',
    mediatype: 'software',
    downloads: 1700,
    week: 95,
    avg_rating: 4.2,
    'access-restricted-item': 'false',
  },
];

const SCREENSHOT_LIBRARY_ITEMS = Object.fromEntries(
  SCREENSHOT_ITEMS.slice(0, 3).map((item, index) => [
    item.identifier,
    {
      ...item,
      notes: '',
      tags: [],
      addedAt: Date.UTC(2024, 0, index + 1),
      collections: [],
    },
  ]),
);

const SCREENSHOT_COLLECTIONS = [
  {
    id: 'pwa-synthetic-preview',
    name: 'Synthetic Preview',
    itemIdentifiers: SCREENSHOT_ITEMS.slice(0, 3).map((item) => item.identifier),
  },
];

const MEDIA_COLORS = {
  audio: ['#312e81', '#c4b5fd'],
  image: ['#14532d', '#86efac'],
  movies: ['#164e63', '#67e8f9'],
  software: ['#713f12', '#fcd34d'],
  texts: ['#4c1d95', '#ddd6fe'],
};

function createSyntheticThumbnail(identifier) {
  const item = SCREENSHOT_ITEMS.find((candidate) => candidate.identifier === identifier);
  if (!item) return null;

  const [background, accent] = MEDIA_COLORS[item.mediatype] ?? ['#164e63', '#67e8f9'];
  const label = item.mediatype.toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${background}"/><stop offset="1" stop-color="#111827"/></linearGradient></defs><rect width="600" height="800" fill="url(#bg)"/><circle cx="430" cy="230" r="155" fill="${accent}" opacity=".18"/><path d="M0 600 230 360l145 160 110-120L600 545v255H0z" fill="${accent}" opacity=".22"/><rect x="54" y="58" width="492" height="684" rx="28" fill="none" stroke="${accent}" stroke-opacity=".45" stroke-width="3"/><text x="78" y="132" fill="#fff" font-family="Inter,Arial,sans-serif" font-size="26" font-weight="700" letter-spacing="4">PROJECT PREVIEW</text><text x="78" y="178" fill="${accent}" font-family="Inter,Arial,sans-serif" font-size="22" letter-spacing="3">${label}</text></svg>`;
}

function createScreenshotSearchResponse(url) {
  const query = url.searchParams.get('q') ?? '';
  const queryMediaType = query.match(/\bmediatype:\(?([a-z]+)/i)?.[1]?.toLowerCase();
  const requestedMediaType =
    queryMediaType ?? (/\b(?:collection|subject):/i.test(query) ? 'movies' : null);
  const items = SCREENSHOT_ITEMS.filter(
    (item) => !requestedMediaType || item.mediatype === requestedMediaType,
  );
  const requestedRows = Number(url.searchParams.get('rows') ?? SCREENSHOT_ITEMS.length);
  const page = Number(url.searchParams.get('page') ?? 1);
  const rows = Number.isSafeInteger(requestedRows) && requestedRows >= 0 ? requestedRows : 0;
  const pageNumber = Number.isSafeInteger(page) && page >= 1 ? page : 1;
  const start = rows === 0 ? 0 : (pageNumber - 1) * rows;

  return {
    response: {
      numFound: items.length,
      start,
      docs: rows === 0 ? [] : items.slice(start, start + rows),
    },
  };
}

async function fulfillScreenshotArchiveRequest(route, unexpectedRequests) {
  const url = new URL(route.request().url());
  if (url.origin === previewOrigin) {
    await route.continue();
    return;
  }

  if (url.protocol !== 'https:' || url.hostname !== 'archive.org') {
    unexpectedRequests.add(`${url.origin}${url.pathname}`);
    await route.abort();
    return;
  }

  if (url.pathname === '/advancedsearch.php') {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(createScreenshotSearchResponse(url)),
    });
    return;
  }

  if (url.pathname.startsWith('/metadata/')) {
    const identifier = decodeURIComponent(url.pathname.slice('/metadata/'.length));
    const item = SCREENSHOT_ITEMS.find((candidate) => candidate.identifier === identifier);
    if (item) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({
          metadata: {
            ...item,
            description:
              'Synthetic project fixture used only to capture deterministic application screenshots.',
          },
          files: [],
          reviews: [],
        }),
      });
      return;
    }
  }

  const thumbnailMatch =
    url.pathname.match(/^\/download\/([^/]+)\/__ia_thumb\.jpg$/) ||
    (url.pathname === '/services/get-item-image.php' && [
      null,
      url.searchParams.get('identifier') ?? '',
    ]);
  if (thumbnailMatch) {
    const identifier = decodeURIComponent(thumbnailMatch[1] ?? '');
    const body = createSyntheticThumbnail(identifier);
    if (body) {
      await route.fulfill({ status: 200, contentType: 'image/svg+xml', body });
      return;
    }
  }

  unexpectedRequests.add(`${url.origin}${url.pathname}`);
  await route.abort();
}

const CAPTURES = [
  {
    file: 'narrow-explore.png',
    width: 540,
    height: 960,
    path: '?view=explore&q=sample+collection',
    waitFor: '#main-content',
    beforeScreenshot: async (page) => {
      await page
        .locator('#main-content [role="button"][aria-label^="View details for"]')
        .first()
        .waitFor({ state: 'visible', timeout: 90_000 });
    },
  },
  {
    file: 'narrow-detail.png',
    width: 540,
    height: 960,
    path: '?view=explore&q=sample+collection',
    waitFor: '#main-content',
    beforeScreenshot: async (page) => {
      await page
        .waitForResponse((res) => res.url().includes('advancedsearch.php') && res.ok(), {
          timeout: 90_000,
        })
        .catch(() => undefined);
      const card = page
        .locator('#main-content [role="button"][aria-label^="View details for"]')
        .first();
      await card.waitFor({ state: 'visible', timeout: 90_000 });
      await card.click();
      const dialog = page.locator('[role="dialog"][aria-labelledby="modal-title"]');
      await dialog.waitFor({ state: 'visible', timeout: 90_000 });
      await dialog
        .getByRole('heading', { name: 'Synthetic Preview: Sample Film' })
        .waitFor({ state: 'visible', timeout: 90_000 });
      await page.waitForFunction(
        () => {
          const modal = document.querySelector('[role="dialog"][aria-labelledby="modal-title"]');
          return modal !== null && Number(getComputedStyle(modal).opacity) >= 0.99;
        },
        undefined,
        { timeout: 90_000 },
      );
    },
  },
  {
    file: 'wide-library.png',
    width: 1280,
    height: 720,
    path: '?view=library',
    waitFor: '#main-content',
  },
  {
    file: 'wide-videothek.png',
    width: 1280,
    height: 720,
    path: '?view=movies',
    waitFor: '#main-content',
  },
  {
    file: 'wide-scriptorium.png',
    width: 1280,
    height: 720,
    path: '?view=scriptorium',
    waitFor: '#main-content',
  },
];

async function waitForPreviewReady(url, timeoutMs = 120_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { redirect: 'follow' });
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Preview not ready at ${url}`);
}

function startPreview() {
  return spawn('pnpm', ['run', 'preview', '--host', '127.0.0.1', '--port', '4173'], {
    cwd: root,
    env: { ...process.env, VITE_BASE_PATH: basePath },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function main() {
  const iconsOnly = process.env.CAPTURE_PWA_ICONS_ONLY === '1';
  const screenshotsOnly = process.env.CAPTURE_PWA_SCREENSHOTS_ONLY === '1';
  if (iconsOnly && screenshotsOnly) {
    throw new Error(
      'CAPTURE_PWA_ICONS_ONLY and CAPTURE_PWA_SCREENSHOTS_ONLY cannot both be set to 1.',
    );
  }

  const distIndex = join(root, 'dist/index.html');
  try {
    await import('node:fs/promises').then((fs) => fs.access(distIndex));
  } catch {
    console.error(
      '[capture-pwa-screenshots] Run a production build first (dist/index.html missing).',
    );
    process.exit(1);
  }

  const preview = startPreview();
  let previewLog = '';
  preview.stdout?.on('data', (chunk) => {
    previewLog += chunk.toString();
  });
  preview.stderr?.on('data', (chunk) => {
    previewLog += chunk.toString();
  });

  try {
    await waitForPreviewReady(`${baseURL}`);
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      colorScheme: 'dark',
      locale: 'en-US',
    });
    const unexpectedExternalRequests = new Set();
    await context.route('**/*', (route) =>
      fulfillScreenshotArchiveRequest(route, unexpectedExternalRequests),
    );

    await context.addInitScript(() => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register = () =>
          Promise.reject(new DOMException('SW disabled for screenshots', 'NotSupportedError'));
      }
    });
    await context.addInitScript(
      ({ libraryItems, collections }) => {
        if (new URL(window.location.href).searchParams.get('view') === 'library') {
          window.localStorage.setItem('app-library-items-v2', JSON.stringify(libraryItems));
          window.localStorage.setItem('app-user-collections-v1', JSON.stringify(collections));
        }
      },
      { libraryItems: SCREENSHOT_LIBRARY_ITEMS, collections: SCREENSHOT_COLLECTIONS },
    );

    if (!iconsOnly) {
      for (const shot of CAPTURES) {
        const page = await context.newPage();
        await page.setViewportSize({ width: shot.width, height: shot.height });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const target = `${baseURL}${shot.path.startsWith('?') ? shot.path : `?${shot.path}`}`;
        console.log(`[capture-pwa-screenshots] ${shot.file} ← ${target}`);
        await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 90_000 });
        await page.waitForSelector(shot.waitFor, { timeout: 90_000 });
        if (shot.beforeScreenshot) {
          await shot.beforeScreenshot(page);
        }
        await page
          .locator('img')
          .evaluateAll((images) =>
            Promise.all(images.map((image) => image.decode().catch(() => undefined))),
          );
        await page.evaluate(() => {
          window.scrollTo(0, 0);
          document.getElementById('main-content')?.scrollTo(0, 0);
        });
        await page.waitForTimeout(1500);
        if (shot.file === 'narrow-explore.png') {
          // Relative cache age varies with capture timing and is not useful in the static image.
          await page
            .locator('#main-content [aria-label^="Cached "]')
            .evaluateAll((indicators) => indicators.forEach((indicator) => indicator.remove()));
        }
        await page.screenshot({
          path: join(shotsDir, shot.file),
          type: 'png',
          fullPage: false,
        });
        await page.close();
      }
    }

    if (!screenshotsOnly) {
      const iconSourceUrl = `${baseURL}pwa-icon-source.html`;
      for (const icon of ICON_CAPTURES) {
        const page = await context.newPage();
        await page.setViewportSize({ width: icon.size, height: icon.size });
        console.log(`[capture-pwa-screenshots] ${icon.file} ← ${iconSourceUrl}`);
        await page.goto(iconSourceUrl, { waitUntil: 'load', timeout: 60_000 });
        await page.waitForSelector('#pwa-icon-root', { timeout: 30_000 });
        await page.locator('#pwa-icon-root').screenshot({
          path: join(iconsDir, icon.file),
          type: 'png',
        });
        await page.close();
      }
    }

    await browser.close();
    if (unexpectedExternalRequests.size > 0) {
      throw new Error(
        `Unexpected external requests during screenshot capture: ${[...unexpectedExternalRequests].join(', ')}`,
      );
    }
    const shotCount = iconsOnly ? 0 : CAPTURES.length;
    const iconCount = screenshotsOnly ? 0 : ICON_CAPTURES.length;
    console.log(
      `[capture-pwa-screenshots] Wrote ${shotCount} screenshots and ${iconCount} icons from synthetic local fixtures`,
    );
  } finally {
    preview.kill('SIGTERM');
    await new Promise((resolve) => {
      preview.on('exit', resolve);
      setTimeout(resolve, 3000);
    });
    if (preview.exitCode && preview.exitCode !== 0 && !previewLog.includes('4173')) {
      console.warn('[capture-pwa-screenshots] Preview process log:', previewLog.slice(-2000));
    }
  }
}

main().catch((err) => {
  console.error('[capture-pwa-screenshots]', err);
  process.exit(1);
});

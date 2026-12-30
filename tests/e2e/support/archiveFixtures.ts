import type { Page, Route } from '@playwright/test';

const LONG_WORD = 'Pneumonoultramicroscopicsilicovolcanoconiosis';

export const LONG_TITLE = `A very long title about ${LONG_WORD} with a subtitle, an addition and the year 1928`;

const LONG_DESCRIPTION = Array.from(
  { length: 30 },
  (_, i) => `<p>Paragraph ${i + 1}: description of the item with ${LONG_WORD}.</p>`,
).join('');

const MEDIATYPES: Record<string, string> = {
  'fixture-image': 'image',
  'fixture-text': 'texts',
  'fixture-software': 'software',
  'fixture-audio': 'audio',
  'fixture-movie': 'movies',
};

export const fixtureSummary = (identifier: string) => ({
  identifier,
  title: LONG_TITLE,
  creator: ['First Person', 'Second Person'],
  publicdate: '2020-06-01T00:00:00Z',
  mediatype: MEDIATYPES[identifier] ?? 'texts',
  downloads: 12_345,
});

export const fixtureMetadata = (identifier: string) => ({
  metadata: {
    ...fixtureSummary(identifier),
    uploader: 'uploader@example.org',
    licenseurl: 'https://creativecommons.org/publicdomain/mark/1.0/',
    description: LONG_DESCRIPTION,
  },
  files: [
    ...Array.from({ length: 60 }, (_, i) => ({
      name: `scan-${String(i + 1).padStart(3, '0')}-${LONG_WORD}.jpg`,
      source: 'original',
      format: 'JPEG',
      size: String(200_000 + i),
    })),
    { name: `${identifier}_djvu.txt`, source: 'derivative', format: 'DjVuTXT', size: '9000' },
  ],
});

const IMAGE = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#356"/><circle cx="600" cy="400" r="300" fill="#fc6"/></svg>`;

const json = (route: Route, body: unknown) =>
  route.fulfill({
    contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify(body),
  });

export const fulfillArchive = (route: Route) => {
  const { pathname } = new URL(route.request().url());
  if (pathname.startsWith('/metadata/')) {
    return json(route, fixtureMetadata(decodeURIComponent(pathname.split('/')[2] ?? '')));
  }
  if (pathname === '/advancedsearch.php') {
    const docs = Object.keys(MEDIATYPES).map(fixtureSummary);
    return json(route, { response: { numFound: docs.length, start: 0, docs } });
  }
  if (pathname.startsWith('/embed/')) {
    return route.fulfill({ contentType: 'text/html', body: '<p>Embed fixture</p>' });
  }
  if (pathname.startsWith('/cors/') && !pathname.endsWith('.jpg')) {
    return route.fulfill({
      contentType: 'text/plain',
      headers: { 'access-control-allow-origin': '*' },
      body: `Full text ${LONG_WORD}\n`.repeat(200),
    });
  }
  return route.fulfill({
    contentType: 'image/svg+xml',
    headers: { 'access-control-allow-origin': '*' },
    body: IMAGE,
  });
};

/** Answers every external request locally so no test ever reaches archive.org. */
export async function mockArchive(page: Page): Promise<void> {
  await page.route(
    (url) => url.hostname !== '127.0.0.1' && url.protocol.startsWith('http'),
    fulfillArchive,
  );
}

const libraryItem = (identifier: string) => ({
  ...fixtureSummary(identifier),
  notes: 'Note '.repeat(80),
  tags: Array.from({ length: 12 }, (_, i) => `Tag ${i + 1}`),
  addedAt: 1_700_000_000_000,
  collections: [],
});

/**
 * The app runs in German, which has the longer labels.
 * Local data so that library, scriptorium and AI archive have something to open.
 */
export const seededStorage: Record<string, unknown> = {
  'app-language': 'de',
  'app-library-items-v2': Object.fromEntries(
    Object.keys(MEDIATYPES).map((id) => [id, libraryItem(id)]),
  ),
  'app-user-collections-v1': [{ id: 'c1', name: 'My collection', itemIdentifiers: [] }],
  'scriptorium-worksets-v2': [
    {
      id: 'w1',
      name: 'Test workset',
      documents: [{ ...fixtureSummary('fixture-text'), notes: '', worksetId: 'w1' }],
    },
  ],
  'ai-archive-v1': [
    {
      id: 'e1',
      timestamp: 1_700_000_000_000,
      type: 'summary',
      content: `Summary ${LONG_WORD}. `.repeat(60),
      language: 'de',
      source: fixtureSummary('fixture-text'),
      tags: ['tag'],
      userNotes: '',
    },
  ],
};

export async function seedStorage(page: Page, storage = seededStorage): Promise<void> {
  await page.addInitScript((entries) => {
    for (const [key, value] of Object.entries(entries)) {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value));
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register = () =>
        Promise.reject(new DOMException('Service worker disabled in E2E', 'NotSupportedError'));
    }
  }, storage);
}

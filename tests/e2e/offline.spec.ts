import path from 'node:path';
import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { fixtureSummary, fulfillArchive, seededStorage } from './support/archiveFixtures';
import { installFakeVoice, saidOn } from './support/fakeVoice';
import { buildRelease, type Host, startHost } from './support/releases';

const AREAS = [
  'explore',
  'forYou',
  'library',
  'movies',
  'audio',
  'recroom',
  'books',
  'image',
  'webArchive',
  'scriptorium',
  'myArchive',
  'aiArchive',
  'storyteller',
  'uploaderHub',
  'settings',
  'help',
];
const NOTICE = /^(Neue Version|New version)/;

let releases: Record<'one' | 'two', string>;
let host: Host;

test.setTimeout(process.env.CI ? 120_000 : 300_000);

test.beforeAll(async () => {
  test.setTimeout(400_000);
  // Playwright empties this folder before every run, and starts again here after every failure.
  const folder =
    process.env.OFFLINE_RELEASES ?? path.join(test.info().project.outputDir, 'releases');
  releases = { one: buildRelease('one', folder), two: buildRelease('two', folder) };
});

test.beforeEach(async () => {
  host = await startHost();
  host.publish(releases.one);
});
test.afterEach(() => host.close());

const start = async (context: BrowserContext, language: 'de' | 'en' = 'de') => {
  const archive = { isThere: true, asked: [] as string[] };
  await context.route(
    ({ hostname, protocol }) => protocol.startsWith('http') && !hostname.endsWith('localhost'),
    (route) => {
      archive.asked.push(route.request().url());
      return archive.isThere ? fulfillArchive(route) : route.abort('internetdisconnected');
    },
  );
  await context.addInitScript(
    (entries) => {
      for (const [key, value] of Object.entries(entries)) {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value));
      }
    },
    { ...seededStorage, 'app-language': language },
  );
  const disconnect = () => {
    host.connect('gone');
    archive.isThere = false;
  };
  return { archive, disconnect };
};

/** Every visit is a page of its own, like opening the app again. */
const visit = async (context: BrowserContext, address = '') => {
  const page = await context.newPage();
  await page.goto(host.address + address, { waitUntil: 'commit' });
  return page;
};

const release = (page: Page) => page.locator('html').getAttribute('data-release');

const expectApp = async (page: Page) =>
  expect(page.getByRole('navigation').first()).toBeVisible({ timeout: 30_000 });

/** The worker of the published version is in charge, and has stored what it wants to store. */
const expectStored = async (page: Page) => {
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const registration = await navigator.serviceWorker.getRegistration();
          const isAtWork = registration?.installing || registration?.waiting;
          return Boolean(registration?.active && !isAtWork && navigator.serviceWorker.controller);
        }),
      { timeout: 60_000 },
    )
    .toBe(true);
};

for (const language of ['de', 'en'] as const) {
  test(`one visit is enough to open every area without a connection (${language})`, async ({
    context,
  }) => {
    const { disconnect } = await start(context, language);
    const first = await visit(context);
    await expectApp(first);
    await expectStored(first);
    await first.close();

    disconnect();
    const page = await visit(context);
    await expectApp(page);
    for (const area of AREAS) {
      await page.goto(`${host.address}?view=${area}`);
      const main = page.locator('#main-content');
      await expect(main.getByRole('heading').first(), area).toBeVisible({ timeout: 20_000 });
      await expect(
        main.getByText(/Bereich wurde nicht geladen|area did not load/),
        area,
      ).toHaveCount(0);
      await expect(main.getByText(/\b[a-zA-Z]+:[a-zA-Z]+\.[a-zA-Z.]+/), area).toHaveCount(0);
    }
  });
}

test('a new version announces itself, and is the one that opens later without a connection', async ({
  context,
}) => {
  const { disconnect } = await start(context);
  const first = await visit(context);
  await expectApp(first);
  await expectStored(first);
  await expect(first.getByRole('status').filter({ hasText: NOTICE })).toHaveCount(0);
  await first.close();

  host.publish(releases.two);
  const second = await visit(context);
  await expectApp(second);
  const notice = second.getByRole('status').filter({ hasText: NOTICE });
  await expect(notice).toBeVisible({ timeout: 60_000 });
  await second.close();

  const third = await visit(context);
  await expectApp(third);
  expect(await release(third)).toBe('two');
  await expect(third.getByRole('status').filter({ hasText: NOTICE })).toHaveCount(0);
  await third.close();

  disconnect();
  const offline = await visit(context, '?view=help');
  await expectApp(offline);
  expect(await release(offline)).toBe('two');
});

test('an app that is still open keeps its own version until it is loaded again', async ({
  context,
}) => {
  await start(context);
  const page = await visit(context);
  await expectApp(page);
  await expectStored(page);
  host.publish(releases.two);
  const other = await visit(context);
  const notice = page.getByRole('status').filter({ hasText: NOTICE });
  await expect(notice).toBeVisible({ timeout: 60_000 });
  await other.close();

  await page.evaluate(() => Object.assign(window, { isSamePage: true }));
  await page.getByRole('navigation').getByRole('button', { name: 'Filme' }).first().click();
  await expect(page).toHaveURL(/view=movies/);
  await expect(page.locator('#main-content').getByRole('heading').first()).toBeVisible();
  expect(await page.evaluate(() => 'isSamePage' in window)).toBe(true);
  expect(await release(page)).toBe('one');

  await notice.getByRole('button').first().click();
  await expect.poll(() => release(page)).toBe('two');
  await expectApp(page);
});

test('a connection that never answers does not hold up the app', async ({ context }) => {
  await start(context);
  const first = await visit(context);
  await expectApp(first);
  await expectStored(first);
  await first.close();

  host.connect('silent');
  const page = await context.newPage();
  await page.goto(host.address, { waitUntil: 'commit', timeout: 6_000 });
  await expectApp(page);
});

test('a visit after a release loads only what has changed', async ({ context }) => {
  await start(context);
  const first = await visit(context);
  await expectApp(first);
  await expectStored(first);
  await first.close();
  // Every file once: the test switches off the browser's own cache, so the worker has to load the
  // files of the first page again. A person's browser still has them.
  const all = [...new Map(host.sent.splice(0).map((sent) => [sent.file, sent])).values()];

  host.publish(releases.two);
  const second = await visit(context);
  await expect(second.getByRole('status').filter({ hasText: NOTICE })).toBeVisible({
    timeout: 60_000,
  });
  const changed = [...host.sent];
  const sum = (sent: typeof all) => sent.reduce((total, { kB }) => total + kB, 0);
  const names = (sent: typeof all) => [...new Set(sent.map(({ file }) => file))];
  console.log(`The whole app: ${sum(all).toFixed(1)} KB in ${all.length} files`);
  console.log(`After a release: ${sum(changed).toFixed(1)} KB in ${names(changed).length} files`);
  // The hash of a script changes with every script that it loads, so it is more than two files.
  expect(sum(changed)).toBeLessThan(sum(all) / 2);
  expect(names(changed).filter((file) => /\.(woff2|png)$/.test(file))).toEqual([]);
});

test('covers are there without a connection, and are not asked for twice', async ({ context }) => {
  const { archive, disconnect } = await start(context);
  const covers = () => archive.asked.filter((url) => url.includes('__ia_thumb')).length;
  const first = await visit(context);
  await expectApp(first);
  await expectStored(first);
  const shelf = '?view=library';
  // The worker was not there yet for the covers of the very first page.
  archive.asked.length = 0;
  const isShown = (page: Page) =>
    expect
      .poll(() =>
        page.evaluate(
          () =>
            [...document.querySelectorAll('img')].filter(
              ({ src, naturalWidth }) => src.includes('__ia_thumb') && naturalWidth > 0,
            ).length,
        ),
      )
      .toBeGreaterThan(2);
  await first.goto(host.address + shelf);
  await isShown(first);
  const once = covers();
  await first.goto(host.address + shelf);
  await isShown(first);
  const twice = covers() - once;
  console.log(`Requests for covers: ${once} at first, ${twice} the second time`);
  expect(twice).toBe(0);

  disconnect();
  await first.goto(host.address + shelf);
  await isShown(first);
});

test('a text that is open is read aloud without a connection, and one that is missing is not', async ({
  context,
}) => {
  await installFakeVoice(context);
  await context.addInitScript(
    (worksets) => localStorage.setItem('scriptorium-worksets-v2', JSON.stringify(worksets)),
    [
      {
        id: 'w1',
        name: 'Test workset',
        documents: [
          { ...fixtureSummary('fixture-text'), language: 'eng', notes: '', worksetId: 'w1' },
        ],
      },
    ],
  );
  const { archive, disconnect } = await start(context);
  await context.route('https://archive.org/cors/**', (route) => {
    archive.asked.push(route.request().url());
    if (!archive.isThere) return route.abort('internetdisconnected');
    return route.fulfill({
      contentType: 'text/plain',
      headers: { 'access-control-allow-origin': '*' },
      body: 'The first paragraph.\n\nThe second paragraph.\n\nThe end.',
    });
  });
  const openDocument = (page: Page) => page.getByRole('button', { name: /^Dokument „/ }).click();
  const readAloud = (page: Page) => page.getByRole('button', { name: 'Vorlesen', exact: true });

  const page = await visit(context, '?view=scriptorium');
  await page.getByRole('button', { name: 'Workset „Test workset“ öffnen' }).click();
  await openDocument(page);
  await expect(readAloud(page)).toBeVisible({ timeout: 30_000 });
  await expectStored(page);
  expect(archive.asked.some((url) => url.includes('/cors/'))).toBe(true);
  disconnect();
  archive.asked.length = 0;
  await readAloud(page).click();
  await expect
    .poll(() => saidOn(page))
    .toEqual(['The first paragraph.', 'The second paragraph.', 'The end.']);
  expect(archive.asked).toEqual([]);
  await page.close();

  // The app opens again with the workset from before.
  const cold = await visit(context, '?view=scriptorium');
  await openDocument(cold);
  const retry = cold.getByRole('button', { name: 'Wiederholen' });
  await expect(retry).toBeVisible({ timeout: 60_000 });
  await expect(readAloud(cold)).toHaveCount(0);
  archive.isThere = true;
  await retry.click();
  await expect(readAloud(cold)).toBeVisible({ timeout: 30_000 });
  expect(await saidOn(cold)).toEqual([]);
});

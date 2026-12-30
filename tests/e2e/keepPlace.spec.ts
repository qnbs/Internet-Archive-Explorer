import { expect, type Page, test } from '@playwright/test';
import {
  fixtureMetadata,
  fixtureSummary,
  mockArchive,
  seedStorage,
} from './support/archiveFixtures';
import { makeSilentWav, sendMedia, sounding } from './support/media';

const LENGTH = 900;
const SOUND = makeSilentWav(LENGTH);

/** A find with three files of fifteen minutes. */
const mockFind = async (page: Page, id: string, ending: string, format: string) => {
  await page.route(`https://archive.org/metadata/${id}`, (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        metadata: { ...fixtureMetadata(id).metadata, ...fixtureSummary(id) },
        files: ['one', 'two', 'three'].map((name, index) => ({
          name: `Part 0${index + 1} ${name}.${ending}`,
          source: 'original',
          format,
          length: String(LENGTH),
        })),
      },
    }),
  );
  await page.route(`https://archive.org/download/${id}/**`, (route) => sendMedia(route, SOUND));
};

const jumpTo = (page: Page, seconds: number) =>
  page.evaluate((time) => {
    const media = [...document.querySelectorAll<HTMLMediaElement>('audio, video')];
    for (const element of media) if (!element.paused) element.currentTime = time;
  }, seconds);

const place = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll<HTMLMediaElement>('audio, video')].find(
        (element) => !element.paused,
      )?.currentTime ?? 0,
  );

test('a book goes on in the same chapter at the same place after a reload', async ({ page }) => {
  await seedStorage(page);
  await mockArchive(page);
  await mockFind(page, 'fixture-audio', 'mp3', 'VBR MP3');
  await page.goto('./?view=audio&modal=itemDetail&id=fixture-audio');
  await page.getByRole('dialog').getByRole('button', { name: 'Anhören' }).click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-audio/Part 01 one.mp3']);
  await page.keyboard.press('Escape');

  const player = page.getByRole('region', { name: 'Aktuelle Wiedergabe' });
  await player.getByRole('button', { name: 'Nächster Titel' }).click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-audio/Part 02 two.mp3']);
  await jumpTo(page, 300);
  await expect.poll(() => place(page)).toBeGreaterThan(300);

  await page.reload();
  // It says where it goes on, and waits.
  const slider = player.getByRole('slider', { name: 'Wiedergabeposition' });
  await expect(slider).toHaveValue(/^29\d$/);
  expect(await sounding(page)).toEqual([]);
  await player.getByRole('button', { name: 'Abspielen' }).click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-audio/Part 02 two.mp3']);
  await expect.poll(() => place(page)).toBeGreaterThan(294);
  expect(await place(page)).toBeLessThan(310);
});

test('a series goes on in the same part at the same place', async ({ page }) => {
  await seedStorage(page);
  await mockArchive(page);
  await mockFind(page, 'fixture-movie', 'mp4', 'MPEG4');
  await page.goto('./?view=movies&modal=itemDetail&id=fixture-movie');
  const details = page.getByRole('dialog');
  await details.getByRole('button', { name: '02 two' }).click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-movie/Part 02 two.mp4']);
  await jumpTo(page, 300);
  await expect.poll(() => place(page)).toBeGreaterThan(300);

  await page.reload();
  await details.getByRole('button', { name: 'Film abspielen' }).click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-movie/Part 02 two.mp4']);
  await expect.poll(() => place(page)).toBeGreaterThan(294);
  expect(await place(page)).toBeLessThan(310);

  // The start page offers it as well, and one press is enough.
  await page.goto('./');
  const shelf = page.getByRole('region', { name: 'Weiter', exact: true });
  await expect(shelf.getByText('02 two')).toBeVisible();
  await expect(shelf.getByText(/^noch 10:0\d$/)).toBeVisible();
  await shelf.getByRole('button', { name: /^Weiter: / }).click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-movie/Part 02 two.mp4']);
  await expect.poll(() => place(page)).toBeGreaterThan(289);
  await page.keyboard.press('Escape');

  await shelf.getByRole('button', { name: /vom Regal nehmen/ }).click();
  await expect(shelf).toBeHidden();
  await page.reload();
  await expect(page.getByRole('article').first()).toBeVisible();
  await expect(shelf).toBeHidden();
});

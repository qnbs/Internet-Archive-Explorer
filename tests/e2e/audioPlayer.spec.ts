import { expect, type Page, test } from '@playwright/test';
import {
  fixtureMetadata,
  fixtureSummary,
  LONG_TITLE,
  mockArchive,
  seedStorage,
} from './support/archiveFixtures';

function makeSilentWav(seconds: number): Buffer {
  const sampleRate = 8000;
  const dataSize = sampleRate * seconds;
  const buffer = Buffer.alloc(44 + dataSize, 128);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  return buffer;
}

const SILENT_WAV = makeSilentWav(5);

async function mockAudioAlbumRoutes(page: Page) {
  await page.route('https://archive.org/advancedsearch.php**', (route) =>
    route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({
        response: { numFound: 1, start: 0, docs: [fixtureSummary('fixture-audio')] },
      }),
    }),
  );

  await page.route('https://archive.org/metadata/fixture-audio', (route) =>
    route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({
        ...fixtureMetadata('fixture-audio'),
        files: [
          {
            name: 'disc 1/02-second.mp3',
            source: 'derivative',
            format: 'VBR MP3',
            track: '2/2',
            title: 'Second Movement',
            length: '125',
          },
          {
            name: 'disc 1/01-first.mp3',
            source: 'derivative',
            format: 'VBR MP3',
            track: '1/2',
            title: 'First Movement',
            length: '95',
          },
        ],
      }),
    }),
  );

  await page.route('https://archive.org/download/fixture-audio/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'audio/wav',
      headers: { 'access-control-allow-origin': '*' },
      body: SILENT_WAV,
    }),
  );
}

test('audio player: queues ordered album tracks, shows mobile timeline, and supports touch playlist controls', async ({
  page,
}) => {
  await seedStorage(page);
  await mockArchive(page);
  await mockAudioAlbumRoutes(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./?view=audio');

  const listenButton = page
    .getByRole('button', { name: new RegExp(`${LONG_TITLE} anhören`) })
    .first();
  await listenButton.click();

  const player = page.getByRole('region', { name: 'Aktuelle Wiedergabe' });
  await expect(player).toBeVisible();
  await expect(player.getByText('First Movement')).toBeVisible();
  await expect(player.getByRole('slider', { name: 'Wiedergabeposition' })).toBeVisible();

  await player.getByRole('button', { name: 'Wiedergabeliste' }).click();
  const dialog = page.getByRole('dialog', { name: 'Wiedergabeliste' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('2 Titel')).toBeVisible();

  const playSecond = dialog.getByRole('button', { name: 'Second Movement abspielen' });
  await expect(playSecond).toBeVisible();
  await playSecond.click();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(player.getByText('Second Movement')).toBeVisible();
});

/** What can be heard right now, from the player at the bottom and from the opened find. */
const sounding = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLMediaElement>('audio, video')]
      .filter((media) => !media.paused)
      .map((media) => decodeURIComponent(media.currentSrc.split('/download/')[1] ?? '')),
  );

const MEDIA: Readonly<Record<string, { summary: object; file: object }>> = {
  'fixture-audio': {
    summary: { mediatype: 'audio' },
    file: { name: 'first.mp3', source: 'original', format: 'VBR MP3', length: '60' },
  },
  'fixture-other': {
    summary: { mediatype: 'audio' },
    file: { name: 'other.mp3', source: 'original', format: 'VBR MP3', length: '60' },
  },
  'fixture-movie': {
    summary: { mediatype: 'movies' },
    file: { name: 'film.mp4', source: 'original', format: 'h.264' },
  },
  'fixture-software': {
    summary: { mediatype: 'software', emulator: 'dosbox' },
    file: { name: 'game.zip', source: 'original', format: 'ZIP' },
  },
};

const mediaSummary = (id: string) => ({ ...fixtureSummary(id), title: id, ...MEDIA[id].summary });

/** A shelf with two recordings, a film and a game, each with its own name. */
const mockMedia = async (page: Page) => {
  const headers = { 'access-control-allow-origin': '*' };
  await page.route('https://archive.org/advancedsearch.php**', (route) => {
    const docs = Object.keys(MEDIA).map(mediaSummary);
    return route.fulfill({ headers, json: { response: { numFound: 4, start: 0, docs } } });
  });
  await page.route('https://archive.org/metadata/fixture-*', (route) => {
    const id = route.request().url().split('/').pop() ?? '';
    const metadata = { ...fixtureMetadata(id).metadata, ...mediaSummary(id) };
    return route.fulfill({ headers, json: { metadata, files: [MEDIA[id].file] } });
  });
  await page.route(/archive\.org\/download\/.*\.mp[34]$/, (route) =>
    route.fulfill({ headers, contentType: 'audio/wav', body: makeSilentWav(60) }),
  );
};

const openFind = async (page: Page, id: string) => {
  await page.locator('article').getByRole('button', { name: id }).first().click();
  return page.getByRole('dialog', { name: id });
};

test('only one find can be heard at a time', async ({ page }) => {
  await seedStorage(page);
  await mockArchive(page);
  await mockMedia(page);
  await page.goto('./?view=audio');
  await page.getByRole('button', { name: 'fixture-audio anhören' }).first().click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-audio/first.mp3']);

  // Another recording takes over the player, and goes on after its details are closed.
  const other = await openFind(page, 'fixture-other');
  await other.getByRole('button', { name: 'Anhören' }).click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-other/other.mp3']);
  await expect(other.getByRole('slider', { name: 'Wiedergabeposition' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(other).toBeHidden();
  expect(await sounding(page)).toEqual(['fixture-other/other.mp3']);

  // A film stops the player, and the player stops the film.
  const film = await openFind(page, 'fixture-movie');
  await film.getByRole('button', { name: 'Film abspielen' }).click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-movie/film.mp4']);
  const player = page.getByRole('region', { name: 'Aktuelle Wiedergabe', includeHidden: true });
  await player
    .getByRole('button', { name: 'Abspielen', includeHidden: true })
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect.poll(() => sounding(page)).toEqual(['fixture-other/other.mp3']);
  await page.keyboard.press('Escape');

  // The frame of a game cannot be heard from here, so the player makes room for it.
  const game = await openFind(page, 'fixture-software');
  await game.getByRole('button', { name: 'Spielen' }).click();
  await expect(page.locator('iframe')).toBeVisible();
  await expect.poll(() => sounding(page)).toEqual([]);
});

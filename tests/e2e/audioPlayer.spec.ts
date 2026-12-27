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

  await expect(player.getByText('Second Movement')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

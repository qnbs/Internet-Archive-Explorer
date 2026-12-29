import { expect, type Page, test } from '@playwright/test';
import {
  fixtureMetadata,
  fixtureSummary,
  mockArchive,
  seedStorage,
} from './support/archiveFixtures';
import { makeSilentWav, sounding } from './support/media';

const EPISODES = ['Pilot', 'The Letter', 'The Bridge', 'The End'].map(
  (title, index) => `Series 0${index + 1} ${title}`,
);

const shownSubtitles = (page: Page) =>
  page.evaluate(() =>
    [...(document.querySelector('video')?.textTracks[0]?.activeCues ?? [])].map(
      (cue) => (cue as VTTCue).text,
    ),
  );

test('a series offers all its episodes and goes on with the next one', async ({ page }) => {
  await seedStorage(page);
  await mockArchive(page);
  const headers = { 'access-control-allow-origin': '*' };
  await page.route('https://archive.org/metadata/fixture-movie', (route) =>
    route.fulfill({
      headers,
      json: {
        metadata: {
          ...fixtureMetadata('fixture-movie').metadata,
          ...fixtureSummary('fixture-movie'),
        },
        files: EPISODES.flatMap((name) => [
          { name: `${name}.mp4`, source: 'original', format: 'MPEG4', length: '1500' },
          { name: `${name}.asr.srt`, source: 'derivative', format: 'SubRip' },
          { name: `${name}.ogv`, source: 'derivative', format: 'Ogg Video', length: '1500' },
        ]),
      },
    }),
  );
  await page.route(/archive\.org\/download\/.*\.mp4$/, (route) =>
    route.fulfill({ headers, contentType: 'audio/wav', body: makeSilentWav(6) }),
  );
  await page.route(/archive\.org\/cors\/.*\.srt$/, (route) =>
    route.fulfill({ headers, body: '1\n00:00:00,00 --> 00:00:59,50\nHello from the film.\n' }),
  );
  await page.goto('./?view=movies&modal=itemDetail&id=fixture-movie');

  const details = page.getByRole('dialog');
  await expect(details.getByRole('tab', { name: 'Teile (4)' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await details.getByRole('button', { name: '03 The Bridge' }).click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-movie/Series 03 The Bridge.mp4']);
  await expect(details.locator('video')).toBeFocused();
  await expect(details.locator('video')).toBeInViewport();

  // The archive has only SubRip here, and only from an address that other pages may read.
  await details.getByLabel('Untertitel').click();
  await page.getByRole('button', { name: 'Automatisch erstellt' }).click();
  await expect.poll(() => shownSubtitles(page)).toEqual(['Hello from the film.']);

  // It ends after a few seconds and waits, because the settings do not ask for more.
  const next = details.getByRole('button', { name: 'Weiter: 04 The End' });
  await expect(next).toBeVisible();
  expect(await sounding(page)).toEqual([]);
  await expect(details.getByRole('button', { name: /03 The Bridge.*Gesehen/ })).toBeVisible();
  await next.click();
  await expect.poll(() => sounding(page)).toEqual(['fixture-movie/Series 04 The End.mp4']);
  await expect(next).toBeHidden();
  // The next part keeps them.
  await expect.poll(() => shownSubtitles(page)).toEqual(['Hello from the film.']);
  await expect(details.getByRole('button', { name: /04 The End/ })).toHaveAttribute(
    'aria-current',
    'true',
  );
});

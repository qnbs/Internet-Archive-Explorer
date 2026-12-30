import { expect, type Page, test } from '@playwright/test';
import { mockArchive, seedStorage } from './support/archiveFixtures';
import { mockMediaFind, sounding } from './support/media';

declare global {
  interface Window {
    lockScreen: Map<string, MediaSessionActionHandler | null>;
  }
}

/** No test can press the buttons of a phone, so it takes what the app gives to the browser. */
const watchLockScreen = (page: Page) =>
  page.addInitScript(() => {
    window.lockScreen = new Map();
    const give = navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
    navigator.mediaSession.setActionHandler = (action, handler) => {
      give(action, handler);
      window.lockScreen.set(action, handler);
    };
  });
const press = (page: Page, action: MediaSessionAction) =>
  page.evaluate((name) => window.lockScreen.get(name)?.({ action: name }), action);
const shown = (page: Page) =>
  page.evaluate(() => ({
    title: navigator.mediaSession.metadata?.title,
    state: navigator.mediaSession.playbackState,
    buttons: [...window.lockScreen].flatMap(([name, handler]) => (handler ? [name] : [])).sort(),
  }));

test('the lock screen gets the title and buttons of a recording and of a film', async ({
  page,
}) => {
  await seedStorage(page);
  await mockArchive(page);
  await mockMediaFind(page, 'fixture-audio', 'mp3', 'VBR MP3');
  await mockMediaFind(page, 'fixture-movie', 'mp4', 'h.264');
  await watchLockScreen(page);
  await page.goto('./?view=audio&modal=itemDetail&id=fixture-audio');
  await page.getByRole('dialog').getByRole('button', { name: 'Anhören' }).click();
  await expect.poll(() => shown(page)).toMatchObject({ title: 'Part 01 one', state: 'playing' });

  await press(page, 'nexttrack');
  await expect.poll(() => sounding(page)).toEqual(['fixture-audio/Part 02 two.mp3']);
  await expect.poll(() => shown(page)).toMatchObject({ title: 'Part 02 two' });
  await press(page, 'pause');
  await expect.poll(() => sounding(page)).toEqual([]);
  await expect.poll(() => shown(page)).toMatchObject({ state: 'paused' });
  await press(page, 'play');
  await expect.poll(() => sounding(page)).toEqual(['fixture-audio/Part 02 two.mp3']);

  // A film takes over, and its first part has none before it.
  await page.goto('./?view=movies&modal=itemDetail&id=fixture-movie');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Abspielen: .*02 two/ })
    .click();
  await expect.poll(() => shown(page)).toMatchObject({ title: '02 two', state: 'playing' });
  await press(page, 'previoustrack');
  await expect.poll(() => sounding(page)).toEqual(['fixture-movie/Part 01 one.mp4']);
  await expect
    .poll(() => shown(page))
    .toEqual({
      title: '01 one',
      state: 'playing',
      buttons: ['nexttrack', 'pause', 'play', 'seekbackward', 'seekforward', 'seekto'],
    });
  await page.keyboard.press('Escape');
  await expect.poll(() => shown(page)).toMatchObject({ state: 'none', buttons: [] });
});

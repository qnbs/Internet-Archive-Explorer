import { expect, type Page, test } from '@playwright/test';
import { mockArchive, seedStorage } from './support/archiveFixtures';
import { MP3, mockMediaFind, sounding } from './support/media';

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
  await mockMediaFind(page, 'fixture-audio', MP3);
  await mockMediaFind(page, 'fixture-movie', { ending: 'mp4', format: 'h.264' });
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

test('speed and sleep timer work with the keyboard, and the speed is there next time', async ({
  page,
}) => {
  await seedStorage(page);
  await mockArchive(page);
  await mockMediaFind(page, 'fixture-audio', { ...MP3, collection: 'librivoxaudio' });
  await page.goto('./?view=audio&modal=itemDetail&id=fixture-audio');
  await page.getByRole('dialog').getByRole('button', { name: 'Anhören' }).click();
  await expect.poll(() => sounding(page)).toHaveLength(1);
  await page.keyboard.press('Escape');

  const opener = page.getByRole('button', { name: /^Tempo und Einschlaf-Timer: / });
  await opener.focus();
  await page.keyboard.press('Enter');
  const panel = page.getByRole('dialog', { name: 'Tempo und Einschlaf-Timer' });
  await panel.getByRole('radio', { name: '1×', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(panel.getByRole('radio', { name: '1,25×' })).toBeChecked();
  await panel.getByRole('radio', { name: 'Aus' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(panel.getByText(/^Wird leiser und endet um/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await expect(opener).toHaveAccessibleName(/1,25×, Einschlaf-Timer ist an$/);

  const speed = () => page.evaluate(() => document.querySelector('audio')?.playbackRate);
  expect(await speed()).toBe(1.25);
  await page.reload();
  await expect.poll(speed).toBe(1.25);
  await expect(opener).toHaveAccessibleName(/1,25×$/);
});

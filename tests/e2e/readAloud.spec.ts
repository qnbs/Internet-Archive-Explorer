import { expect, test } from '@playwright/test';
import { mockArchive, seededStorage, seedStorage } from './support/archiveFixtures';
import { installFakeVoice } from './support/fakeVoice';

const story = {
  draft: 'A lighthouse',
  language: 'en',
  text: Array.from({ length: 12 }, (_, i) => `Paragraph ${i + 1}. The lamp went round.`).join(
    '\n\n',
  ),
};

for (const { width, height } of [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]) {
  test(`every control for reading aloud is on the screen at ${width}x${height}`, async ({
    context,
    page,
  }) => {
    await installFakeVoice(context);
    await seedStorage(page, { ...seededStorage, 'storyteller-story': story });
    await mockArchive(page);
    await page.setViewportSize({ width, height });
    await page.goto('./?view=storyteller');
    await page.getByRole('button', { name: 'Vorlesen', exact: true }).click();
    const bar = page.getByRole('region', { name: 'Vorlesen' });
    // At the end of the text the controls would go away.
    await bar.getByRole('button', { name: 'Pause' }).click();
    await bar.getByRole('button', { name: 'Stimme, Tempo und Timer' }).click();
    await expect(bar.getByText('Tempo', { exact: true })).toBeVisible();

    const edges = await bar
      .getByRole('button')
      .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().right));
    expect(edges.length).toBeGreaterThan(5);
    expect(Math.max(...edges)).toBeLessThanOrEqual(width);
  });
}

for (const { language, start, options, timer } of [
  {
    language: 'de',
    start: 'Vorlesen',
    options: 'Stimme, Tempo und Timer',
    timer: 'Einschlaf-Timer',
  },
  { language: 'en', start: 'Read aloud', options: 'Voice, speed and timer', timer: 'Sleep timer' },
]) {
  test(`the sleep timer says until when, also on a narrow phone (${language})`, async ({
    context,
    page,
  }) => {
    await installFakeVoice(context);
    const storage = { ...seededStorage, 'app-language': language, 'storyteller-story': story };
    await seedStorage(page, storage);
    await mockArchive(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('./?view=storyteller');
    await page.getByRole('button', { name: start, exact: true }).click();
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.getByRole('button', { name: options }).click();
    const field = page.getByRole('button', { name: timer });
    await field.click();
    await page.getByRole('dialog').getByRole('button', { name: /^45/ }).click();
    await expect(field).toContainText('45 ');
    await expect(page.getByText(/\d{1,2}:\d{2}.*(Satz|sentence)/)).toBeInViewport();
    const hidden = await field.locator('bdi').evaluate((own) => own.scrollWidth - own.clientWidth);
    expect(hidden).toBeLessThanOrEqual(0);
  });
}

test('the voice keeps its room in a narrow part of a wide screen', async ({ context, page }) => {
  await installFakeVoice(context);
  await seedStorage(page, { ...seededStorage, 'storyteller-story': story });
  await mockArchive(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./?view=storyteller');
  await page.getByRole('button', { name: 'Vorlesen', exact: true }).click();
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Stimme, Tempo und Timer' }).click();
  const field = page.getByRole('button', { name: 'Stimme', exact: true });
  const speed = page.getByRole('button', { name: 'Tempo', exact: true });
  const topOf = async (part: typeof field) => (await part.boundingBox())?.y;
  expect(await topOf(speed)).toBe(await topOf(field));
  // In the Scriptorium, the reader can be made this narrow by hand.
  await field.evaluate((own) => {
    const options = own.closest<HTMLElement>('[data-read-aloud-options]');
    if (options) options.style.maxWidth = '280px';
  });
  expect(await topOf(speed)).toBeGreaterThan((await topOf(field)) ?? 0);
  const cut = await field.locator('bdi').evaluate((own) => own.scrollWidth - own.clientWidth);
  expect(cut).toBeLessThanOrEqual(0);
});

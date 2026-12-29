import { expect, type Page, test } from '@playwright/test';
import { LONG_TITLE, mockArchive, seedStorage } from './support/archiveFixtures';

const id = 'studio/Test:free';
async function mockProvider(page: Page) {
  const calls: string[] = [];

  const model = {
    id,
    name: 'Free reading',
    pricing: { prompt: '0', completion: '0' },
    architecture: { input_modalities: ['text'], output_modalities: ['text'] },
    context_length: 32000,
    supported_parameters: ['max_tokens'],
  };
  await page.route(/https:\/\/(?:[^/]+\.googleapis\.com|openrouter\.ai)\//, async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    calls.push(path);
    const data = {
      '/api/v1/key': { data: { usage: 0, limit: null } },
      '/api/v1/models': {
        data: [
          model,
          {
            ...model,
            id: 'studio/Paid:free',
            name: 'Extra fee',
            pricing: { ...model.pricing, request: '1' },
          },
        ],
      },
      '/api/v1/chat/completions': {
        model: id,
        usage: { cost: 0 },
        choices: [{ finish_reason: 'stop', message: { content: 'Ein Test im Lesesaal.' } }],
      },
    };
    const body = data[path as keyof typeof data];
    if (!body || !req.url().startsWith('https://openrouter.ai/')) return route.abort();
    await route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } });
  });
  return calls;
}
test.use({ trace: 'off', video: 'off', screenshot: 'off', serviceWorkers: 'block' });
test('OpenRouter only: check key, pick a free model, summarize and find the source in the archive', async ({
  page,
}) => {
  if (!process.env.CI) test.setTimeout(240000);
  await seedStorage(page);
  await mockArchive(page);
  const calls = await mockProvider(page);
  await page.goto('./?view=settings');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('KI-Funktionen').click();
  await page.locator('#ai-provider').click();
  await page.getByRole('button', { name: 'OpenRouter', exact: true }).click();
  expect(calls).toEqual([]);
  await page.locator('#openrouter-key').fill('sk-or-v1-' + '0'.repeat(64));
  await button('Prüfen und verbinden').click();
  await expect(page.getByText(/Schlüssel geprüft/)).toBeVisible();
  await button('Modell auswählen').click();
  await button('Öffentlichen Katalog laden').click();
  await expect(page.getByText('Free reading')).toBeVisible();
  await expect(page.getByText('Extra fee')).toHaveCount(0);
  await page.getByRole('button', { name: /Free reading/ }).press('Enter');
  await expect(button('Modell auswählen')).toBeFocused();
  await button('Scriptorium').click();
  await page
    .getByRole('button', { name: /Test workset/ })
    .first()
    .click();
  await expect(button('Dokument hinzufügen')).toBeVisible();
  await page
    .getByRole('button', { name: new RegExp(LONG_TITLE) })
    .first()
    .click();
  await button('KI-Zusammenfassung').click();
  await expect(page.getByText('Ein Test im Lesesaal.')).toBeVisible();
  await page.keyboard.press('Escape');
  await button('KI-Archiv').click();
  await page.getByRole('button', { name: /Ein Test im Lesesaal/ }).click();
  await expect(page.getByText('openrouter · ' + id, { exact: false })).toBeVisible();
  expect(calls).toEqual([
    '/api/v1/key',
    '/api/v1/models',
    '/api/v1/models',
    '/api/v1/chat/completions',
  ]);

  // A fresh page keeps the model preference but has to reconnect the in-memory key.
  await page.goto('./?view=settings');
  await button('KI-Funktionen').click();
  await expect(page.getByText(id, { exact: true })).toBeVisible();
  await expect(page.locator('#openrouter-key')).toHaveValue('');
  await expect(button('Prüfen und verbinden')).toBeDisabled();
  await expect(page.getByText(/Schlüssel geprüft/)).toHaveCount(0);
  expect(calls).toHaveLength(4);
});

test('can forget a verified key even while AI is disabled', async ({ page }) => {
  await seedStorage(page);
  await mockArchive(page);
  const calls = await mockProvider(page);
  await page.goto('./?view=settings');
  await page.getByRole('button', { name: 'KI-Funktionen', exact: true }).click();
  await page.locator('#ai-provider').click();
  await page.getByRole('button', { name: 'OpenRouter', exact: true }).click();
  await page.locator('#openrouter-key').fill('sk-or-v1-' + '0'.repeat(64));
  await page.getByRole('button', { name: 'Prüfen und verbinden' }).click();
  await expect(page.getByText(/Schlüssel geprüft/)).toBeVisible();
  const enabled = page.getByRole('checkbox', { name: 'KI-Funktionen aktivieren' });
  await enabled.press('Space');
  await expect(enabled).not.toBeChecked();
  const forget = page.getByRole('button', { name: 'Schlüssel hier vergessen' });
  await forget.click();
  await enabled.press('Space');
  await expect(enabled).toBeChecked();
  await expect(forget).toHaveCount(0);
  await expect(page.getByText(/Schlüssel geprüft/)).toHaveCount(0);
  expect(calls).toEqual(['/api/v1/key']);
});

test('keeps long document text and the AI controls inside the landscape reading pane', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await seedStorage(page);
  await mockArchive(page);
  const calls = await mockProvider(page);
  await page.goto('./?view=scriptorium');
  await page
    .getByRole('button', { name: /Test workset/ })
    .first()
    .click();
  await page
    .getByRole('button', { name: new RegExp(LONG_TITLE) })
    .first()
    .click();
  const text = page.getByText(/^Full text Pneumonoultra/);
  await expect(text).toBeVisible();
  expect(await text.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(page.getByRole('button', { name: 'KI-Zusammenfassung' })).toBeInViewport();
  await page.getByRole('button', { name: 'Notizen', exact: true }).click();
  await expect(text).not.toBeVisible();
  expect(calls).toEqual([]);
});

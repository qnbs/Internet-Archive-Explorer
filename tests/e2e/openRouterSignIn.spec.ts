import { expect, type Page, test } from '@playwright/test';
import { mockArchive, seedStorage } from './support/archiveFixtures';

test.use({ trace: 'off', video: 'off', screenshot: 'off', serviceWorkers: 'block' });

async function mockSignIn(page: Page, mismatchedState = false) {
  const calls: string[] = [];
  const key = 'sk-or-v1-' + '0'.repeat(64);
  await page.route('https://openrouter.ai/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'authorization, content-type',
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    calls.push(url.pathname);
    expect(request.headers().referer).toBeUndefined();
    if (url.pathname === '/auth') {
      expect(url.searchParams.get('code_challenge_method')).toBe('S256');
      expect(url.searchParams.get('code_challenge')).toMatch(/^[A-Za-z0-9_-]{43}$/);
      const callback = new URL(url.searchParams.get('callback_url') ?? '');
      expect(callback.pathname).toBe(new URL(page.url()).pathname);
      expect([...callback.searchParams.keys()]).toEqual(['openrouter_callback']);
      callback.searchParams.set('code', 'fixture-code');
      callback.searchParams.set(
        'state',
        mismatchedState ? 'wrong' : (url.searchParams.get('state') ?? ''),
      );
      return route.fulfill({ status: 302, headers: { location: callback.href } });
    }
    if (url.pathname === '/api/v1/auth/keys') {
      expect(request.method()).toBe('POST');
      expect(request.headers().authorization).toBeUndefined();
      expect(request.postDataJSON()).toEqual({
        code: 'fixture-code',
        code_verifier: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
        code_challenge_method: 'S256',
      });
      return route.fulfill({ json: { key }, headers: cors });
    }
    if (url.pathname === '/api/v1/key') {
      expect(request.headers().authorization).toBe('Bearer ' + key);
      return route.fulfill({ json: { data: { usage: 0, limit: 1 } }, headers: cors });
    }
    return route.abort();
  });
  return calls;
}

async function openAiSettings(page: Page) {
  await page.getByRole('button', { name: 'KI-Funktionen', exact: true }).click({ timeout: 30_000 });
}

test('connects once on the Pages callback while AI settings are closed', async ({ page }) => {
  if (!process.env.CI) test.setTimeout(240_000);
  await seedStorage(page);
  await mockArchive(page);
  const calls = await mockSignIn(page);
  await page.goto('./?view=settings&return-marker=fixture');
  await openAiSettings(page);
  await page.locator('#ai-provider').click();
  await page.getByRole('button', { name: 'OpenRouter', exact: true }).click();
  expect(calls).toEqual([]);

  await page.getByRole('button', { name: 'Mit OpenRouter anmelden' }).click();
  await expect
    .poll(() => calls.slice(), { timeout: 30_000 })
    .toEqual(['/auth', '/api/v1/auth/keys', '/api/v1/key']);
  await expect(page.getByText('Über die OpenRouter-Anmeldung verbunden.')).toBeVisible();
  await expect(page.locator('#openrouter-key')).toHaveCount(0);
  const returnUrl = new URL(page.url());
  expect([...returnUrl.searchParams.entries()]).toEqual([
    ['view', 'settings'],
    ['return-marker', 'fixture'],
  ]);
  expect(calls).toEqual(['/auth', '/api/v1/auth/keys', '/api/v1/key']);

  await openAiSettings(page);
  await expect(page.getByText(/Schlüssel geprüft/)).toBeVisible();
  await page.getByRole('button', { name: 'Suche', exact: true }).click();
  await expect(page.locator('#openrouter-key')).toHaveCount(0);
  await openAiSettings(page);
  await expect(
    page.locator('#main-content').getByText('Über die OpenRouter-Anmeldung verbunden.'),
  ).toBeVisible();
  await page.reload();
  await openAiSettings(page);
  await expect(page.getByText(/Schlüssel geprüft/)).toHaveCount(0);
  await expect(page.locator('#openrouter-key')).toHaveValue('');
  expect(calls).toHaveLength(3);
});

test('cleans a mismatched OpenRouter callback without sending a code or key', async ({ page }) => {
  if (!process.env.CI) test.setTimeout(180_000);
  await seedStorage(page);
  await mockArchive(page);
  const calls = await mockSignIn(page, true);
  await page.goto('./?view=settings&return-marker=invalid-fixture');
  await openAiSettings(page);
  await page.locator('#ai-provider').click();
  await page.getByRole('button', { name: 'OpenRouter', exact: true }).click();
  await page.getByRole('button', { name: 'Mit OpenRouter anmelden' }).click();
  await expect(page.getByText(/Diese OpenRouter-Anmeldung ist nicht mehr gültig/)).toBeVisible({
    timeout: 30_000,
  });
  expect([...new URL(page.url()).searchParams.entries()]).toEqual([
    ['view', 'settings'],
    ['return-marker', 'invalid-fixture'],
  ]);
  expect(calls).toEqual(['/auth']);
  await openAiSettings(page);
  await expect(page.locator('#openrouter-key')).toBeVisible();
});

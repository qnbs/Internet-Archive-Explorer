import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register = () =>
      Promise.reject(new DOMException('Service worker disabled in E2E', 'NotSupportedError'));
  });
});

const labels = {
  settings: /Einstellungen|Settings/i,
  explore: /Entdecken|Explore/i,
  scriptorium: /Scriptorium/i,
  aiSection: /KI-Funktionen|AI Features/i,
  save: /Validieren & Speichern|Validate & Save/i,
  apiKeySaved: /Schlüssel gespeichert|Key saved/i,
  oauthOptional: /Optional:\s*Google OAuth/i,
  oauthLogin: /Mit Google anmelden|Sign in with Google/i,
};

async function waitForAppShell(page: import('@playwright/test').Page) {
  await expect(page.locator('#main-content')).toBeVisible({ timeout: 60_000 });
}

async function openSettings(page: import('@playwright/test').Page) {
  await page.goto('./?view=settings', { waitUntil: 'load', timeout: 60_000 });
  await waitForAppShell(page);
  await expect(page.getByRole('heading', { name: labels.settings })).toBeVisible({
    timeout: 60_000,
  });
}

test('@smoke API-Key kann gespeichert werden', async ({ page }) => {
  await openSettings(page);

  const aiSectionButton = page.getByRole('button', { name: labels.aiSection });
  await aiSectionButton.click();
  await expect(aiSectionButton).toHaveClass(/bg-accent-700|bg-accent-50|bg-accent-500\/20/);

  const apiInput = page.locator('#gemini-api-key-input');
  const keyValue = 'AIzaSySmokeTestKey_1234567890';
  await apiInput.fill(keyValue);
  await page.getByRole('button', { name: labels.save }).click();

  await expect(page.getByText(labels.apiKeySaved)).toBeVisible();
  await expect
    .poll(async () => page.evaluate(() => sessionStorage.getItem('gemini_api_key')))
    .toBe(keyValue);

  await page.reload();
  await openSettings(page);
  const aiSectionButtonAfterReload = page.getByRole('button', { name: labels.aiSection });
  await expect(aiSectionButtonAfterReload).not.toHaveClass(/bg-accent-700/);
  await aiSectionButtonAfterReload.click();
  await expect(aiSectionButtonAfterReload).toHaveClass(
    /bg-accent-700|bg-accent-50|bg-accent-500\/20/,
  );
  await expect(page.getByText(labels.apiKeySaved)).toBeVisible();
});

test('Optionaler OAuth-Login ist sichtbar', async ({ page }) => {
  await openSettings(page);

  await page.getByRole('button', { name: labels.aiSection }).click();
  await page.locator('summary', { hasText: labels.oauthOptional }).click();

  await expect(page.getByRole('button', { name: labels.oauthLogin })).toBeVisible();
});

test('@smoke Grundnavigation über Views funktioniert', async ({ page }) => {
  await page.goto('./?view=explore', { waitUntil: 'load', timeout: 60_000 });
  await waitForAppShell(page);
  await expect(page.getByText(/Popular this week|Beliebt diese Woche/i)).toBeVisible({
    timeout: 60_000,
  });

  await page.goto('./?view=scriptorium', { waitUntil: 'load', timeout: 60_000 });
  await waitForAppShell(page);
  await expect(page.getByRole('heading', { name: labels.scriptorium, level: 1 })).toBeVisible({
    timeout: 60_000,
  });

  await page.goto('./?view=settings', { waitUntil: 'load', timeout: 60_000 });
  await waitForAppShell(page);
  await expect(page.getByRole('heading', { name: labels.settings })).toBeVisible({
    timeout: 60_000,
  });
});

test('Desktop view content clears the fixed header', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./?view=movies', { waitUntil: 'load', timeout: 60_000 });
  await waitForAppShell(page);
  await expect(page.locator('#main-content > [role="status"][aria-busy="true"]')).toHaveCount(0, {
    timeout: 60_000,
  });
  await expect(page.locator('#main-content > [role="alert"]')).toHaveCount(0);
  await expect(page.locator('#main-content > *').first()).toBeVisible({ timeout: 60_000 });

  const headerBottom = await page.locator('header').evaluate((header) => {
    return header.getBoundingClientRect().bottom;
  });
  const contentTop = await page
    .locator('#main-content > *')
    .first()
    .evaluate((content) => {
      return content.getBoundingClientRect().top;
    });

  expect(contentTop).toBeGreaterThanOrEqual(headerBottom);
});

test('Tablet view keeps content clear of fixed bottom navigation', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto('./?view=movies', { waitUntil: 'load', timeout: 60_000 });
  await waitForAppShell(page);

  await expect(page.locator('#main-content')).toHaveCSS('padding-bottom', '96px');
});

test('Uploader-Hub zeigt Beitragende', async ({ page }) => {
  await page.goto('./?view=uploaderHub');
  await page.waitForSelector('#main-content', { timeout: 15_000 });

  // i18n: solange loadableTranslations lädt, liefert t() '' — einzelnes Namespace-Response reicht nicht.
  const hubH1 = page.locator('#main-content').getByRole('heading', { level: 1 });
  await expect(hubH1).toHaveText(/Uploader Hub|Uploader-Hub/, { timeout: 45_000 });

  await expect(
    page.getByRole('heading', { name: /Featured|Vorgestellte/i, level: 2 }),
  ).toBeVisible();
});

test('Storyteller fits inside a 390px mobile viewport without horizontal overflow', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('app-language', JSON.stringify('de'));
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./?view=storyteller', { waitUntil: 'load', timeout: 60_000 });
  await waitForAppShell(page);

  const heading = page.locator('#main-content').getByRole('heading', { level: 1 });
  await expect(heading).toHaveText(/Geschichtenerzähler/, { timeout: 60_000 });

  const submitButton = page.locator('#main-content button[type="submit"]');
  await expect(submitButton).toHaveText(/Geschichte generieren/, { timeout: 60_000 });

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);

  const box = await submitButton.boundingBox();
  expect(box).not.toBeNull();
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
});

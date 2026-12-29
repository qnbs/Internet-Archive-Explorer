import { expect, type Page, test } from '@playwright/test';

const docs = Array.from({ length: 40 }, (_, index) => ({
  identifier: `find-${index}`,
  title: `Find ${index}`,
  creator: 'Somebody',
  mediatype: 'movies',
  downloads: 5,
  publicdate: '2020-12-29',
}));

const start = async (page: Page, address: string) => {
  await page.route(
    (url) => url.hostname !== '127.0.0.1' && url.hostname !== 'localhost',
    (route) =>
      route.request().url().includes('advancedsearch')
        ? route.fulfill({
            json: { response: { numFound: docs.length, start: 0, docs } },
            headers: { 'access-control-allow-origin': '*' },
          })
        : route.fulfill({ status: 404, body: '' }),
  );
  await page.addInitScript(() => localStorage.setItem('app-language', '"en"'));
  await page.goto(address);
};

const area = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name, exact: true }).first();

test('back goes from area to area and does not leave the app', async ({ page }) => {
  await start(page, './');
  await area(page, 'Films').click();
  await area(page, 'Audio').click();
  await area(page, 'Books').click();
  await expect(page).toHaveURL(/view=books/);
  await page.goBack();
  await expect(page).toHaveURL(/view=audio/);
  await page.goBack();
  await expect(page).toHaveURL(/view=movies/);
  await page.goForward();
  await expect(page).toHaveURL(/view=audio/);
  await page.goBack();
  await page.goBack();
  await expect(area(page, 'Discover')).toHaveAttribute('aria-current', 'page');
});

test('back closes the open window first and then restores search, filter and place', async ({
  page,
}) => {
  await start(page, './?q=moon&mediaType=movies');
  const last = page.getByRole('article').nth(30);
  await last.scrollIntoViewIfNeeded();
  const place = await page.evaluate(() => window.scrollY);
  expect(place).toBeGreaterThan(300);

  await last.getByRole('button').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('searchbox')).toHaveValue('moon');

  await area(page, 'Audio').click();
  await expect(page).toHaveURL(/view=audio/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(/q=moon&mediaType=movies$/);
  await expect(page.getByRole('searchbox')).toHaveValue('moon');
  await expect
    .poll(() => page.evaluate((y) => Math.abs(window.scrollY - y), place))
    .toBeLessThan(60);
});

test('closing a window by its button leaves no extra step behind', async ({ page }) => {
  await start(page, './');
  await area(page, 'Films').click();
  await page
    .getByRole('button', { name: /Ctrl K|Command/i })
    .first()
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.goBack();
  await expect(page).not.toHaveURL(/view=/);
});

test('on a phone back closes the menu, and a page chosen there takes its place', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await start(page, './');
  const menuButton = page.getByRole('button', { name: 'Open menu' });
  const menu = page.getByRole('dialog');
  await menuButton.click();
  await expect(menu).toBeVisible();
  await page.goBack();
  await expect(menu).toBeHidden();
  await expect(menuButton).toBeVisible();

  await menuButton.click();
  await menu.getByRole('button', { name: 'Films', exact: true }).click();
  await expect(page).toHaveURL(/view=movies$/);
  await expect(menu).toBeHidden();
  await page.goBack();
  await expect(page).not.toHaveURL(/view=/);
  await expect(menu).toBeHidden();
});

test('a reload keeps the open find, and back still closes it first', async ({ page }) => {
  await start(page, './?view=movies');
  await page.getByRole('article').first().getByRole('button').first().click();
  await expect(page).toHaveURL(/modal=itemDetail/);
  await page.route('**/metadata/**', (route) =>
    route.fulfill({ json: { metadata: docs[0], files: [] } }),
  );
  await page.reload();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(/view=movies$/);
});

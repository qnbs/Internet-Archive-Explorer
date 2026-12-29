import { expect, test } from '@playwright/test';

test('a page shared from the phone opens in the web archive', async ({ page }) => {
  const asked: string[] = [];
  await page.route(
    (url) => url.hostname !== '127.0.0.1' && url.hostname !== 'localhost',
    (route) => {
      if (route.request().url().includes('/wayback/available')) asked.push(route.request().url());
      return route.fulfill({ status: 404, body: '' });
    },
  );
  await page.addInitScript(() => localStorage.setItem('app-language', '"en"'));
  // Android puts the address into the text and leaves `url` empty.
  await page.goto('./?title=A+page&text=Look%3A+https%3A%2F%2Fexample.com%2Fa');
  await expect(page).toHaveURL(/\?view=webArchive$/);
  await expect(page.getByRole('main').getByRole('textbox')).toHaveValue('https://example.com/a');
  await expect.poll(() => asked.length).toBeGreaterThan(0);
  expect(decodeURIComponent(asked[0])).toContain('example.com/a');
});

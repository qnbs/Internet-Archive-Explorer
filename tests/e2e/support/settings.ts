import { expect, type Page } from '@playwright/test';

/** Opens a section of the settings. On small screens the sections are behind a button. */
export const openSettingsSection = async (page: Page, name: string | RegExp) => {
  const main = page.locator('#main-content');
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 60_000 });
  const picker = main.getByRole('button', { name: /^(Bereich|Section):/ });
  const isPhone = await picker.isVisible();
  if (isPhone) await picker.click();
  const sections = isPhone ? page.getByRole('dialog') : main;
  await sections.getByRole('button', { name, exact: true }).click();
  await expect(main.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
};

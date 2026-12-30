import { expect, type Locator, type Page, test } from '@playwright/test';
import { LONG_TITLE, mockArchive, seedStorage } from './support/archiveFixtures';
import { findUnreachable } from './support/reachability';

/** The last entry is a phone whose on-screen keyboard leaves about half of the screen. */
const VIEWPORTS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'small phone', width: 390, height: 664 },
  { name: 'landscape phone', width: 844, height: 390 },
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'phone with keyboard', width: 390, height: 340 },
];

const PHONE = VIEWPORTS[1];

const topDialog = (page: Page) => page.locator('[role="dialog"][aria-modal="true"]').last();

const openByUrl = (query: string) => async (page: Page) => {
  await page.goto(`./?${query}`);
};

const openLibraryList = async (page: Page) => {
  await page.goto('./?view=library');
  await page.getByRole('button', { name: /^Regal:/ }).click();
  await page
    .getByRole('button', { name: /Alle Funde/ })
    .first()
    .click();
};

const openBulkAction = (title: RegExp) => async (page: Page) => {
  await openLibraryList(page);
  await page.getByRole('button', { name: 'Auswählen', exact: true }).click();
  await page.getByRole('button', { name: 'Alle auswählen' }).click();
  await page.getByTitle(title).click();
};

const openScriptorium = async (page: Page) => {
  await page.goto('./?view=scriptorium');
  await page
    .getByRole('button', { name: /Test workset/ })
    .first()
    .click();
};

const DIALOGS: Record<string, (page: Page) => Promise<void>> = {
  'item detail': openByUrl('modal=itemDetail&id=fixture-text'),
  'item detail, many files': async (page) => {
    await openByUrl('modal=itemDetail&id=fixture-audio')(page);
    await topDialog(page)
      .getByRole('tab', { name: /Dateien/ })
      .click();
  },
  'image detail': openByUrl('modal=imageDetail&id=fixture-image'),
  emulator: openByUrl('modal=emulator&id=fixture-software'),
  'book reader': openByUrl('modal=bookReader&id=fixture-text'),
  'command palette': openByUrl('modal=commandPalette'),
  'app install': openByUrl('modal=pwaInstall'),
  confirmation: openBulkAction(/^Löschen$/),
  'add to collection': openBulkAction(/Sammlung/),
  'add tags': openBulkAction(/Tags|Schlagw/),
  'magic organize': openBulkAction(/Magisch|KI|Organis/),
  'new collection': async (page) => {
    await page.goto('./?view=library');
    await page.getByRole('button', { name: /^Regal:/ }).click();
    await page
      .getByRole('button', { name: /newCollection|Neue Sammlung/ })
      .first()
      .click();
  },
  'add document': async (page) => {
    await openScriptorium(page);
    await page.getByRole('button', { name: /Dokument hinzufügen|addDocument/ }).click();
    await topDialog(page).getByRole('searchbox').fill('title');
    await expect(topDialog(page).getByText(LONG_TITLE).first()).toBeVisible();
  },
  'library detail': async (page) => {
    await openLibraryList(page);
    await page
      .getByRole('button', { name: new RegExp(LONG_TITLE) })
      .first()
      .click();
  },
  'AI archive detail': async (page) => {
    await page.goto('./?view=aiArchive');
    await page
      .getByRole('button', { name: /Summary/ })
      .first()
      .click();
  },
};

const expectSettled = async (dialog: Locator) => {
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.animate-spin')).toHaveCount(0);
};

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize(PHONE);
  await mockArchive(page);
  await seedStorage(page);
});

for (const [name, open] of Object.entries(DIALOGS)) {
  test(`dialog "${name}": all content is reachable on every screen`, async ({ page }) => {
    await open(page);
    const dialog = topDialog(page);
    await expectSettled(dialog);

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport);
      // Panes that sit next to the list on wide screens are not dialogs there. The dialog can
      // disappear a moment after the resize, so this is asked again with every try.
      const findInDialog = async () =>
        (await dialog.isVisible()) ? findUnreachable(dialog, 1_000).catch(String) : [];
      await expect.poll(findInDialog, { message: `unreachable on ${viewport.name}` }).toEqual([]);
    }
  });
}

test('text, notes and AI answers of a document are reachable on every screen', async ({ page }) => {
  await openScriptorium(page);
  await page
    .getByRole('button', { name: new RegExp(LONG_TITLE) })
    .first()
    .click();
  const main = page.getByRole('main');
  for (const pane of ['Lesen', 'Notizen', 'KI']) {
    await page.setViewportSize(PHONE);
    await main.getByRole('button', { name: pane, exact: true }).click();
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport);
      await expect
        .poll(() => findUnreachable(main, 1_000).catch(String), {
          message: `unreachable in ${pane} on ${viewport.name}`,
        })
        .toEqual([]);
    }
  }
});

test('the command palette keeps the keyboard focus inside', async ({ page }) => {
  await DIALOGS['command palette'](page);
  const palette = topDialog(page);
  await expectSettled(palette);
  for (const key of ['Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    await expect
      .poll(() => palette.evaluate((el) => el.contains(document.activeElement)), { message: key })
      .toBe(true);
  }
});

test('image detail shows a usable image viewer on every screen', async ({ page }) => {
  await DIALOGS['image detail'](page);
  const dialog = topDialog(page);
  await expectSettled(dialog);
  const stage = dialog.getByRole('img', { name: LONG_TITLE, exact: true }).first();
  // Its texts belong to another area than the start page behind it.
  await expect(dialog.getByRole('heading', { name: 'Bildnachweis' })).toBeAttached();

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await expect
      .poll(async () => (await stage.boundingBox())?.height ?? 0, { message: viewport.name })
      .toBeGreaterThan(viewport.height * 0.3);
  }
});

test('menu: every area is reachable on every screen, also after turning the phone', async ({
  page,
}) => {
  await page.goto('./');
  const openMenu = page.getByRole('button', { name: 'Menü öffnen' });
  const phoneMenu = page.getByRole('dialog', { name: 'Alle Bereiche' });
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    const hasSideNav = viewport.width >= 768;
    if (hasSideNav) await expect(phoneMenu).toHaveCount(0);
    else if (!(await phoneMenu.isVisible())) await openMenu.click();
    const menu = hasSideNav ? page.getByRole('navigation', { name: 'Alle Bereiche' }) : phoneMenu;
    await expect(menu).toBeInViewport();
    await expect
      .poll(() => findUnreachable(menu), { message: `unreachable on ${viewport.name}` })
      .toEqual([]);
  }
});

test('bottom bar: every name is whole on the narrowest phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  // The longest name in bold, because it is the current one.
  await page.goto('./?view=library');
  const names = page.getByRole('navigation', { name: 'Schnellzugriff' }).getByRole('button');
  await expect(names).toHaveCount(5);
  // What is hidden has no width, and so nothing that could be cut.
  for (const name of await names.locator('span').all()) {
    await expect(name).toBeVisible();
    await expect(name).toHaveText(/\S/);
  }
  const cut = await names
    .locator('span')
    .evaluateAll((all) =>
      all.flatMap((name) => (name.scrollWidth > name.clientWidth ? (name.textContent ?? '') : [])),
    );
  expect(cut).toEqual([]);
});

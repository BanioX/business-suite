import { expect, test } from '@playwright/test';
import { expectGoodPage, watchErrors } from './page-checks';

const VIEWS = [
  { name: '390', width: 390, height: 844 },
  { name: '820', width: 820, height: 1180 },
  { name: '1180', width: 1180, height: 820 },
  { name: '1440', width: 1440, height: 900 },
] as const;
const SCHEMES = ['light', 'dark'] as const;

for (const view of VIEWS) {
  for (const scheme of SCHEMES) {
    test.describe(`${view.name} px, ${scheme}`, () => {
      test.use({ viewport: { width: view.width, height: view.height }, colorScheme: scheme });

      test('demo: Heute, five places, list, entry, capture, settings', async ({ page }) => {
        const errors = watchErrors(page);
        await page.goto('/?demo');

        // Heute shows the card of the reference industry.
        await expect(page.getByRole('heading', { name: 'Heute' }).first()).toBeVisible({
          timeout: 15_000,
        });
        await expect(page.getByRole('link', { name: /Eintrag Beispiel/ }).first()).toBeVisible();
        await expectGoodPage(page, 'Heute');

        // The five places of the office (S-26): four links and «Erfassen» in the middle.
        for (const name of ['Heute', 'Aufträge', 'Kundschaft', 'Mehr']) {
          await expect(page.getByRole('link', { name, exact: true }).first()).toBeVisible();
        }
        await expect(page.getByRole('button', { name: 'Erfassen' }).first()).toBeVisible();

        // The capture sheet opens and closes.
        await page.getByRole('button', { name: 'Erfassen' }).first().click();
        await expect(page.getByRole('button', { name: 'Schliessen' }).first()).toBeVisible();
        await expectGoodPage(page, 'Erfassen');
        await page.getByRole('button', { name: 'Schliessen' }).first().click();

        // The list of the reference industry, then one entry.
        await page.goto('/muster/eintraege');
        await expect(page.getByRole('link', { name: /Eintrag Muster/ })).toBeVisible();
        await expectGoodPage(page, 'Liste');
        await page.getByRole('link', { name: /Eintrag Muster/ }).click();
        await expect(page).toHaveURL(/\/muster\/eintraege\/[0-9a-f-]+$/);
        await expectGoodPage(page, 'Eintrag');

        // Create an entry through «＋ Erfassen».
        await page.goto('/');
        await page.getByRole('button', { name: 'Erfassen' }).first().click();
        await page.getByRole('link', { name: 'Eintrag erfassen' }).last().click();
        await expect(page).toHaveURL(/\/muster\/eintraege\/neu$/);
        await expectGoodPage(page, 'Erfassen: Eintrag');
        const text = `Prüfung ${view.name} ${scheme}`;
        await page.locator('input:not([type="hidden"])').last().fill(text);
        await page.getByRole('button', { name: 'Eintrag speichern' }).click();
        // The form leads back to the list once the command is stored; going there earlier
        // could leave the page before the database has written the entry.
        await expect(page).toHaveURL(/\/muster\/eintraege$/);
        await expect(page.getByRole('link', { name: new RegExp(text) })).toBeVisible();

        // Settings: Daten.
        await page.goto('/einstellungen/daten');
        await expect(page.getByRole('button', { name: 'Sicherung erstellen' })).toBeVisible();
        await expectGoodPage(page, 'Einstellungen Daten');

        errors.expectNoErrors();
      });
    });
  }
}

test('offline: after the first load the app still starts', async ({ page, context }) => {
  const errors = watchErrors(page);
  await page.goto('/?demo');
  await expect(page.getByRole('heading', { name: 'Heute' }).first()).toBeVisible({
    timeout: 15_000,
  });
  // The service worker precaches the app; wait until it controls the page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Heute' }).first()).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole('link', { name: /Eintrag Beispiel/ }).first()).toBeVisible();
  errors.expectNoErrors();
});

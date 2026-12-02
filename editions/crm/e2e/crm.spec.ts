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

      test('demo: Heute, five places, customers, a customer, capture, settings', async ({
        page,
      }) => {
        const errors = watchErrors(page);
        await page.goto('/?demo');

        // Heute shows the next steps that are due.
        await expect(page.getByRole('heading', { name: 'Heute' }).first()).toBeVisible({
          timeout: 15_000,
        });
        await expect(page.getByRole('link', { name: /Offerte nachfassen/ }).first()).toBeVisible();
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

        // The place «Kundschaft», a search, then one customer.
        await page.goto('/kundschaft');
        await expect(page.getByRole('link', { name: /Beispiel Treuhand GmbH/ })).toBeVisible();
        await expectGoodPage(page, 'Kundschaft');
        await page.getByRole('textbox', { name: 'Suchen' }).fill('musterdorf');
        await expect(page.getByRole('link', { name: /Hauswartung Beispiel/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Beispiel Treuhand GmbH/ })).toHaveCount(0);
        await page.getByRole('link', { name: /Hauswartung Beispiel/ }).click();
        await expect(page).toHaveURL(/\/kundschaft\/[0-9a-f-]+$/);
        await expect(
          page.getByRole('heading', { level: 1, name: 'Hauswartung Beispiel' }),
        ).toBeVisible();
        await expectGoodPage(page, 'Kundschaft: Detail');

        // A note stays in the history.
        await page.getByRole('textbox', { name: 'Notiz' }).fill(`Anruf ${view.name} ${scheme}`);
        await page.getByRole('button', { name: 'Notiz speichern' }).click();
        await expect(page.getByText(`Anruf ${view.name} ${scheme}`)).toBeVisible();

        // A new customer through «＋ Erfassen».
        await page.goto('/');
        await page.getByRole('button', { name: 'Erfassen' }).first().click();
        await page.getByRole('link', { name: 'Kundschaft erfassen' }).last().click();
        await expect(page).toHaveURL(/\/kundschaft\/neu$/);
        await expectGoodPage(page, 'Erfassen: Kundschaft');
        const name = `Prüfung ${view.name} ${scheme} AG`;
        await page.getByRole('textbox', { name: 'Name der Firma' }).fill(name);
        await page.getByRole('textbox', { name: /Telefon/ }).fill('044 000 00 09');
        await page.getByRole('button', { name: 'Speichern' }).click();
        // The form leads to the new customer once the command is stored.
        await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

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
  await expect(page.getByRole('link', { name: /Offerte nachfassen/ }).first()).toBeVisible();
  errors.expectNoErrors();
});

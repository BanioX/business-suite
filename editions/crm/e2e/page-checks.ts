import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** What every page of the edition must satisfy, in every view and both colour schemes. */
export async function expectGoodPage(page: Page, where: string): Promise<void> {
  const axe = await new AxeBuilder({ page }).analyze();
  const bad = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(
    bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    `axe on ${where}`,
  ).toEqual([]);

  const measured = await page.evaluate(() => {
    const doc = document.documentElement;
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    };
    const describe = (el: Element) =>
      `${el.tagName.toLowerCase()}[${(el.getAttribute('aria-label') ?? el.textContent).trim().slice(0, 30)}]`;
    const small = [...document.querySelectorAll('a[href], button, select, [role="button"]')]
      .filter((el) => visible(el) && !el.closest('.skip-link') && !el.matches('a[href="#content"]'))
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width < 43.5 || r.height < 43.5;
      })
      .map(describe);
    const smallFields = [...document.querySelectorAll('input, select, textarea')]
      .filter(
        (el) =>
          visible(el) && !['hidden', 'checkbox', 'radio'].includes((el as HTMLInputElement).type),
      )
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
      .map(describe);
    return { sideways: doc.scrollWidth - doc.clientWidth, small, smallFields };
  });
  expect(measured.sideways, `sideways scroll on ${where}`).toBeLessThanOrEqual(0);
  expect(measured.small, `targets under 44 px on ${where}`).toEqual([]);
  expect(measured.smallFields, `fields under 16 px on ${where}`).toEqual([]);
}

/** Collects console errors and page errors; `expectNoErrors` fails on any. */
export function watchErrors(page: Page): { expectNoErrors: () => void } {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`));
  return {
    expectNoErrors: () => {
      expect(errors).toEqual([]);
    },
  };
}

import { DE_CH_TEXT_RULES, textProblems } from '@onestrand/testing';
import { describe, expect, it } from 'vitest';
import { defaultPdfCatalogues, pdfMessages, pdfTexts } from '../src/index';

describe('the texts of the PDF', () => {
  // The «du» branch and everything outside the address branches follow the rules of de-CH; the
  // «Sie» branch is the other form of address (open decision S-07) and cannot follow the rule of «du».
  const { address, ...form } = pdfMessages.form;
  const catalogue = { ...pdfMessages, form: { ...form, address: { du: address.du } } };

  it('follow the rules of de-CH: du, ss, no exclamation mark', () => {
    expect(textProblems(catalogue, { rules: DE_CH_TEXT_RULES, productNames: [] })).toEqual([]);
  });

  it('keep the two forms of address side by side with the same keys', () => {
    expect(Object.keys(address.sie)).toEqual(Object.keys(address.du));
  });

  it('take the language of the document, de-CH by default and as a fallback', () => {
    expect(pdfTexts()).toBe(defaultPdfCatalogues.forLanguage('de-CH'));
    expect(pdfTexts('fr-CH').page(2, 3)).toBe('Seite 2 von 3');
  });
});

describe('the texts of the document view', () => {
  it('follow the rules of de-CH too', async () => {
    const { viewMessages } = await import('../src/web/index');
    expect(textProblems(viewMessages, { rules: DE_CH_TEXT_RULES, productNames: [] })).toEqual([]);
  });
});

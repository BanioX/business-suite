import { textProblems } from '@onestrand/testing';
import { describe, expect, it } from 'vitest';
import { customersMessages, customersWeb } from '../src/web';

describe('the web half of the customers', () => {
  it('fills the place «Kundschaft» with its pages, a capture action and a card in «Heute»', () => {
    expect(customersWeb.owner).toBe('module');
    expect(customersWeb.routes.map(({ path }) => path)).toEqual([
      'kundschaft',
      'kundschaft/neu',
      'kundschaft/:customerId',
      'kundschaft/:customerId/bearbeiten',
    ]);
    expect(customersWeb.capture.map(({ path }) => path)).toEqual(['/kundschaft/neu']);
    expect(customersWeb.today.map(({ band }) => band)).toEqual(['today']);
  });

  it('names its module and function, and writes de-CH with «du» and «ss»', () => {
    expect(customersMessages.modules.customers.name).toBe('Kundschaft');
    expect(customersMessages.features.customers.summary).toMatch(/^Du /);
    expect(textProblems(customersMessages)).toEqual([]);
  });
});

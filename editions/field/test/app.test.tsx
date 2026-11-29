import 'fake-indexeddb/auto';
import { screen } from '@testing-library/react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';

describe('the app', () => {
  it('starts on an empty device with the demo business and shows «Heute» with the card of muster', async () => {
    window.history.pushState({}, '', '/?demo');
    render(<App />);
    expect(await screen.findByRole('list', { name: 'Journal heute' })).toBeTruthy();
    expect(await screen.findByText('Eintrag Beispiel')).toBeTruthy();
  });
});

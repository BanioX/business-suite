import 'fake-indexeddb/auto';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';

describe('the app', () => {
  it('starts on an empty device with the demo business and shows the due next steps in «Heute»', async () => {
    window.history.pushState({}, '', '/?demo');
    render(<App />);
    expect(await screen.findByRole('list', { name: 'Nächste Schritte' })).toBeTruthy();
    expect(await screen.findByText(/Offerte nachfassen/)).toBeTruthy();
  });
});

import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeWorld } from './support';

describe('who sees the journal', () => {
  it('shows a person without the function in no place: no entry in the bar, no card, no section', async () => {
    const world = await makeWorld();
    world.show('outsider', '/');
    expect(await screen.findByRole('heading', { name: 'Heute' })).toBeTruthy();
    expect(screen.queryByText('Journal heute')).toBeNull();
    expect(screen.queryByText('Halte fest, was heute im Betrieb geschah.')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Journal' })).toBeNull();
  });

  it('answers with «Diese Seite gibt es nicht» when the address is typed anyway', async () => {
    const world = await makeWorld();
    world.show('outsider', '/muster/eintraege');
    expect(await screen.findByText(/gibt es nicht/)).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Journal' })).toBeNull();
  });

  it('lets a member of staff record entries but never read the others', async () => {
    const world = await makeWorld();
    world.show('staff', '/muster/eintraege');
    expect(
      await screen.findByText('Das ganze Journal siehst du nur mit dem Recht «Journal einsehen».'),
    ).toBeTruthy();
    expect(screen.queryByText('Eintrag Muster')).toBeNull();
  });

  it('keeps the card of «Heute» quiet for a member of staff', async () => {
    const world = await makeWorld();
    world.show('staff', '/');
    expect(
      await screen.findByText('Das Journal siehst du mit dem Recht «Journal einsehen».'),
    ).toBeTruthy();
    expect(screen.queryByText('Eintrag Beispiel')).toBeNull();
  });
});

import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { neutralTheme } from '@onestrand/ui';
import { useDocumentBase } from '../src';
import { makeWorld } from './fake';

function Probe() {
  const base = useDocumentBase();
  return (
    <p>{`${base.letterhead?.name ?? 'lädt'}|${base.letterhead?.lines.join('/') ?? ''}|${String(base.theme === neutralTheme)}`}</p>
  );
}

describe('sections on a page of the platform', () => {
  it('shows the sections of «Heute» whose function is on and whose level the person reaches', async () => {
    const world = await makeWorld();
    world.show('owner', '/');
    expect(await screen.findByText('Abschnitt Heute')).toBeTruthy();
    expect(screen.getByText('Abschnitt Leitung')).toBeTruthy();
  });

  it('hides a section above the level of the person, of a function that is off, and of another page', async () => {
    const world = await makeWorld();
    world.show('staff', '/');
    expect(await screen.findByText('Abschnitt Heute')).toBeTruthy();
    expect(screen.queryByText('Abschnitt Leitung')).toBeNull();
    expect(screen.queryByText('Abschnitt aus')).toBeNull();
    expect(screen.queryByText('Abschnitt Kundschaft')).toBeNull();
  });
});

describe('useDocumentBase', () => {
  it('gives the neutral theme without an edition theme, and the business name as the letterhead', async () => {
    const world = await makeWorld();
    world.within('owner', <Probe />);
    expect(await screen.findByText('Betrieb Muster||true')).toBeTruthy();
  });
});

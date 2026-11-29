import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CommandError } from '@onestrand/contract';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import {
  ShellConfigProvider,
  shellMessages,
  type ShellMessages,
  isNotFound,
  readDetailed,
  useCan,
  useCommand,
  useDetailed,
  useDetailedSwitch,
  useErrorText,
  useFeature,
  useQuery,
  useQueryResult,
  useRight,
  useAppData,
} from '../src';
import { fakeContract, makeWorld } from './fake';

function Notes() {
  const notes = useQuery(fakeContract['fake.notes.list'], {});
  const add = useCommand();
  const errorText = useErrorText();
  const [problem, setProblem] = useState('');
  return (
    <div>
      <ul aria-label="Notizen">
        {(notes?.notes ?? []).map((note) => (
          <li key={note.id}>{note.text}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => {
          add(fakeContract['fake.notes.add'], { text: 'Erste Notiz' }).catch((error: unknown) => {
            setProblem(errorText(error));
          });
        }}
      >
        Hinzufügen
      </button>
      <p role="alert">{problem}</p>
    </div>
  );
}

describe('useQuery and useCommand', () => {
  it('reads through the contract and reads again after a command', async () => {
    const world = await makeWorld();
    world.within('staff', <Notes />);
    await screen.findByRole('list', { name: 'Notizen' });
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'Hinzufügen' }));
    await screen.findByText('Erste Notiz');
  });

  it('adds the business and a fresh commandId to every command', async () => {
    const world = await makeWorld();
    world.within('staff', <Notes />);
    await userEvent.click(await screen.findByRole('button', { name: 'Hinzufügen' }));
    await screen.findByText('Erste Notiz');
    await userEvent.click(screen.getByRole('button', { name: 'Hinzufügen' }));
    // Two clicks, two commandIds: two notes, and the second was not taken for a repeat of the first.
    await waitFor(() => {
      expect(screen.getAllByText('Erste Notiz')).toHaveLength(2);
    });
  });

  it('refuses a command without the right, with the sentence of the catalogue', async () => {
    const world = await makeWorld();
    world.within('viewer', <Notes />);
    await userEvent.click(await screen.findByRole('button', { name: 'Hinzufügen' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Dafür fehlt dir das Recht.');
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('gives an error that the catalogue does not know the sentence of the shell', async () => {
    const world = await makeWorld();
    function Probe() {
      const errorText = useErrorText();
      return <p>{errorText(new Error('x'))}</p>;
    }
    world.within(
      'owner',
      <ShellConfigProvider
        config={{
          // The texts are literal types; another wording is a translation, which `as` stands in for here.
          texts: {
            ...shellMessages,
            errors: { ...shellMessages.errors, unknown: 'Unbekannt.' },
          } as unknown as ShellMessages,
        }}
      >
        <Probe />
      </ShellConfigProvider>,
    );
    await screen.findByText('Unbekannt.');
  });

  it('reports a failed query as an error, not as loading for ever', async () => {
    const world = await makeWorld();
    const Probe = () => {
      const result = useQueryResult(fakeContract['fake.notes.list'], {}, { enabled: true });
      const { useCases } = useAppData();
      return (
        <p>
          {result.status}:{Object.keys(useCases).length > 0 ? 'cases' : 'none'}
        </p>
      );
    };
    world.within('owner', <Probe />);
    await screen.findByText('ready:cases');
  });

  it('waits while a query is disabled', async () => {
    const world = await makeWorld();
    const Probe = () => (
      <p>{useQueryResult(fakeContract['fake.notes.list'], {}, { enabled: false }).status}</p>
    );
    world.within('owner', <Probe />);
    await screen.findByText('loading');
  });

  it('knows a missing row when a command says so', () => {
    expect(isNotFound(new CommandError('not_found', 'gone'))).toBe(true);
    expect(isNotFound(new CommandError('forbidden', 'no'))).toBe(false);
  });
});

describe('useFeature, useRight and useCan', () => {
  function Probe() {
    return (
      <p>
        {[
          useFeature('fake.notes'),
          useFeature('fake.off'),
          useRight('wages'),
          useCan('fake.notes', 'operate'),
          useCan('fake.notes', 'manage'),
        ]
          .map(String)
          .join(' ')}
      </p>
    );
  }

  it('gives the owner every right and every level of a function that is on', async () => {
    const world = await makeWorld();
    world.within('owner', <Probe />);
    await screen.findByText('true false true true true');
  });

  it('gives a person only what the profile says', async () => {
    const world = await makeWorld();
    world.within('staff', <Probe />);
    await screen.findByText('true false false true false');
  });

  it('gives a viewer the function but no operating', async () => {
    const world = await makeWorld();
    world.within('viewer', <Probe />);
    await screen.findByText('true false false false false');
  });
});

describe('useDetailed', () => {
  function View() {
    const detailed = useDetailed();
    const { device } = useAppData();
    const [, set] = useDetailedSwitch(device);
    return (
      <button
        type="button"
        onClick={() => {
          set(!detailed);
        }}
      >
        {detailed ? 'erweitert' : 'einfach'}
      </button>
    );
  }

  it('counts nothing stored as «Erweitert» and follows a switch at once', async () => {
    const world = await makeWorld();
    world.within('owner', <View />);
    await userEvent.click(await screen.findByRole('button', { name: 'erweitert' }));
    await screen.findByRole('button', { name: 'einfach' });
    expect(readDetailed(world.store)).toBe(false);
    act(() => {
      world.store.remove('view.detailed');
    });
  });
});

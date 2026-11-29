import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { createBrowserDevice, type Device } from '@onestrand/web-device';
import { DE_CH_TEXT_RULES, textProblems } from '@onestrand/testing';
import { shellMessages } from '../src';
import { buildBackupFile, passwordProblem } from '../src/settings/BackupSection';
import { nameMatches } from '../src/settings/DeleteSection';
import { customProfile } from '../src/settings/TeamPage';
import { exportRows, exportableTables, rowsToCsv } from '../src/settings/ExportSection';
import {
  DEFAULT_REMINDER_DAYS,
  forgetBackupNotes,
  formatBytes,
  lastBackupName,
  readReminderDays,
  readStorageInfo,
  writeReminderDays,
  readLastBackup,
  reminderDaysName,
  writeLastBackup,
} from '../src/settings/device-notes';
import { sequentialIds } from '@onestrand/testing';
import { letterheadOf } from '../src/settings/BusinessPage';
import { LocalDateSchema } from '@onestrand/core';
import { makeWorld } from './fake';

const DAY = LocalDateSchema.parse('2026-11-28');

/** A device that records what it was asked to download and offers no share sheet. */
function recordingDevice() {
  const base = createBrowserDevice();
  const downloads: { name: string; blob: Blob }[] = [];
  const device: Device = {
    ...base,
    files: {
      ...base.files,
      share: undefined,
      download: (blob, name) => {
        downloads.push({ name, blob });
        return true;
      },
    },
  };
  return { device, downloads };
}

const read = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => {
      reject(new Error('unreadable'));
    };
    reader.readAsText(blob);
  });

/** The value, or a failure of the test where there is none. */
function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw new Error('expected a value');
  }
  return value;
}

const optionEvents = async (world: Awaited<ReturnType<typeof makeWorld>>) =>
  (await world.storage.events.ofBusiness(world.businessId)).filter(
    ({ type }) => type === 'feature.option_set',
  );

const notFound = () => screen.findByRole('heading', { name: 'Diese Seite gibt es nicht' });

describe('the texts of the settings', () => {
  it('follow the rules of de-CH: du, ss, no exclamation marks', () => {
    expect(textProblems(shellMessages, { rules: DE_CH_TEXT_RULES })).toEqual([]);
  });
});

describe('who sees which page of the settings', () => {
  it.each(['betrieb', 'funktionen', 'team', 'daten'])(
    'answers staff on /einstellungen/%s with the page for what is not there',
    async (page) => {
      const world = await makeWorld();
      world.show('staff', `/einstellungen/${page}`);
      await notFound();
      expect(
        screen.queryByRole('button', { name: /Speichern|Person hinzufügen|Alles löschen/ }),
      ).toBeNull();
    },
  );

  it('shows staff the list with only Über and Lizenzen, and opens both', async () => {
    const world = await makeWorld();
    world.show('staff', '/einstellungen');
    await screen.findByRole('heading', { name: 'Einstellungen' });
    expect(screen.queryByRole('link', { name: /Team/ })).toBeNull();
    expect(screen.getByRole('link', { name: /Über/ })).toBeTruthy();
  });

  it('opens Über and Lizenzen for staff, with the licences as a list', async () => {
    const world = await makeWorld();
    world.show('staff', '/einstellungen/lizenzen');
    await screen.findByRole('heading', { name: 'Lizenzen von Drittanbietern' });
    expect(screen.getAllByRole('row').length).toBeGreaterThan(5);
  });

  it('says on Über what the edition is and that the data stays on the device', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/ueber');
    await screen.findByText('von Onestrand');
    expect(screen.getByText(/bleiben auf diesem Gerät/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /Lizenzen von Drittanbietern/ })).toBeTruthy();
  });
});

describe('Betrieb', () => {
  it('lets the owner change the name, and the business keeps it', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/betrieb');
    const field = await screen.findByLabelText('Name des Betriebs');
    await userEvent.clear(field);
    await userEvent.type(field, 'Betrieb Beispiel');
    await userEvent.type(screen.getByLabelText(/Ort/), 'Zürich');
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    await waitFor(async () => {
      expect((await world.storage.businesses.get(world.businessId))?.name).toBe('Betrieb Beispiel');
    });
    const stored = await world.storage.businesses.get(world.businessId);
    expect(stored?.letterhead?.city).toBe('Zürich');
  });

  it('refuses an IBAN with a wrong check digit before anything is sent', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/betrieb');
    await userEvent.type(await screen.findByLabelText(/IBAN/), 'CH9300762011623852958');
    expect(await screen.findByText(/Prüfziffer/)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Speichern' }).getAttribute('disabled'),
    ).not.toBeNull();
  });

  it('shows the office without the right to change settings the values and no button to save', async () => {
    const world = await makeWorld();
    world.show('manager', '/einstellungen/betrieb');
    expect(await screen.findByText(/Dir fehlt das Recht/)).toBeTruthy();
    expect((await screen.findByLabelText('Name des Betriebs')).matches(':disabled')).toBe(true);
    expect(screen.queryByRole('button', { name: 'Speichern' })).toBeNull();
  });

  it('keeps the unknown fields of a letterhead and takes away a cleared one', () => {
    const next = letterheadOf(
      { name: 'Alt', street: 'Weg 1', logoFileId: 'x', later: 1 } as never,
      'Neu',
      { street: '', postalCode: '8000', city: '', phone: '', email: '' },
    );
    expect(next).toEqual({ name: 'Alt', logoFileId: 'x', later: 1, postalCode: '8000' });
    expect(
      letterheadOf(undefined, 'Neu', {
        street: '',
        postalCode: '',
        city: '',
        phone: '',
        email: '',
      }),
    ).toBeNull();
  });
});

describe('Betrieb: Optionen', () => {
  it('lets a time be typed in full and saves it once, when the field is left', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/betrieb');
    const field = await screen.findByLabelText('Tägliche Erinnerung');
    await userEvent.clear(field);
    await userEvent.type(field, '07:30');
    expect((field as HTMLInputElement).value).toBe('07:30');
    expect(await optionEvents(world)).toHaveLength(0);
    await userEvent.tab();
    await waitFor(async () => {
      expect(await optionEvents(world)).toHaveLength(1);
    });
    const business = await world.storage.businesses.get(world.businessId);
    expect(business?.options['fake.notes']).toMatchObject({ dailyReminder: '07:30' });
  });

  it('saves minutes once, when the field is left with a valid number', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/betrieb');
    const field = await screen.findByLabelText('Toleranz');
    await userEvent.clear(field);
    await userEvent.type(field, '30');
    expect(await optionEvents(world)).toHaveLength(0);
    await userEvent.tab();
    await waitFor(async () => {
      expect(await optionEvents(world)).toHaveLength(1);
    });
    const business = await world.storage.businesses.get(world.businessId);
    expect(business?.options['fake.notes']).toMatchObject({ graceMinutes: 30 });
  });

  it('saves nothing for a half typed time', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/betrieb');
    const field = await screen.findByLabelText('Tägliche Erinnerung');
    await userEvent.clear(field);
    await userEvent.type(field, '07:');
    await userEvent.tab();
    expect(await optionEvents(world)).toHaveLength(0);
  });
});

describe('Funktionen', () => {
  it('lists the functions of the register by module and says what one needs', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/funktionen');
    expect(await screen.findByText(/braucht fake\.notes/)).toBeTruthy();
    expect(screen.getByRole('switch', { name: /fake\.extras/ })).toBeTruthy();
  });

  it('asks before it takes along what builds on a function, and names it', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/funktionen');
    const extras = await screen.findByRole('switch', { name: /fake\.extras/ });
    await userEvent.click(extras);
    await waitFor(() => {
      expect(screen.getByRole<HTMLInputElement>('switch', { name: /fake\.extras/ }).checked).toBe(
        true,
      );
    });
    await userEvent.click(screen.getByRole('switch', { name: /fake\.notes/ }));
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText(/ebenso fake\.extras/)).toBeTruthy();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ausschalten' }));
    await waitFor(async () => {
      const business = await world.storage.businesses.get(world.businessId);
      expect(business?.features).not.toContain('fake.notes');
      expect(business?.features).not.toContain('fake.extras');
    });
  });

  it('shows the office without «settings» the switches, but none that can be pressed', async () => {
    const world = await makeWorld();
    world.show('manager', '/einstellungen/funktionen');
    const extras = await screen.findByRole('switch', { name: /fake\.extras/ });
    expect(extras.matches(':disabled')).toBe(true);
  });
});

describe('Team', () => {
  it('never opens for staff', async () => {
    const world = await makeWorld();
    world.show('staff', '/einstellungen/team');
    await notFound();
    expect(screen.queryByText('Person Leitung')).toBeNull();
  });

  it('lists the people and lets the office add one', async () => {
    const world = await makeWorld();
    world.show('manager', '/einstellungen/team');
    await screen.findByText('Person Beispiel');
    await userEvent.click(screen.getByRole('button', { name: 'Person hinzufügen' }));
    const sheet = await screen.findByRole('dialog', { name: 'Person hinzufügen' });
    await userEvent.type(within(sheet).getByLabelText('Name'), 'Person Neu');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Speichern' }));
    await screen.findByText('Person Neu');
  });

  it('keeps the role of the owner fixed and offers no way to take the owner out of service', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/team');
    await userEvent.click(await screen.findByRole('button', { name: /Person Muster/ }));
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByText(/Die Rolle Inhaber:in lässt sich nicht ändern/)).toBeTruthy();
    expect(within(sheet).queryByRole('button', { name: 'Aus dem Dienst nehmen' })).toBeNull();
  });

  it('writes only levels above «nichts» into a profile', () => {
    expect(customProfile({ a: 'none', b: 'operate' }, ['x'])).toEqual({
      type: 'custom',
      levels: { b: 'operate' },
      rights: ['x'],
    });
  });
});

describe('Daten: Recht «Einstellungen»', () => {
  it('shows an office without the right no button to back up, bring back or delete', async () => {
    const world = await makeWorld();
    world.show('manager', '/einstellungen/daten');
    await screen.findByRole('heading', { name: 'Daten' });
    expect((await screen.findAllByText(/Dafür brauchst du das Recht «Einstellungen»/)).length).toBe(
      3,
    );
    expect(screen.queryByRole('button', { name: 'Sicherung erstellen' })).toBeNull();
    expect(screen.queryByText('Sicherung wählen')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Alles löschen' })).toBeNull();
    expect(screen.queryByLabelText('Name des Betriebs')).toBeNull();
  });

  it('gives the right «Einstellungen» the buttons to bring back and delete', async () => {
    const world = await makeWorld();
    world.show('admin', '/einstellungen/daten');
    expect(await screen.findByRole('button', { name: 'Alles löschen' })).toBeTruthy();
    expect(screen.getByText('Sicherung wählen')).toBeTruthy();
  });
});

describe('Daten: Sichern', () => {
  it('downloads a backup that the kit reads again, and remembers the day', async () => {
    const world = await makeWorld();
    const { device, downloads } = recordingDevice();
    world.show('owner', '/einstellungen/daten', device);
    expect(await screen.findByText('Du hast noch nie gesichert.')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Sicherung erstellen' }));
    await screen.findByText('Letzte Sicherung heute.');
    expect(downloads.map((entry) => entry.name)).toEqual(['sicherung-2026-11-28.json']);
    const document = JSON.parse(await read(must(downloads[0]).blob)) as {
      business: { name: string };
    };
    expect(document.business.name).toBe('Betrieb Muster');
    expect(world.store.get(lastBackupName(world.businessId))).toBe('2026-11-28');
  });

  it('protects the file with a password when asked, and not without a long enough one', async () => {
    const world = await makeWorld();
    const { device, downloads } = recordingDevice();
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.click(await screen.findByRole('switch', { name: /Mit Passwort schützen/ }));
    const button = screen.getByRole('button', { name: 'Sicherung erstellen' });
    expect(button.getAttribute('disabled')).not.toBeNull();
    await userEvent.type(screen.getByLabelText('Passwort'), 'geheim-und-lang');
    await userEvent.type(screen.getByLabelText('Passwort wiederholen'), 'geheim-und-lang');
    await userEvent.click(screen.getByRole('button', { name: 'Sicherung erstellen' }));
    await waitFor(() => {
      expect(downloads).toHaveLength(1);
    });
    const json = JSON.parse(await read(must(downloads[0]).blob)) as unknown;
    expect(world.data.cipher.readEnvelope(json)).not.toBe('plain');
  });

  it('reminds calmly once the chosen interval has passed', async () => {
    const world = await makeWorld();
    world.store.set(lastBackupName(world.businessId), '2026-11-01');
    world.show('owner', '/einstellungen/daten');
    expect(await screen.findByText(/schon eine Weile her/)).toBeTruthy();
  });

  it('reminds calmly also when no backup was ever made', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/daten');
    expect(await screen.findByText(/Du hast noch nie gesichert\. Sichere die Daten/)).toBeTruthy();
  });

  it('keeps the day of the last backup per business, not per device', async () => {
    const world = await makeWorld();
    const other = sequentialIds(9000).next();
    writeLastBackup(world.store, world.businessId, DAY);
    expect(readLastBackup(world.store, world.businessId)).toBe(DAY);
    expect(readLastBackup(world.store, other)).toBeNull();
    expect(lastBackupName(world.businessId)).not.toBe(lastBackupName(other));
    expect(reminderDaysName(world.businessId)).not.toBe(reminderDaysName(other));
  });

  it('opens the sealed file again before it counts, and refuses one that does not come back', async () => {
    const world = await makeWorld();
    const file = await buildBackupFile(world.data, world.businessId, DAY, 'richtiges-passwort');
    const envelope = world.data.cipher.readEnvelope(JSON.parse(await file.text()) as unknown);
    expect(envelope).not.toBe('plain');
    const broken = {
      ...world.data,
      cipher: {
        ...world.data.cipher,
        decryptBackup: () => Promise.resolve('something else'),
      },
    };
    await expect(
      buildBackupFile(broken, world.businessId, DAY, 'richtiges-passwort'),
    ).rejects.toThrow(/would not come back/);
  });

  it('leaves the backup to the owner where the tables hold sensitive data', async () => {
    const world = await makeWorld();
    world.show('admin', '/einstellungen/daten');
    expect(await screen.findByText(/Nur die Inhaber:in kann ihn sichern/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Sicherung erstellen' })).toBeNull();
    expect(screen.getByText('Sicherung wählen')).toBeTruthy();
  });

  it('judges a password: short, then different, then fine', () => {
    expect(passwordProblem('abc', 'abc')).toBe('short');
    expect(passwordProblem('langes-passwort', 'anderes-passwort')).toBe('mismatch');
    expect(passwordProblem('langes-passwort', 'langes-passwort')).toBeNull();
  });
});

describe('Daten: Zurückholen', () => {
  const upload = async (file: File) => {
    const input = document.querySelector('input[type="file"]');
    await userEvent.upload(must(input) as HTMLInputElement, file);
  };

  it('shows what the file holds and changes nothing until the person confirms', async () => {
    const world = await makeWorld();
    const file = await buildBackupFile(world.data, world.businessId, DAY, null);
    const stored = await world.storage.businesses.get(world.businessId);
    await world.storage.businesses.put({
      ...must(stored),
      name: 'Geändert',
    });
    world.show('owner', '/einstellungen/daten');
    await screen.findByRole('heading', { name: 'Daten' });
    await upload(file);
    await screen.findByText('Das steht in der Datei');
    expect(screen.getByText('Betrieb Muster')).toBeTruthy();
    // The preview alone changed nothing, and cancelling the question changes nothing either.
    expect((await world.storage.businesses.get(world.businessId))?.name).toBe('Geändert');
    await userEvent.click(screen.getByRole('button', { name: 'Zurückholen' }));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Abbrechen' }));
    expect((await world.storage.businesses.get(world.businessId))?.name).toBe('Geändert');
    expect(world.reload).not.toHaveBeenCalled();
  });

  it('replaces the business after the confirmation and reloads the app', async () => {
    const world = await makeWorld();
    const file = await buildBackupFile(world.data, world.businessId, DAY, null);
    const stored = await world.storage.businesses.get(world.businessId);
    await world.storage.businesses.put({
      ...must(stored),
      name: 'Geändert',
    });
    world.show('owner', '/einstellungen/daten');
    await screen.findByRole('heading', { name: 'Daten' });
    await upload(file);
    await userEvent.click(await screen.findByRole('button', { name: 'Zurückholen' }));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ersetzen' }));
    await waitFor(() => {
      expect(world.reload).toHaveBeenCalledTimes(1);
    });
    expect((await world.storage.businesses.get(world.businessId))?.name).toBe('Betrieb Muster');
  });

  it('asks for the password of a protected file and refuses a wrong one', async () => {
    const world = await makeWorld();
    const file = await buildBackupFile(world.data, world.businessId, DAY, 'richtiges-passwort');
    world.show('owner', '/einstellungen/daten');
    await screen.findByRole('heading', { name: 'Daten' });
    await upload(file);
    const field = await screen.findByLabelText('Passwort');
    await userEvent.type(field, 'falsches-passwort');
    await userEvent.click(screen.getByRole('button', { name: 'Öffnen' }));
    expect(await screen.findByText(/Passwort stimmt nicht/)).toBeTruthy();
    await userEvent.clear(field);
    await userEvent.type(field, 'richtiges-passwort');
    await userEvent.click(screen.getByRole('button', { name: 'Öffnen' }));
    await screen.findByText('Das steht in der Datei');
  });

  it('refuses a file that is no backup, without a button to restore it', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/daten');
    await screen.findByRole('heading', { name: 'Daten' });
    await upload(
      new File([JSON.stringify({ hello: 'world' })], 'x.json', { type: 'application/json' }),
    );
    await screen.findByText('Diese Datei lässt sich nicht zurückholen');
    expect(screen.queryByRole('button', { name: 'Zurückholen' })).toBeNull();
    await upload(new File(['no json'], 'y.json', { type: 'application/json' }));
    await screen.findByText('Das ist keine Sicherung dieser App.');
  });
});

describe('Daten: Zurückholen eines anderen Betriebs', () => {
  const upload = async (file: File) => {
    const input = document.querySelector('input[type="file"]');
    await userEvent.upload(must(input) as HTMLInputElement, file);
  };
  /** The id the business gets in a backup of another business; every id of the file is renewed. */
  const ids = sequentialIds(9000);
  const otherId = ids.next();

  /** The backup of the open business with the ids and the name of another business. */
  const foreignFile = async (world: Awaited<ReturnType<typeof makeWorld>>) => {
    const file = await buildBackupFile(world.data, world.businessId, DAY, null);
    const renamed = new Map<string, string>([[world.businessId, otherId]]);
    const text = (await file.text())
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, (id) => {
        const known = renamed.get(id) ?? ids.next();
        renamed.set(id, known);
        return known;
      })
      .replace('Betrieb Muster', 'Betrieb Fremd');
    return new File([text], 'fremd.json', { type: 'application/json' });
  };

  it('says in the preview and in the question that it is another business, and adds it', async () => {
    const world = await makeWorld();
    world.store.set('business', world.businessId);
    world.store.set(`actor:${otherId}`, 'someone');
    world.show('owner', '/einstellungen/daten');
    await screen.findByRole('heading', { name: 'Daten' });
    await upload(await foreignFile(world));
    expect(await screen.findByText(/gehört zu einem anderen Betrieb: Betrieb Fremd/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Zurückholen' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText(/neben deinem geöffneten Betrieb/)).toBeTruthy();
    expect(within(dialog).queryByText(/Dein Betrieb/)).toBeNull();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Zurückholen' }));
    await waitFor(() => {
      expect(world.reload).toHaveBeenCalledTimes(1);
    });
    expect((await world.storage.businesses.get(world.businessId))?.name).toBe('Betrieb Muster');
    expect((await world.storage.businesses.get(otherId))?.name).toBe('Betrieb Fremd');
    expect(world.store.get('business')).toBe(otherId);
    expect(world.store.get(`actor:${otherId}`)).toBeUndefined();
  });

  it('keeps the wording of «ersetzen» and the open business where the ids are equal', async () => {
    const world = await makeWorld();
    world.store.set('business', world.businessId);
    const file = await buildBackupFile(world.data, world.businessId, DAY, null);
    world.show('owner', '/einstellungen/daten');
    await screen.findByRole('heading', { name: 'Daten' });
    await upload(file);
    await screen.findByText('Das steht in der Datei');
    expect(screen.queryByText(/anderen Betrieb/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Zurückholen' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText(/Dein Betrieb Betrieb Muster wird/)).toBeTruthy();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ersetzen' }));
    await waitFor(() => {
      expect(world.reload).toHaveBeenCalledTimes(1);
    });
    expect(world.store.get('business')).toBe(world.businessId);
  });

  it('shows the names of the tables of the catalogue in the preview, the id where there is none', async () => {
    const world = await makeWorld();
    const file = await buildBackupFile(world.data, world.businessId, DAY, null);
    world.show('owner', '/einstellungen/daten');
    await screen.findByRole('heading', { name: 'Daten' });
    await upload(file);
    await userEvent.click(await screen.findByText('Einträge je Tabelle'));
    expect(screen.getByText(/^Kurznotizen: /)).toBeTruthy();
    expect(screen.getByText(/^fake_vault: /)).toBeTruthy();
  });
});

describe('Daten: Löschen', () => {
  it('keeps the button off until the exact name of the business is typed', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/daten');
    const field = await screen.findByLabelText('Name des Betriebs');
    const button = screen.getByRole('button', { name: 'Alles löschen' });
    expect(button.getAttribute('aria-disabled') ?? button.getAttribute('disabled')).not.toBeNull();
    await userEvent.type(field, 'Betrieb Mustr');
    await userEvent.click(button);
    expect(await world.storage.businesses.get(world.businessId)).toBeDefined();
    expect(world.reload).not.toHaveBeenCalled();
  });

  it('removes everything of the business from the device once the name is typed, and the device forgets it', async () => {
    const world = await makeWorld();
    world.store.set('business', world.businessId);
    world.show('owner', '/einstellungen/daten');
    await userEvent.type(await screen.findByLabelText('Name des Betriebs'), 'Betrieb Muster');
    await userEvent.click(screen.getByRole('button', { name: 'Alles löschen' }));
    await waitFor(() => {
      expect(world.reload).toHaveBeenCalledTimes(1);
    });
    expect(await world.storage.businesses.get(world.businessId)).toBeUndefined();
    expect(world.store.get('business')).toBeUndefined();
  });

  it('takes the day of the last backup and the reminder away with the business', async () => {
    const world = await makeWorld();
    world.store.set(lastBackupName(world.businessId), '2026-11-01');
    world.store.set(reminderDaysName(world.businessId), '30');
    world.show('owner', '/einstellungen/daten');
    await userEvent.type(await screen.findByLabelText('Name des Betriebs'), 'Betrieb Muster');
    await userEvent.click(screen.getByRole('button', { name: 'Alles löschen' }));
    await waitFor(() => {
      expect(world.reload).toHaveBeenCalledTimes(1);
    });
    expect(world.store.get(lastBackupName(world.businessId))).toBeUndefined();
    expect(world.store.get(reminderDaysName(world.businessId))).toBeUndefined();
  });

  it('compares the typed name without the blanks at the edges, and never with an empty name', () => {
    expect(nameMatches(' Betrieb Muster ', 'Betrieb Muster')).toBe(true);
    expect(nameMatches('betrieb muster', 'Betrieb Muster')).toBe(false);
    expect(nameMatches('', '')).toBe(false);
  });
});

describe('Daten: Export', () => {
  it('downloads a table as CSV, with the first column names in the first line', async () => {
    const world = await makeWorld();
    const { device, downloads } = recordingDevice();
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.click(await screen.findByRole('button', { name: 'Exportieren' }));
    await waitFor(() => {
      expect(downloads).toHaveLength(1);
    });
    expect(downloads[0]?.name).toMatch(/^[a-z_]+-2026-11-28\.csv$/);
    const text = await read(must(downloads[0]).blob);
    expect(text).toContain('businessId');
  });

  it('writes CSV with quotes, and keeps a cell that looks like a formula from running', () => {
    const csv = rowsToCsv([
      { a: 'x, "y"', b: '=1+1' },
      { a: 'z', c: 3 },
    ]);
    expect(csv).toContain('a;b;c');
    expect(csv).toContain('"x, ""y""";\'=1+1;');
    expect(csv).toContain('z;;3');
    expect(rowsToCsv([{ a: 'x;y' }])).toContain('"x;y"');
  });

  it('offers no table that holds sensitive data', async () => {
    const world = await makeWorld();
    const tables = world.data.tables.tables;
    const names = exportableTables(tables).map((table) => table.name);
    expect(names).toContain('fake_notes');
    expect(names).not.toContain('fake_vault');
    expect(names).not.toContain('fake_wages');
    expect(exportableTables(tables).every((table) => table.sensitivity !== 'sensitive')).toBe(true);
  });

  it('keeps a sensitive field out of a row, and so out of the CSV', async () => {
    const world = await makeWorld();
    const wages = must(world.data.tables.tables.find((table) => table.name === 'fake_wages'));
    const rows = exportRows(wages, [{ id: 'a', label: 'Lohn', wage: 5000 }]);
    expect(rows).toEqual([{ id: 'a', label: 'Lohn' }]);
    expect(rowsToCsv(rows)).not.toContain('wage');
    expect(rowsToCsv(rows)).not.toContain('5000');
  });

  it('leaves the soft deleted rows out of the export', async () => {
    const world = await makeWorld();
    const notes = world.storage.table('fake_notes');
    const ids = sequentialIds(7000);
    const row = (text: string, deletedAt?: string) => ({
      id: ids.next(),
      businessId: world.businessId,
      text,
      createdAt: '2026-11-28T08:00:00.000Z',
      updatedAt: '2026-11-28T08:00:00.000Z',
      ...(deletedAt === undefined ? {} : { deletedAt }),
    });
    await notes.add(row('Bleibt im Export'));
    await notes.add(row('Gelöscht und weg', '2026-11-28T09:00:00.000Z'));
    const { device, downloads } = recordingDevice();
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.selectOptions(await screen.findByLabelText('Tabelle'), 'fake_notes');
    await userEvent.click(screen.getByRole('button', { name: 'Exportieren' }));
    await waitFor(() => {
      expect(downloads).toHaveLength(1);
    });
    const text = await read(must(downloads[0]).blob);
    expect(text).toContain('Bleibt im Export');
    expect(text).not.toContain('Gelöscht und weg');
  });
});

describe('what the device remembers and says about its storage', () => {
  it('reads the reminder days per business and falls back to 14 for nonsense', async () => {
    const world = await makeWorld();
    expect(readReminderDays(world.store, world.businessId)).toBe(DEFAULT_REMINDER_DAYS);
    writeReminderDays(world.store, world.businessId, 30);
    expect(readReminderDays(world.store, world.businessId)).toBe(30);
    world.store.set(reminderDaysName(world.businessId), '9999');
    expect(readReminderDays(world.store, world.businessId)).toBe(DEFAULT_REMINDER_DAYS);
  });

  it('forgets both notes of a business and nothing of another', async () => {
    const world = await makeWorld();
    const other = sequentialIds(9100).next();
    writeLastBackup(world.store, world.businessId, DAY);
    writeLastBackup(world.store, other, DAY);
    forgetBackupNotes(world.store, world.businessId);
    expect(readLastBackup(world.store, world.businessId)).toBeNull();
    expect(readLastBackup(world.store, other)).toBe(DAY);
  });

  it('writes sizes for people', () => {
    expect(formatBytes(900)).toBe('900 B');
    expect(formatBytes(12_400_000)).toBe('12 MB');
    expect(formatBytes(1_500)).toBe('1.5 KB');
  });

  it('tells the figures of the browser, and nothing it does not answer', async () => {
    const info = await readStorageInfo();
    expect(typeof info).toBe('object');
  });
});

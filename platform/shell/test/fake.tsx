import { type ReactNode } from 'react';
import { useParams } from 'react-router';
import type { AccessContext } from '@onestrand/access';
import { businessContract, createAccessSource, type Business } from '@onestrand/business';
import {
  command,
  commandBase,
  createCommandKit,
  query,
  queryBase,
  type ContractFragment,
} from '@onestrand/contract';
import { DEFAULT_CURRENCY, nameSchema, syncFields, type Id } from '@onestrand/core';
import { composeEdition, defineEdition, defineIndustry, startEdition } from '@onestrand/manifest';
import {
  alive,
  createBackupCipher,
  createMemoryStorage,
  defineTable,
  type AnyTableRegistry,
} from '@onestrand/storage';
import { fixedClock, sequentialIds, testHasher, type TestClock } from '@onestrand/testing';
import { createMemoryDeviceStore, type DeviceStore } from '@onestrand/web-data';
import { createBrowserDevice, type Device } from '@onestrand/web-device';
import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { z } from 'zod';
import {
  AppDataProvider,
  EditionShell,
  createShellRouter,
  defineIndustryWeb,
  useAppData,
  useCommand,
  createDeviceDirectory,
  type DataTools,
  type EditionShellProps,
  type IndustryWeb,
  type DeviceDirectory,
} from '../src';

/**
 * A made-up industry `fake` for the tests of the shell: one table, one command, one query and
 * one function (`fake.notes`), and a web half that puts entries in every kind of place.
 */
const NoteSchema = z.object({ ...syncFields, text: nameSchema(200) });
const notesTable = defineTable({
  name: 'fake_notes',
  schema: NoteSchema,
  indexes: ['updatedAt'],
  sensitivity: 'normal',
  sync: 'single_writer',
});

/** A table that is sensitive as a whole, and one with a sensitive field. */
const VaultSchema = z.object({ ...syncFields, secret: nameSchema(200) });
const vaultTable = defineTable({
  name: 'fake_vault',
  schema: VaultSchema,
  indexes: ['updatedAt'],
  sensitivity: 'sensitive',
  sync: 'single_writer',
});
const WagesSchema = z.object({ ...syncFields, label: nameSchema(200), wage: z.number().int() });
const wagesTable = defineTable({
  name: 'fake_wages',
  schema: WagesSchema,
  indexes: ['updatedAt'],
  sensitivity: 'normal',
  fields: { wage: 'sensitive' },
  sync: 'single_writer',
});

export const fakeContract = {
  'fake.notes.add': command({
    name: 'fake.notes.add',
    summary: 'Adds a note.',
    access: { feature: 'fake.notes', level: 'operate' },
    input: z.object({ ...commandBase, text: nameSchema(200) }),
    output: z.object({ note: NoteSchema }),
  }),
  'fake.notes.list': query({
    name: 'fake.notes.list',
    summary: 'Lists the notes.',
    access: { feature: 'fake.notes', level: 'view' },
    input: z.object({ ...queryBase }),
    output: z.object({ notes: z.array(NoteSchema) }),
  }),
} as const satisfies ContractFragment;

export const fakeIndustry = defineIndustry({
  id: 'fake',
  tables: [notesTable, vaultTable, wagesTable],
  contract: fakeContract,
  useCases: ({ ctx }) => {
    const { emit, runCommand, stamps } = createCommandKit(ctx);
    const notes = ctx.storage.table(notesTable);
    return {
      'fake.notes.add': async (raw) => {
        const input = fakeContract['fake.notes.add'].input.parse(raw);
        return runCommand(fakeContract['fake.notes.add'], input, async () => {
          const note = {
            id: ctx.ids.next(),
            businessId: input.businessId,
            text: input.text,
            ...stamps(),
          };
          await notes.add(note);
          await emit(input.businessId, 'fake_note.added', { noteId: note.id });
          return { note };
        });
      },
      'fake.notes.list': async (raw) => {
        const input = fakeContract['fake.notes.list'].input.parse(raw);
        return { notes: alive(await notes.ofBusiness(input.businessId)) };
      },
    };
  },
  catalog: {
    groups: [{ id: 'fake.notes' }],
    features: [
      {
        id: 'fake.notes',
        group: 'fake.notes',
        options: [
          { key: 'dailyReminder', type: 'time', default: '08:00' },
          { key: 'graceMinutes', type: 'minutes', default: 10 },
          { key: 'weekendReminder', type: 'boolean', default: false },
          { key: 'sortOrder', type: 'enum', values: ['newest', 'oldest'], default: 'newest' },
        ],
      },
      { id: 'fake.extras', group: 'fake.notes', requires: ['fake.notes'] },
    ],
    kinds: [{ id: 'fake.office', on: ['fake.notes'] }],
    questions: [
      {
        id: 'fake.extras_q',
        answers: [
          { id: 'yes', enable: ['fake.extras'] },
          { id: 'no', disable: ['fake.extras'] },
        ],
      },
    ],
    deviceModes: [{ id: 'fake.counter', feature: 'fake.notes' }],
  },
  events: ['fake_note.added'],
});

const messages = {
  nav: {
    orders: 'Notizen',
    customers: 'Kontakte',
    hours: 'Zeitnotiz',
    extra: 'Sechster Eintrag',
    lost: 'Ohne Platz',
  },
  capture: { note: 'Notiz erfassen' },
  tables: { fake_notes: 'Kurznotizen' },
  kinds: { 'fake.office': 'Büro' },
  questions: {
    'fake.extras_q': { text: 'Brauchst du Zusatzfunktionen?', answers: { yes: 'Ja', no: 'Nein' } },
  },
  deviceModes: { 'fake.counter': 'Theke' },
  options: {
    'fake.notes': {
      dailyReminder: 'Tägliche Erinnerung',
      graceMinutes: 'Toleranz',
      weekendReminder: 'Am Wochenende',
      sortOrder: 'Reihenfolge',
    },
  },
  errors: { forbidden: 'Dafür fehlt dir das Recht.' },
};

function Page({ label }: { label: string }) {
  return <p>{label}</p>;
}

/** A page whose button takes «verwalten» from the person acting: the profile changes by a command. */
function DemotePage() {
  const { actor } = useAppData();
  const run = useCommand();
  return (
    <button
      type="button"
      onClick={() => {
        void run(businessContract['business.people.update'], {
          personId: actor,
          profile: { type: 'custom', levels: { 'fake.notes': 'operate' }, rights: [] },
        });
      }}
    >
      Verwalten abgeben
    </button>
  );
}

/** A page with a parameter in its address: `/fake/notizen/:noteId`. */
function NotePage() {
  const { noteId } = useParams();
  return <p>{`Notiz ${noteId ?? ''}`}</p>;
}

/** Entries: two in places of the office, one for staff, one that names no place, one of a function that is off. */
export function fakeWeb(): IndustryWeb {
  return defineIndustryWeb({
    id: 'fake',
    messages,
    routes: [
      {
        id: 'fake.notes.page',
        feature: 'fake.notes',
        path: 'fake/notizen',
        Page: () => <Page label="Seite Notizen" />,
      },
      {
        id: 'fake.notes.detail',
        feature: 'fake.notes',
        path: 'fake/notizen/:noteId',
        Page: NotePage,
      },
      { id: 'fake.demote.page', feature: 'fake.notes', path: 'fake/abgeben', Page: DemotePage },
      {
        id: 'fake.manage.page',
        feature: 'fake.notes',
        level: 'manage',
        path: 'fake/verwalten',
        Page: () => <Page label="Seite verwalten" />,
      },
      {
        id: 'fake.off.page',
        feature: 'fake.off',
        path: 'fake/aus',
        Page: () => <Page label="Seite aus" />,
      },
    ],
    navigation: [
      {
        id: 'fake.nav.orders',
        feature: 'fake.notes',
        path: '/fake/notizen',
        label: (m) => m.nav.orders,
        place: 'orders',
      },
      {
        id: 'fake.nav.customers',
        feature: 'fake.notes',
        path: '/fake/kontakte',
        label: (m) => m.nav.customers,
        place: 'customers',
      },
      {
        id: 'fake.nav.hours',
        feature: 'fake.notes',
        path: '/fake/zeit',
        label: (m) => m.nav.hours,
        place: 'hours',
      },
      {
        id: 'fake.nav.extra',
        feature: 'fake.notes',
        path: '/fake/extra',
        label: (m) => m.nav.extra,
      },
      {
        id: 'fake.nav.off',
        feature: 'fake.off',
        path: '/fake/aus',
        label: (m) => m.nav.lost,
        place: 'orders',
      },
    ],
    today: [
      {
        id: 'fake.today.later',
        feature: 'fake.notes',
        Card: () => <p>Karte später</p>,
      },
      {
        id: 'fake.today.over',
        feature: 'fake.notes',
        band: 'overdue',
        Card: () => <p>Karte überfällig</p>,
      },
      { id: 'fake.today.off', feature: 'fake.off', band: 'overdue', Card: () => <p>Karte aus</p> },
      {
        id: 'fake.today.manage',
        feature: 'fake.notes',
        level: 'manage',
        Card: () => <p>Karte Leitung</p>,
      },
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => ({
        id: `fake.figure.${String(n)}`,
        feature: 'fake.notes',
        kind: 'figure' as const,
        Card: () => <p>{`Zahl ${String(n)}`}</p>,
      })),
    ],
    sections: [
      {
        id: 'fake.section.today',
        feature: 'fake.notes',
        page: 'today',
        Section: () => <p>Abschnitt Heute</p>,
      },
      {
        id: 'fake.section.manage',
        feature: 'fake.notes',
        level: 'manage',
        page: 'today',
        Section: () => <p>Abschnitt Leitung</p>,
      },
      {
        id: 'fake.section.off',
        feature: 'fake.off',
        page: 'today',
        Section: () => <p>Abschnitt aus</p>,
      },
      {
        id: 'fake.section.customers',
        feature: 'fake.notes',
        page: 'customers',
        Section: () => <p>Abschnitt Kundschaft</p>,
      },
    ],
    deviceModes: { 'fake.counter': () => <h1>Theke offen</h1> },
    capture: [
      {
        id: 'fake.capture.note',
        feature: 'fake.notes',
        level: 'operate',
        path: '/fake/notizen',
        label: (m) => m.capture.note,
      },
    ],
  });
}

export type Who = 'owner' | 'staff' | 'viewer' | 'manager' | 'admin';

export interface World {
  readonly web: IndustryWeb;
  readonly ownerId: Id;
  readonly businessId: Id;
  readonly staffId: Id;
  readonly viewerId: Id;
  /** Runs the office by «verwalten» of the business and may change profiles; no owner. */
  readonly managerId: Id;
  /** Holds «verwalten» of the business and the right «settings»; no owner. */
  readonly adminId: Id;
  readonly storage: ReturnType<typeof createMemoryStorage<AnyTableRegistry, Business>>;
  /** Renders the app for the owner or for a staff member with `operate` in `fake.notes`. */
  show: (
    who: Who,
    path?: string,
    device?: Device,
    extra?: Partial<EditionShellProps>,
  ) => ReturnType<typeof render>;
  /** Renders a component that uses the hooks, inside the data of the open business. */
  within: (
    who: Who,
    ui: ReactNode,
    wrapLoad?: (load: () => Promise<AccessContext>) => () => Promise<AccessContext>,
  ) => ReturnType<typeof render>;
  /** The clock of the app, to move time in a test. */
  readonly clock: TestClock;
  readonly store: DeviceStore;
  readonly composed: ReturnType<typeof composeEdition>;
  /** What the page «Daten» gets: the storage, the backup kit of the edition, an envelope. */
  readonly data: DataTools;
  /** The directory of the device over the storage; `create` makes a business with its owner. */
  readonly directory: DeviceDirectory;
  /** Called where the app would reload itself (after a restore or a delete). */
  readonly reload: ReturnType<typeof vi.fn>;
  /** Called where the app starts again with another business or person. */
  readonly onDeviceChange: ReturnType<typeof vi.fn>;
}

/** `moreWebs`: further web halves beside the fake industry, such as a module that fills a place. */
export async function makeWorld(moreWebs: readonly IndustryWeb[] = []): Promise<World> {
  const web = fakeWeb();
  const edition = defineEdition({
    id: 'sample',
    database: 'sample',
    storagePrefix: 'sample:',
    backupFormat: 'sample-backup',
    backupVersion: 1,
    title: 'Beispiel',
    industries: [fakeIndustry],
    texts: [web.messages],
  });
  const composed = composeEdition(edition);
  const clock = fixedClock('2026-11-28');
  const ids = sequentialIds(1);
  const ports = { hasher: testHasher, clock, ids };
  const storage = createMemoryStorage<AnyTableRegistry, Business>(composed.tables, ports);
  const ownerId = ids.next();
  const businessId = ids.next();
  const owner = startEdition(composed, { storage, ...ports, actor: ownerId });
  const run = (name: string, input: object) => {
    const runCase = owner.useCases[name];
    if (runCase === undefined) {
      throw new Error(name);
    }
    return runCase({ ...input, commandId: ids.next(), businessId });
  };
  await run('business.create', {
    name: 'Betrieb Muster',
    ownerName: 'Person Muster',
    features: ['fake.notes'],
  });
  const added = (await run('business.people.add', {
    name: 'Person Beispiel',
    profile: { type: 'custom', levels: { 'fake.notes': 'operate' }, rights: [] },
  })) as { person: { id: Id } };
  const staffId = added.person.id;
  const viewer = (await run('business.people.add', {
    name: 'Person Dritte',
    profile: { type: 'custom', levels: { 'fake.notes': 'view' }, rights: [] },
  })) as { person: { id: Id } };
  const viewerId = viewer.person.id;
  const manager = (await run('business.people.add', {
    name: 'Person Leitung',
    profile: {
      type: 'custom',
      levels: { business: 'manage', 'fake.notes': 'operate' },
      rights: ['people_roles'],
    },
  })) as { person: { id: Id } };
  const managerId = manager.person.id;
  const admin = (await run('business.people.add', {
    name: 'Person Verwaltung',
    profile: {
      type: 'custom',
      levels: { business: 'manage', 'fake.notes': 'operate' },
      rights: ['settings'],
    },
  })) as { person: { id: Id } };
  const adminId = admin.person.id;
  const store = createMemoryDeviceStore('sample:');
  const reload = vi.fn();
  const onDeviceChange = vi.fn();
  const directory = createDeviceDirectory(storage, async (input) => {
    const newBusiness = ids.next();
    const newOwner = ids.next();
    const made = startEdition(composed, { storage, ...ports, actor: newOwner });
    const create = made.useCases['business.create'];
    if (create === undefined) {
      throw new Error('business.create');
    }
    await create({ ...input, commandId: ids.next(), businessId: newBusiness });
    return { businessId: newBusiness, actor: newOwner };
  });
  const data: DataTools = {
    storage,
    backups: owner.backups,
    cipher: createBackupCipher({ crypto: globalThis.crypto, format: 'sample-encrypted' }),
    tables: composed.tables,
    clock,
    fileName: 'sicherung',
    reload,
  };
  const actorOf = (who: Who): Id =>
    who === 'owner'
      ? ownerId
      : who === 'staff'
        ? staffId
        : who === 'manager'
          ? managerId
          : who === 'admin'
            ? adminId
            : viewerId;

  const providerFor = (who: Who) => {
    const actor = actorOf(who);
    const running = startEdition(composed, { storage, ...ports, actor });
    const source = createAccessSource({ storage, features: composed.features, actor });
    const loadAccess = (): Promise<AccessContext> =>
      Promise.resolve(source({ operation: businessContract['business.get'], businessId }));
    return { actor, running, loadAccess };
  };

  const within: World['within'] = (who, ui, wrapLoad) => {
    const { actor, running, loadAccess: realLoad } = providerFor(who);
    const loadAccess = wrapLoad === undefined ? realLoad : wrapLoad(realLoad);
    return render(
      <AppDataProvider
        businessId={businessId}
        actor={actor}
        currency={DEFAULT_CURRENCY}
        clock={clock}
        ids={ids}
        useCases={running.useCases}
        features={composed.features}
        catalogue={composed.catalogue}
        device={store}
        data={data}
        rights={composed.rights}
        loadAccess={loadAccess}
      >
        {ui}
      </AppDataProvider>,
    );
  };

  const show: World['show'] = (who, path = '/', deviceOverride, extra = {}) => {
    const { actor, running, loadAccess } = providerFor(who);
    const router = createShellRouter([web, ...moreWebs], { memory: [path] });
    return render(
      <EditionShell
        businessId={businessId}
        actor={actor}
        currency={DEFAULT_CURRENCY}
        clock={clock}
        ids={ids}
        useCases={running.useCases}
        features={composed.features}
        catalogue={composed.catalogue}
        deviceStore={store}
        data={data}
        rights={composed.rights}
        device={deviceOverride ?? createBrowserDevice()}
        loadAccess={loadAccess}
        industries={[web, ...moreWebs]}
        appName="Beispiel"
        router={router}
        directory={directory}
        onDeviceChange={onDeviceChange}
        {...extra}
      />,
    );
  };
  return {
    web,
    clock,
    ownerId,
    businessId,
    staffId,
    viewerId,
    managerId,
    adminId,
    storage,
    show,
    within,
    store,
    composed,
    data,
    reload,
    directory,
    onDeviceChange,
  };
}

export function Wrap({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

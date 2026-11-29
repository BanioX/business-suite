import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Building2, UserRound } from 'lucide-react';
import type { BusinessListing } from '@onestrand/business';
import type { Id } from '@onestrand/core';
import type { FeatureRegistry } from '@onestrand/features';
import type { MessageTree } from '@onestrand/i18n';
import { Button, GroupedList, ListRow, Notice, UiProvider } from '@onestrand/ui';
import type { DeviceStore } from '@onestrand/web-data';
import { useShellConfig } from '../config';
import { BusinessSetup } from './BusinessSetup';
import {
  rememberChoice,
  resolveEntry,
  type DeviceDirectory,
  type DevicePerson,
  type EntryState,
} from './directory';

export interface DeviceEntryProps {
  readonly store: DeviceStore;
  readonly directory: DeviceDirectory;
  readonly registry: FeatureRegistry;
  readonly catalogue: MessageTree;
  /** The app, once a business is open and a person is chosen. */
  readonly children: (choice: { businessId: Id; actor: Id }) => ReactNode;
}

const FRAME =
  'mx-auto max-w-xl space-y-6 px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[env(safe-area-inset-bottom)]';

/** «Wer bist du?»: the active people of a business by name, one tap each. No password; a lock is the app lock's job. */
export function WhoList({
  people,
  current,
  onChoose,
}: {
  people: readonly DevicePerson[];
  current?: Id | undefined;
  onChoose: (person: DevicePerson) => void;
}) {
  const texts = useShellConfig().texts.device;
  return people.length === 0 ? (
    <Notice tone="info">{texts.whoNone}</Notice>
  ) : (
    <GroupedList label={texts.whoTitle}>
      {people.map((person) => (
        <ListRow
          key={person.id}
          title={person.name}
          icon={UserRound}
          subtitle={person.id === current ? texts.whoCurrent : undefined}
          onClick={() => {
            onChoose(person);
          }}
        />
      ))}
    </GroupedList>
  );
}

/** The list of the businesses of the device; the open one is marked. */
export function BusinessList({
  businesses,
  current,
  onChoose,
}: {
  businesses: readonly BusinessListing[];
  current?: Id | undefined;
  onChoose: (business: BusinessListing) => void;
}) {
  const texts = useShellConfig().texts.device;
  return (
    <GroupedList label={texts.businessTitle}>
      {businesses.map((business) => (
        <ListRow
          key={business.id}
          title={business.name}
          icon={Building2}
          subtitle={business.id === current ? texts.open : undefined}
          onClick={() => {
            onChoose(business);
          }}
        />
      ))}
    </GroupedList>
  );
}

/**
 * The start of the app after the data is open (next to `EditionStart`): sets up a first
 * business where there is none, asks which one where several are here and none is open, and
 * asks «Wer bist du?» where nobody is chosen yet; then it gives the choice to the app. It asks
 * again after a restore of another business, because only the business is on the device then.
 */
export function DeviceEntry({ store, directory, registry, catalogue, children }: DeviceEntryProps) {
  const texts = useShellConfig().texts;
  const [state, setState] = useState<EntryState | 'loading' | 'failed'>('loading');
  const load = useCallback(() => {
    resolveEntry(store, directory).then(setState, () => {
      setState('failed');
    });
  }, [store, directory]);
  useEffect(load, [load]);

  const frame = (body: ReactNode) => (
    <UiProvider>
      <main className={FRAME}>{body}</main>
    </UiProvider>
  );

  if (state === 'loading') {
    return frame(
      <h1 className="large-title" role="status">
        {texts.device.loading}
      </h1>,
    );
  }
  if (state === 'failed') {
    return frame(<Notice tone="bad">{texts.device.whoFailed}</Notice>);
  }
  if (state.step === 'ready') {
    return <>{children({ businessId: state.businessId, actor: state.actor })}</>;
  }
  if (state.step === 'setup') {
    const { create } = directory;
    return frame(
      create === undefined ? (
        <Notice tone="info">{texts.setup.cannot}</Notice>
      ) : (
        <UiProvider>
          <BusinessSetup
            registry={registry}
            catalogue={catalogue}
            create={async (input) => {
              const made = await create(input);
              rememberChoice(store, made);
              load();
            }}
          />
        </UiProvider>
      ),
    );
  }
  if (state.step === 'business') {
    return frame(
      <>
        <h1 className="large-title">{texts.device.chooseBusinessTitle}</h1>
        <p className="text-muted">{texts.device.chooseBusinessText}</p>
        <BusinessList
          businesses={state.businesses}
          onChoose={(business) => {
            rememberChoice(store, { businessId: business.id });
            load();
          }}
        />
        {directory.create === undefined ? null : (
          <Button
            variant="secondary"
            onClick={() => {
              setState({ step: 'setup' });
            }}
          >
            {texts.device.addBusiness}
          </Button>
        )}
      </>,
    );
  }
  const { business, people } = state;
  return frame(
    <>
      <h1 className="large-title">{texts.device.whoTitle}</h1>
      <p className="text-muted">{`${business.name}. ${texts.device.whoText}`}</p>
      <WhoList
        people={people}
        onChoose={(person) => {
          rememberChoice(store, { businessId: business.id, actor: person.id });
          load();
        }}
      />
    </>,
  );
}

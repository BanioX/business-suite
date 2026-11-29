// Origin: BanioX/Randen apps/web/src/features/cockpit/CockpitPage.tsx @ e0f0907 — adapted: «Heute» is laid out from the cards of the industries and the platform (slots) instead of a fixed cockpit of one trade; first steps from the business itself
import { useMemo, useState } from 'react';
import { businessContract, BUSINESS_FEATURE } from '@onestrand/business';
import type { Id } from '@onestrand/core';
import { availableSlotEntries } from '@onestrand/manifest';
import { PageHeader } from '@onestrand/ui';
import { TodayView, todayMessages, type FirstStep, type TodayItem } from '@onestrand/today';
import type { DeviceStore } from '@onestrand/web-data';
import type { ReactNode } from 'react';
import { useAppData } from './app-data';
import { useShellConfig, useShellTexts } from './config';
import { useCan, useQuery } from './hooks';
import { SETTINGS_PATH, SettingsCorner } from './pages';
import { PageSections } from './sections';
import { readLastBackup } from './settings/device-notes';

/** The first steps are hidden on this device for this business once the person asks (row SE-18). */
export const STEPS_DISMISSED_NAME = 'today.steps';
const dismissedName = (businessId: Id): string => `${STEPS_DISMISSED_NAME}:${businessId}`;

export function readStepsDismissed(store: DeviceStore, businessId: Id): boolean {
  try {
    return store.get(dismissedName(businessId)) === 'hidden';
  } catch {
    return false;
  }
}

export function writeStepsDismissed(store: DeviceStore, businessId: Id): void {
  try {
    store.set(dismissedName(businessId), 'hidden');
  } catch {
    // The device refused: the steps come back next time, which does no harm.
  }
}

/**
 * The first steps of a new business, from what the business itself says: the details missing,
 * no second person, never backed up. Only for a person who manages the business, only while
 * something is open, and never after «Ausblenden». While the data is read there are none.
 */
function useFirstSteps(): { steps: FirstStep[]; dismiss: () => void } {
  const { businessId, device, data } = useAppData();
  const manage = useCan(BUSINESS_FEATURE, 'manage');
  const business = useQuery(businessContract['business.get'], {}, { enabled: manage });
  const people = useQuery(businessContract['business.people.list'], {}, { enabled: manage });
  const [hidden, setHidden] = useState(() => readStepsDismissed(device, businessId));
  const steps = useMemo<FirstStep[]>(() => {
    if (!manage || hidden || business === undefined || people === undefined) {
      return [];
    }
    const { canton, vatMethod, bank, letterhead } = business.business;
    const t = todayMessages.steps;
    const list: FirstStep[] = [
      {
        id: 'details',
        title: t.details.title,
        text: t.details.text,
        href: `${SETTINGS_PATH}/betrieb`,
        done: [canton, vatMethod, bank, letterhead].some((value) => Boolean(value)),
      },
      {
        id: 'team',
        title: t.team.title,
        text: t.team.text,
        href: `${SETTINGS_PATH}/team`,
        done: people.people.filter((person) => person.active).length > 1,
      },
    ];
    if (data !== undefined) {
      list.push({
        id: 'backup',
        title: t.backup.title,
        text: t.backup.text,
        href: `${SETTINGS_PATH}/daten`,
        done: readLastBackup(device, businessId) !== null,
      });
    }
    return list;
  }, [manage, hidden, business, people, data, device, businessId]);
  return {
    steps,
    dismiss: () => {
      writeStepsDismissed(device, businessId);
      setHidden(true);
    },
  };
}

/**
 * «Heute» (P-32): the cards of the industries whose function is on and whose level the person
 * reaches, what is overdue and due first; the figures of «Wie steht es», at most five; and the
 * first steps of a new business. The cogwheel stands at the top right (S-26).
 */
export function TodayPage() {
  const texts = useShellTexts();
  const { industries } = useShellConfig();
  const { access } = useAppData();
  const { steps, dismiss } = useFirstSteps();
  const entries = industries.flatMap((industry) => availableSlotEntries(industry.today, access));
  const item = (entry: (typeof entries)[number]): TodayItem<ReactNode> => ({
    id: entry.id,
    band: entry.band,
    node: <entry.Card />,
  });
  return (
    <>
      <PageHeader title={texts.places.today} corner={<SettingsCorner />} />
      <TodayView
        cards={entries.filter((entry) => entry.kind !== 'figure').map(item)}
        figures={entries.filter((entry) => entry.kind === 'figure').map(item)}
        steps={steps}
        onDismissSteps={dismiss}
      />
      <PageSections page="today" />
    </>
  );
}

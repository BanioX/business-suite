import { useMemo } from 'react';
import {
  CalendarCheck,
  ClipboardList,
  Clock,
  Ellipsis,
  House,
  Plus,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import type { MessageTree } from '@onestrand/i18n';
import { availableSlotEntries } from '@onestrand/manifest';
import { useAppData } from './app-data';
import { useShellConfig } from './config';
import type { CaptureEntry, NavigationEntry } from './industry-web';
import {
  navigationModel,
  OVERFLOW_PLACE,
  PLACE_PATHS,
  type NavigationModel,
  type PlaceId,
  type Role,
} from './places';

const PLACE_ICONS: Readonly<Record<PlaceId, LucideIcon>> = {
  today: House,
  orders: ClipboardList,
  customers: Users,
  more: Ellipsis,
  assignments: CalendarCheck,
  hours: Clock,
  me: UserRound,
};

/** One of the five of the bar: a place, or the capture button in the middle. */
export type BarItem =
  | { kind: 'place'; id: PlaceId; label: string; to: string; icon: LucideIcon; active: boolean }
  | { kind: 'capture'; label: string; icon: LucideIcon };

export interface Navigation {
  readonly role: Role;
  readonly model: NavigationModel<NavigationEntry<MessageTree>>;
  /** Exactly five, «＋ Erfassen» in the middle. */
  readonly items: readonly [BarItem, BarItem, BarItem, BarItem, BarItem];
  /** The actions under «＋ Erfassen» that this person may use. */
  readonly capture: readonly CaptureEntry<MessageTree>[];
  /** The place a path belongs to, for `aria-current`. */
  readonly activePlace: PlaceId;
}

/** The place that holds a path: the one whose address it is, or whose entry it is; else the overflow place. */
function placeOfPath(
  pathname: string,
  model: NavigationModel<NavigationEntry<MessageTree>>,
): PlaceId {
  const home = model.places.find(
    (place) => place.id !== 'today' && matches(pathname, PLACE_PATHS[place.id]),
  );
  if (home !== undefined) {
    return home.id;
  }
  const owner = model.places.find((place) =>
    place.entries.some((entry) => matches(pathname, entry.path)),
  );
  if (owner !== undefined) {
    return owner.id;
  }
  if (pathname === '/') {
    return 'today';
  }
  return OVERFLOW_PLACE[model.role];
}

function matches(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

/** The navigation of the person at this path: the five, the capture actions, the active place. */
export function useNavigation(pathname: string): Navigation {
  const { access } = useAppData();
  const config = useShellConfig();
  const { texts } = config;
  const role = config.roleOf(access.profile);
  return useMemo(() => {
    const entries = config.industries.flatMap((industry) => industry.navigation);
    const model = navigationModel(entries, access, role);
    const activePlace = placeOfPath(pathname, model);
    const place = (index: 0 | 1 | 2 | 3): BarItem => {
      const id = model.places[index]?.id ?? 'today';
      return {
        kind: 'place',
        id,
        label: texts.places[id],
        to: PLACE_PATHS[id],
        icon: PLACE_ICONS[id],
        active: id === activePlace,
      };
    };
    const capture = availableSlotEntries(
      config.industries.flatMap((industry) => industry.capture),
      access,
    );
    return {
      role,
      model,
      items: [
        place(0),
        place(1),
        { kind: 'capture', label: texts.capture.label, icon: Plus },
        place(2),
        place(3),
      ],
      capture,
      activePlace,
    };
  }, [access, config.industries, pathname, role, texts]);
}

const ITEM_BASE =
  'flex flex-col items-center justify-center gap-1 select-none [-webkit-touch-callout:none] text-xs md:min-h-14 md:text-[0.6875rem] lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-[0.9375rem]';

function BarEntry({ item, onCapture }: { item: BarItem; onCapture: () => void }) {
  const Icon = item.icon;
  if (item.kind === 'capture') {
    return (
      <button
        type="button"
        onClick={onCapture}
        className={`${ITEM_BASE} min-h-16 w-full rounded-xl font-semibold text-fg md:bg-accent md:text-on-accent`}
      >
        <span className="flex h-8 w-12 items-center justify-center rounded-full bg-accent text-on-accent md:h-6 md:w-auto md:bg-transparent">
          <Icon size={22} strokeWidth={2.5} aria-hidden="true" />
        </span>
        <span>{item.label}</span>
      </button>
    );
  }
  return (
    <Link
      to={item.to}
      aria-current={item.active ? 'page' : undefined}
      className={`${ITEM_BASE} min-h-16 w-full rounded-xl ${
        item.active
          ? 'font-semibold text-accent-strong md:bg-accent-soft md:text-accent-strong md:ring-1 md:ring-accent-edge md:ring-inset'
          : 'font-medium text-muted hover:text-fg'
      }`}
    >
      {/* The box is as tall as the one of «Erfassen», so all five labels stand on one line. */}
      <span className="flex h-8 w-12 items-center justify-center md:h-6 md:w-auto">
        <Icon size={22} strokeWidth={item.active ? 2 : 1.75} aria-hidden="true" />
      </span>
      <span className="hyphens-calm">{item.label}</span>
    </Link>
  );
}

/**
 * The five places. On the phone a bar at the bottom with «＋ Erfassen» in the middle; from tablet
 * width the same five as a bar at the side (a narrow rail upright, wider on its side and on the
 * web). It is one list, so a person on any device finds the same order.
 */
export function PlaceBar({
  items,
  label,
  onCapture,
}: {
  items: Navigation['items'];
  label: string;
  onCapture: () => void;
}) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:left-0 md:w-24 md:border-t-0 md:border-r md:px-2 md:pt-[calc(1.5rem+env(safe-area-inset-top))] md:pl-[calc(0.5rem+env(safe-area-inset-left))] lg:w-60 lg:px-3 print:hidden"
    >
      <ul className="mx-auto flex max-w-xl md:block md:max-w-none md:space-y-1.5">
        {items.map((item) => (
          <li key={item.kind === 'capture' ? 'capture' : item.id} className="flex-1 md:flex-none">
            <BarEntry item={item} onCapture={onCapture} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

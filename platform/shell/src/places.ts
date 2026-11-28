import { levelReaches, type Profile, isOwner } from '@onestrand/access';
import type { SlotEntry } from '@onestrand/manifest';
import { availableSlotEntries } from '@onestrand/manifest';
import type { AccessContext } from '@onestrand/access';

/**
 * The navigation after decision S-26. The role of a person decides the five places of the bar:
 *
 * - office: Heute · Aufträge · ＋ · Kundschaft · Mehr
 * - staff:  Heute · Einsätze · ＋ · Stunden · Ich
 *
 * An industry fills the places through the slot `navigation` and never adds a sixth: an entry
 * that names no place of the role, or none at all, lies under «Mehr» (for staff, on the page
 * «Ich»). This file is pure data and functions, so the rule is tested without a screen.
 */

export const ROLES = ['office', 'staff'] as const;
export type Role = (typeof ROLES)[number];

/** Every place of the bar, by id; which of them a role has is `PLACES_OF`. */
export const PLACE_IDS = [
  'today',
  'orders',
  'customers',
  'more',
  'assignments',
  'hours',
  'me',
] as const;
export type PlaceId = (typeof PLACE_IDS)[number];

/** The four places beside «＋ Erfassen»: two left of it, two right. */
export const PLACES_OF: Readonly<Record<Role, readonly [PlaceId, PlaceId, PlaceId, PlaceId]>> = {
  office: ['today', 'orders', 'customers', 'more'],
  staff: ['today', 'assignments', 'hours', 'me'],
};

/** The address of each place. */
export const PLACE_PATHS: Readonly<Record<PlaceId, string>> = {
  today: '/',
  orders: '/auftraege',
  customers: '/kundschaft',
  more: '/mehr',
  assignments: '/einsaetze',
  hours: '/stunden',
  me: '/ich',
};

/** The place that collects what fits nowhere else: «Mehr», and for staff «Ich». */
export const OVERFLOW_PLACE: Readonly<Record<Role, PlaceId>> = { office: 'more', staff: 'me' };

/** Places an industry may fill: «Heute» has cards, the overflow place is where the rest lands. */
export function fillablePlaces(role: Role): readonly PlaceId[] {
  return PLACES_OF[role].filter((place) => place !== 'today' && place !== OVERFLOW_PLACE[role]);
}

/**
 * The role of a person, from the rights of `@onestrand/access`: the owner and everyone who
 * manages at least one function work in the office; everybody else is staff and sees only
 * their own work. Provisional until the profiles of W1-01 bring a role of their own (TD in the
 * order); an edition may pass its own function to `EditionShell`.
 */
export function roleOf(profile: Profile): Role {
  if (isOwner(profile)) {
    return 'office';
  }
  return Object.values(profile.levels).some((level) => levelReaches(level, 'manage'))
    ? 'office'
    : 'staff';
}

/** An entry of the slot `navigation`, as far as the placing needs it. */
export interface PlacedEntry extends SlotEntry {
  /** The place it wants; anything the role does not have means «Mehr». */
  readonly place?: PlaceId;
}

export interface NavigationModel<TEntry extends PlacedEntry> {
  readonly role: Role;
  /** The four places of the bar, in order, each with the entries that lie under it. */
  readonly places: readonly { readonly id: PlaceId; readonly entries: readonly TEntry[] }[];
  /** What fits no place, shown on the page of the overflow place. */
  readonly overflow: readonly TEntry[];
}

/**
 * Sorts the entries a person may use into the places of their role. A function that is switched
 * off, or a level the profile does not reach, leaves the entry out (it has no way in); the rest
 * keeps its order. Never more than the four places plus «＋ Erfassen»: the bar has no room for a
 * sixth, and `overflow` is where it goes.
 */
export function navigationModel<TEntry extends PlacedEntry>(
  entries: readonly TEntry[],
  context: AccessContext,
  role: Role = roleOf(context.profile),
): NavigationModel<TEntry> {
  const allowed = new Set(fillablePlaces(role));
  const visible = availableSlotEntries(entries, context);
  const placed = new Map<PlaceId, TEntry[]>();
  const overflow: TEntry[] = [];
  for (const entry of visible) {
    if (entry.place !== undefined && allowed.has(entry.place)) {
      placed.set(entry.place, [...(placed.get(entry.place) ?? []), entry]);
    } else {
      overflow.push(entry);
    }
  }
  return {
    role,
    places: PLACES_OF[role].map((id) => ({ id, entries: placed.get(id) ?? [] })),
    overflow,
  };
}

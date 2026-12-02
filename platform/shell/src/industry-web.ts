import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { IndustryTerms, MessageTree } from '@onestrand/i18n';
import {
  SLOT_IDS,
  type SectionSlotEntry,
  type SlotEntries,
  type SlotEntry,
} from '@onestrand/manifest';
import { BUSINESS_FEATURE } from '@onestrand/business';
import { FEATURE_ID_PATTERN } from '@onestrand/contract';
import type { Band } from '@onestrand/today';
import { PLACE_PATHS, type PlaceId } from './places';

/**
 * The web half of an industry (suite ADR-0004, 3). The pure half, `defineIndustry`, lives in
 * `@onestrand/manifest` and knows no screen; this is where an industry says what it adds to the
 * pages of the platform: routes, entries of the navigation, actions under «＋ Erfassen», cards
 * in «Heute», sections on a page of the platform, and its texts and words.
 *
 * It lives in the shell and not in a React part of `manifest`: the manifest is a pure package
 * that web-data, the editions and the checks of an industry import without React, and the web
 * half needs the router's idea of a page and the kit's icons. The shell is the one package that
 * lays the slots out, so the type that fills them sits next to it (decision of W0-03, step 2).
 *
 * Every entry names its function and level (`SlotEntry`), so a function that is switched off
 * has no way in: the shell lays out only what `availableSlotEntries` lets through. An entry's
 * label is a function of the industry's own messages, typed against them, so no key is a string
 * that can be misspelled.
 */

/** A label: a function of the messages of the industry, evaluated with the catalogue of the edition. */
type Label<TMessages> = (messages: TMessages) => string;

export interface RouteEntry extends SlotEntry {
  /** The address without a leading slash; its first segment is the id of the industry, later ones may be `:parameters`. */
  readonly path: string;
  readonly Page: ComponentType;
}

export interface NavigationEntry<TMessages> extends SlotEntry {
  /** The full address, starting with `/<industry>`. */
  readonly path: string;
  readonly label: Label<TMessages>;
  readonly icon?: LucideIcon;
  /** The place of the bar it wants; one the role does not have means «Mehr». */
  readonly place?: PlaceId;
}

export interface CaptureEntry<TMessages> extends SlotEntry {
  readonly path: string;
  readonly label: Label<TMessages>;
  readonly icon?: LucideIcon;
}

/**
 * A card of «Heute» (P-32). `band` says how soon it matters, so the shell can put what is overdue
 * and what is due today first (default `later`); `kind: 'figure'` makes it one of the figures
 * under «Wie steht es» (at most five are shown, whatever the industries give) instead of a card.
 * Both fields are optional: an entry that names neither is a card of the rest of the day.
 */
export interface TodayCardEntry extends SlotEntry {
  readonly Card: ComponentType;
  readonly band?: Band | undefined;
  readonly kind?: 'card' | 'figure' | undefined;
}

export interface SectionEntry extends SectionSlotEntry {
  readonly Section: ComponentType;
}

/** What `defineIndustryWeb` takes. */
export interface IndustryWebInput<TMessages extends MessageTree> {
  /** The id of the industry, the same as in `defineIndustry`. */
  readonly id: string;
  /** The texts of the industry in de-CH, in the namespace of the keys of the registers (api of `@onestrand/i18n`, rule 9). */
  readonly messages: TMessages;
  /** The words of the industry for terms of the platform. */
  readonly terms?: IndustryTerms['terms'];
  readonly routes?: readonly RouteEntry[];
  readonly navigation?: readonly NavigationEntry<TMessages>[];
  readonly capture?: readonly CaptureEntry<TMessages>[];
  readonly today?: readonly TodayCardEntry[];
  readonly sections?: readonly SectionEntry[];
  /**
   * The page a device shows in a mode of the register of the functions (`<industry>.<mode>`):
   * while the device is in that mode it shows this page and nothing else of the app.
   */
  readonly deviceModes?: Readonly<Record<string, ComponentType>>;
  /** The slots without a screen of their own yet (lines, documents, reminders …): entries as data. */
  readonly other?: Omit<SlotEntries, 'routes' | 'navigation' | 'capture' | 'today' | 'sections'>;
}

/** An industry's web half, checked and frozen; or a module's (`defineModuleWeb`), which has the same form. */
export interface IndustryWeb {
  readonly kind: 'industry-web';
  /** Whose half it is: an industry, or a module of the platform that fills a place of the bar. */
  readonly owner: 'industry' | 'module';
  readonly id: string;
  readonly messages: MessageTree;
  readonly lexicon: IndustryTerms;
  readonly routes: readonly RouteEntry[];
  readonly navigation: readonly NavigationEntry<MessageTree>[];
  readonly capture: readonly CaptureEntry<MessageTree>[];
  readonly today: readonly TodayCardEntry[];
  readonly sections: readonly SectionEntry[];
  readonly deviceModes: Readonly<Record<string, ComponentType>>;
  readonly other: NonNullable<IndustryWebInput<MessageTree>['other']>;
}

export const INDUSTRY_WEB_PROBLEM_CODES = [
  'invalid_id',
  'wrong_namespace',
  'invalid_feature',
  'invalid_path',
  'reserved_path',
  'duplicate_id',
  'duplicate_path',
  'unknown_place',
] as const;
export type IndustryWebProblemCode = (typeof INDUSTRY_WEB_PROBLEM_CODES)[number];

export interface IndustryWebProblem {
  readonly code: IndustryWebProblemCode;
  /** The id of the entry, or of the industry. */
  readonly id: string;
  readonly message: string;
}

export class IndustryWebError extends Error {
  readonly code: IndustryWebProblemCode;
  readonly problems: readonly IndustryWebProblem[];
  constructor(problems: readonly IndustryWebProblem[]) {
    const [first] = problems;
    super(first === undefined ? 'invalid industry web' : `${first.id}: ${first.message}`);
    this.name = 'IndustryWebError';
    this.code = first?.code ?? 'invalid_id';
    this.problems = problems;
  }
}

const ID_PATTERN = /^[a-z][a-z0-9]*$/;
const SEGMENT = '[a-z0-9]+(?:-[a-z0-9]+)*';
/** A parameter of a route: `:id`, `:customerId`; the first segment is never one. */
const PARAM = ':[a-z][a-zA-Z0-9]*';
const PATH_PATTERN = new RegExp(`^${SEGMENT}(?:/${SEGMENT})*$`);
const ROUTE_PATTERN = new RegExp(`^${SEGMENT}(?:/(?:${SEGMENT}|${PARAM}))*$`);

/**
 * The functions of the platform an industry may name besides its own (`<id>.<name>`). Whether a
 * function exists is for `defineEdition` and `check:industry` (TD-153); here only the namespace.
 */
export const PLATFORM_FEATURES: readonly string[] = Object.freeze([BUSINESS_FEATURE]);
/** The first segments the platform owns: an industry's address always starts with its own id. */
const RESERVED_FIRST_SEGMENTS: ReadonlySet<string> = new Set([
  ...Object.values(PLACE_PATHS).map((path) => path.slice(1)),
  'einstellungen',
]);

/**
 * Who a web half belongs to, and so what it may name: an industry names functions in its own
 * namespace and addresses that start with its id; a module of the platform names its own
 * function (`customers`, `customers.<name>`) and the address of the place it fills
 * (`/kundschaft` for `customers`).
 */
interface WebOwner {
  readonly what: 'industry' | 'module';
  /** The first segment of every address. */
  readonly root: string;
  readonly ownsFeature: (feature: string) => boolean;
}

/** The id of a module of the platform: lower-case words joined by single underscores. */
const MODULE_ID_PATTERN = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;

/** Every problem of an input, as data; never throws. */
export function industryWebProblems<TMessages extends MessageTree>(
  input: IndustryWebInput<TMessages>,
): IndustryWebProblem[] {
  if (!ID_PATTERN.test(input.id)) {
    return [
      {
        code: 'invalid_id',
        id: input.id,
        message: 'the id of an industry is lower-case letters and digits',
      },
    ];
  }
  return webProblems(input, {
    what: 'industry',
    root: input.id,
    ownsFeature: (feature) =>
      feature.startsWith(`${input.id}.`) || PLATFORM_FEATURES.includes(feature),
  });
}

/** What `defineModuleWeb` takes: the input of an industry's half, and the place the module fills. */
export interface ModuleWebInput<TMessages extends MessageTree> extends Omit<
  IndustryWebInput<TMessages>,
  'terms' | 'deviceModes'
> {
  /** The place of the bar whose page the module provides; its address is the root of every route. */
  readonly place: PlaceId;
}

/** Every problem of a module's input, as data; never throws. */
export function moduleWebProblems<TMessages extends MessageTree>(
  input: ModuleWebInput<TMessages>,
): IndustryWebProblem[] {
  if (!MODULE_ID_PATTERN.test(input.id)) {
    return [
      {
        code: 'invalid_id',
        id: input.id,
        message: 'the id of a module is lower-case words joined by single underscores',
      },
    ];
  }
  if (!Object.keys(PLACE_PATHS).includes(input.place) || input.place === 'today') {
    return [
      {
        code: 'unknown_place',
        id: input.id,
        message: `"${input.place}" is no place a module fills`,
      },
    ];
  }
  return webProblems(input, {
    what: 'module',
    root: PLACE_PATHS[input.place].slice(1),
    ownsFeature: (feature) =>
      feature === input.id ||
      feature.startsWith(`${input.id}.`) ||
      PLATFORM_FEATURES.includes(feature),
  });
}

function webProblems<TMessages extends MessageTree>(
  input: Omit<IndustryWebInput<TMessages>, 'terms'>,
  owner: WebOwner,
): IndustryWebProblem[] {
  const problems: IndustryWebProblem[] = [];
  const add = (code: IndustryWebProblemCode, id: string, message: string) => {
    problems.push({ code, id, message });
  };
  const ids = new Set<string>();
  const paths = new Set<string>();
  const check = (slot: string, entry: SlotEntry, path?: string, place?: string) => {
    const key = `${slot}:${entry.id}`;
    if (!entry.id.startsWith(`${input.id}.`)) {
      add('wrong_namespace', entry.id, `an entry of ${slot} is named <${owner.what}>.<name>`);
    }
    if (!FEATURE_ID_PATTERN.test(entry.feature)) {
      add('invalid_feature', entry.id, `"${entry.feature}" is not the id of a function`);
    } else if (!owner.ownsFeature(entry.feature)) {
      add(
        'invalid_feature',
        entry.id,
        `"${entry.feature}" is no function of the ${owner.what} "${input.id}" or of the platform`,
      );
    }
    if (ids.has(key)) {
      add('duplicate_id', entry.id, `${slot} has this id twice`);
    }
    ids.add(key);
    if (place !== undefined && !Object.keys(PLACE_PATHS).includes(place)) {
      add('unknown_place', entry.id, `"${place}" is no place of the bar`);
    }
    if (path === undefined) {
      return;
    }
    const bare = path.startsWith('/') ? path.slice(1) : path;
    const first = bare.split('/')[0] ?? '';
    const pattern = slot === 'routes' ? ROUTE_PATTERN : PATH_PATTERN;
    if (!pattern.test(bare) || (slot !== 'routes' && !path.startsWith('/'))) {
      add('invalid_path', entry.id, `"${path}" is no address`);
    } else if (first !== owner.root) {
      add(
        RESERVED_FIRST_SEGMENTS.has(first) ? 'reserved_path' : 'invalid_path',
        entry.id,
        `an address of the ${owner.what} "${input.id}" starts with "${owner.root}"`,
      );
    } else if (owner.what === 'industry' && RESERVED_FIRST_SEGMENTS.has(first)) {
      add('reserved_path', entry.id, `"${first}" is an address of the platform`);
    }
    if (slot === 'routes') {
      // `a/:x` and `a/:y` are one address: the router cannot tell them apart.
      const shape = bare.replace(/:[a-zA-Z0-9]+/g, ':');
      if (paths.has(shape)) {
        add('duplicate_path', entry.id, `the address ${path} is taken`);
      }
      paths.add(shape);
    }
  };
  for (const entry of input.routes ?? []) {
    check('routes', entry, entry.path);
  }
  for (const entry of input.navigation ?? []) {
    check('navigation', entry, entry.path, entry.place);
  }
  for (const entry of input.capture ?? []) {
    check('capture', entry, entry.path);
  }
  for (const entry of input.today ?? []) {
    check('today', entry);
  }
  for (const entry of input.sections ?? []) {
    check('sections', entry);
  }
  for (const mode of Object.keys(input.deviceModes ?? {})) {
    if (!mode.startsWith(`${input.id}.`)) {
      add('wrong_namespace', mode, `a device mode is named <${owner.what}>.<name>`);
    }
  }
  for (const slot of SLOT_IDS) {
    for (const entry of (input.other as SlotEntries | undefined)?.[slot] ?? []) {
      check(slot, entry);
    }
  }
  return problems;
}

/**
 * The web half of an industry: checks the entries (namespace, function, addresses, places) and
 * freezes them. Throws an `IndustryWebError` with the code of the first problem.
 */
export function defineIndustryWeb<const TMessages extends MessageTree>(
  input: IndustryWebInput<TMessages>,
): IndustryWeb {
  const problems = industryWebProblems(input);
  if (problems.length > 0) {
    throw new IndustryWebError(problems);
  }
  return defineIndustryHalf(input);
}

/** Freezes a checked input into a web half; the checks are the caller's. */
function defineIndustryHalf<TMessages extends MessageTree>(
  input: IndustryWebInput<TMessages>,
): IndustryWeb {
  // The labels are typed against the messages of the industry; the shell calls them with the
  // catalogue of the edition, which holds those messages and more.
  const erased = <TEntry extends { label: Label<TMessages> }>(entries: readonly TEntry[]) =>
    entries as unknown as readonly (Omit<TEntry, 'label'> & { label: Label<MessageTree> })[];
  return Object.freeze({
    kind: 'industry-web',
    owner: 'industry',
    id: input.id,
    messages: input.messages,
    lexicon: { industry: input.id, terms: input.terms ?? {} },
    routes: Object.freeze([...(input.routes ?? [])]),
    navigation: Object.freeze([...erased(input.navigation ?? [])]),
    capture: Object.freeze([...erased(input.capture ?? [])]),
    today: Object.freeze([...(input.today ?? [])]),
    sections: Object.freeze([...(input.sections ?? [])]),
    deviceModes: Object.freeze({ ...(input.deviceModes ?? {}) }),
    other: Object.freeze({ ...(input.other ?? {}) }),
  });
}

/**
 * The web half of a module of the platform (order W1-02): the same slots as an industry's, for
 * the place of the bar the module fills. A route at the address of the place itself
 * (`kundschaft`) is the page of the place. A module has no words of its own in the lexicon and
 * no device mode. Throws an `IndustryWebError` with the code of the first problem.
 */
export function defineModuleWeb<const TMessages extends MessageTree>(
  input: ModuleWebInput<TMessages>,
): IndustryWeb {
  const problems = moduleWebProblems(input);
  if (problems.length > 0) {
    throw new IndustryWebError(problems);
  }
  return Object.freeze({ ...defineIndustryHalf(input), owner: 'module' as const });
}

/** What the edition hands to `defineEdition` from the web halves of its industries and modules. */
export function editionPartsOf(industries: readonly IndustryWeb[]): {
  readonly texts: readonly MessageTree[];
  readonly terms: readonly IndustryTerms[];
} {
  return {
    texts: industries.map((industry) => industry.messages),
    // A module has no words of its own: the lexicon knows industries only.
    terms: industries.filter(({ owner }) => owner === 'industry').map(({ lexicon }) => lexicon),
  };
}

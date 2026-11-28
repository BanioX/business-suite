import { NO_ACCESS_PROFILE, OWNER_PROFILE, type Profile } from '@onestrand/access';
import { describe, expect, it } from 'vitest';
import {
  PLACES_OF,
  fillablePlaces,
  navigationModel,
  roleOf,
  type PlacedEntry,
  type PlaceId,
} from '../src';

const entry = (id: string, place?: PlaceId, feature = 'fake.notes'): PlacedEntry => ({
  id,
  feature,
  ...(place === undefined ? {} : { place }),
});
const custom = (levels: Record<string, 'view' | 'operate' | 'manage'>): Profile => ({
  type: 'custom',
  levels,
  rights: [],
});
const context = (profile: Profile, features = ['fake.notes']) => ({ profile, features });

describe('the role of a person', () => {
  it('is office for the owner and for anybody who manages a function, staff for the rest', () => {
    expect(roleOf(OWNER_PROFILE)).toBe('office');
    expect(roleOf(custom({ 'fake.notes': 'manage' }))).toBe('office');
    expect(roleOf(custom({ 'fake.notes': 'operate' }))).toBe('staff');
    expect(roleOf(NO_ACCESS_PROFILE)).toBe('staff');
  });

  it('has exactly four places beside «Erfassen» for each role', () => {
    expect(PLACES_OF.office).toEqual(['today', 'orders', 'customers', 'more']);
    expect(PLACES_OF.staff).toEqual(['today', 'assignments', 'hours', 'me']);
    expect(fillablePlaces('office')).toEqual(['orders', 'customers']);
    expect(fillablePlaces('staff')).toEqual(['assignments', 'hours']);
  });
});

describe('navigationModel', () => {
  it('puts an entry in the place it names and keeps the order', () => {
    const model = navigationModel(
      [entry('a', 'orders'), entry('b', 'orders'), entry('c', 'customers')],
      context(OWNER_PROFILE),
    );
    expect(model.places.map((place) => [place.id, place.entries.map((e) => e.id)])).toEqual([
      ['today', []],
      ['orders', ['a', 'b']],
      ['customers', ['c']],
      ['more', []],
    ]);
    expect(model.overflow).toEqual([]);
  });

  it('puts what fits no place under «Mehr»: no place, a place of the other role, today, or the overflow place itself', () => {
    const entries = [
      entry('none'),
      entry('other', 'hours'),
      entry('today', 'today'),
      entry('more', 'more'),
    ];
    const model = navigationModel(entries, context(OWNER_PROFILE));
    expect(model.overflow.map((e) => e.id)).toEqual(['none', 'other', 'today', 'more']);
    expect(model.places).toHaveLength(4);
  });

  it('never grows the bar however many entries come', () => {
    const many = Array.from({ length: 30 }, (_, index) =>
      entry(`e${index}`, index % 2 === 0 ? 'orders' : undefined),
    );
    expect(navigationModel(many, context(OWNER_PROFILE)).places).toHaveLength(4);
  });

  it('leaves out an entry of a function that is off, and one above the level of the profile', () => {
    const entries: PlacedEntry[] = [
      entry('off', 'orders', 'fake.off'),
      { ...entry('high', 'orders'), level: 'manage' },
      entry('ok', 'orders'),
    ];
    const model = navigationModel(entries, context(custom({ 'fake.notes': 'operate' })), 'office');
    expect(model.places[1]?.entries.map((e) => e.id)).toEqual(['ok']);
    expect(navigationModel(entries, context(OWNER_PROFILE, [])).places[1]?.entries).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import {
  IndustryWebError,
  PLATFORM_FEATURES,
  defineIndustryWeb,
  defineModuleWeb,
  editionPartsOf,
  industryWebProblems,
  moduleWebProblems,
} from '../src';
import { fakeWeb } from './fake';

const Page = () => null;
const base = { id: 'fake', messages: { nav: { a: 'A' } } };

describe('defineIndustryWeb', () => {
  it('freezes the entries and hands the edition its texts and words', () => {
    const web = fakeWeb();
    expect(Object.isFrozen(web)).toBe(true);
    expect(Object.isFrozen(web.navigation)).toBe(true);
    const parts = editionPartsOf([web]);
    expect(parts.texts).toEqual([web.messages]);
    expect(parts.terms).toEqual([{ industry: 'fake', terms: {} }]);
  });

  it('evaluates a label against the messages', () => {
    const web = fakeWeb();
    expect(web.navigation[0]?.label(web.messages)).toBe('Notizen');
  });

  it('refuses an entry outside the namespace of the industry', () => {
    const problems = industryWebProblems({
      ...base,
      routes: [{ id: 'other.page', feature: 'fake.notes', path: 'fake/a', Page }],
    });
    expect(problems.map((p) => p.code)).toEqual(['wrong_namespace']);
  });

  it("refuses an address that is not the industry's or that the platform owns", () => {
    const codes = (path: string) =>
      industryWebProblems({
        ...base,
        routes: [{ id: 'fake.p', feature: 'fake.notes', path, Page }],
      }).map((p) => p.code);
    expect(codes('mehr')).toEqual(['reserved_path']);
    expect(codes('einstellungen/team')).toEqual(['reserved_path']);
    expect(codes('another/page')).toEqual(['invalid_path']);
    expect(codes('Fake/Seite')).toEqual(['invalid_path']);
    expect(codes('fake/seite')).toEqual([]);
  });

  it('refuses a navigation address without a slash, an unknown place and a bad function', () => {
    const problems = industryWebProblems({
      ...base,
      navigation: [
        {
          id: 'fake.n',
          feature: 'Bad Feature',
          path: 'fake/a',
          label: () => 'x',
          place: 'fifth' as never,
        },
      ],
    });
    expect(problems.map((p) => p.code).sort()).toEqual([
      'invalid_feature',
      'invalid_path',
      'unknown_place',
    ]);
  });

  it('takes parameters after the first segment of a route, and none in a navigation or capture address', () => {
    const route = (path: string) =>
      industryWebProblems({
        ...base,
        routes: [{ id: 'fake.p', feature: 'fake.notes', path, Page }],
      }).map((p) => p.code);
    expect(route('fake/notizen/:noteId')).toEqual([]);
    expect(route('fake/:kind/:id')).toEqual([]);
    expect(route(':fake/seite')).toEqual(['invalid_path']);
    expect(route('fake/:Id')).toEqual(['invalid_path']);
    expect(route('fake/:')).toEqual(['invalid_path']);
    expect(
      industryWebProblems({
        ...base,
        navigation: [{ id: 'fake.n', feature: 'fake.notes', path: '/fake/:id', label: () => 'x' }],
        capture: [{ id: 'fake.c', feature: 'fake.notes', path: '/fake/:id', label: () => 'x' }],
      }).map((p) => p.code),
    ).toEqual(['invalid_path', 'invalid_path']);
  });

  it('counts routes that differ only in the name of a parameter as one address', () => {
    const codes = (a: string, b: string) =>
      industryWebProblems({
        ...base,
        routes: [
          { id: 'fake.a', feature: 'fake.notes', path: a, Page },
          { id: 'fake.b', feature: 'fake.notes', path: b, Page },
        ],
      }).map((p) => p.code);
    expect(codes('fake/a/:x', 'fake/a/:y')).toEqual(['duplicate_path']);
    expect(codes('fake/a/:x', 'fake/a/neu')).toEqual([]);
    expect(codes('fake/a/:x', 'fake/a/:x/b')).toEqual([]);
  });

  it('keeps a function in the namespace of the industry or in the list of the platform', () => {
    const codes = (feature: string) =>
      industryWebProblems({
        ...base,
        routes: [{ id: 'fake.p', feature, path: 'fake/a', Page }],
      }).map((p) => p.code);
    expect(codes('fake.notes')).toEqual([]);
    expect(codes('business')).toEqual([]);
    expect(codes('other.notes')).toEqual(['invalid_feature']);
    expect(codes('business.people')).toEqual(['invalid_feature']);
    expect(PLATFORM_FEATURES).toEqual(['business']);
  });

  it('refuses a double id and a double address', () => {
    const problems = industryWebProblems({
      ...base,
      routes: [
        { id: 'fake.p', feature: 'fake.notes', path: 'fake/a', Page },
        { id: 'fake.p', feature: 'fake.notes', path: 'fake/a', Page },
      ],
    });
    expect(problems.map((p) => p.code)).toEqual(['duplicate_id', 'duplicate_path']);
  });

  it('checks the slots that have no screen yet and the id of the industry', () => {
    expect(
      industryWebProblems({
        ...base,
        other: { reminders: [{ id: 'x.r', feature: 'fake.notes' }] },
      }).map((p) => p.code),
    ).toEqual(['wrong_namespace']);
    expect(industryWebProblems({ id: 'Bad_Id', messages: {} }).map((p) => p.code)).toEqual([
      'invalid_id',
    ]);
  });

  it('throws an IndustryWebError with the code of the first problem', () => {
    expect(() => defineIndustryWeb({ id: 'x y', messages: {} })).toThrow(IndustryWebError);
    try {
      defineIndustryWeb({
        id: 'fake',
        messages: {},
        capture: [{ id: 'nope', feature: 'fake.notes', path: '/fake/a', label: () => '' }],
      });
    } catch (error) {
      expect((error as IndustryWebError).code).toBe('wrong_namespace');
    }
  });
});

describe('defineModuleWeb', () => {
  const module = { id: 'customers', place: 'customers', messages: { nav: { a: 'A' } } } as const;
  const codes = (input: Partial<Parameters<typeof moduleWebProblems>[0]>) =>
    moduleWebProblems({ ...module, ...input }).map((p) => p.code);

  it('takes the address of its place and its own function', () => {
    expect(
      codes({
        routes: [
          { id: 'customers.list', feature: 'customers', path: 'kundschaft', Page },
          { id: 'customers.detail', feature: 'customers', path: 'kundschaft/:customerId', Page },
        ],
        capture: [
          {
            id: 'customers.new',
            feature: 'customers',
            path: '/kundschaft/neu',
            label: () => 'Neu',
          },
        ],
      }),
    ).toEqual([]);
  });

  it("refuses an address outside its place, another's function and a place it cannot fill", () => {
    const route = (path: string, feature = 'customers') =>
      codes({ routes: [{ id: 'customers.p', feature, path, Page }] });
    expect(route('mehr')).toEqual(['reserved_path']);
    expect(route('customers/liste')).toEqual(['invalid_path']);
    expect(route('kundschaft', 'muster.entries')).toEqual(['invalid_feature']);
    expect(route('kundschaft', 'business')).toEqual([]);
    expect(codes({ place: 'today' })).toEqual(['unknown_place']);
    expect(codes({ id: 'Kunden' })).toEqual(['invalid_id']);
  });

  it('is a web half of a module, without words in the lexicon', () => {
    const web = defineModuleWeb({
      ...module,
      routes: [{ id: 'customers.list', feature: 'customers', path: 'kundschaft', Page }],
    });
    expect(web.owner).toBe('module');
    expect(Object.isFrozen(web)).toBe(true);
    expect(editionPartsOf([web]).terms).toEqual([]);
    expect(editionPartsOf([web]).texts).toEqual([module.messages]);
    expect(() => defineModuleWeb({ ...module, place: 'today' })).toThrow(IndustryWebError);
  });
});

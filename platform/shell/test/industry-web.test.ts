import { describe, expect, it } from 'vitest';
import {
  IndustryWebError,
  PLATFORM_FEATURES,
  defineIndustryWeb,
  editionPartsOf,
  industryWebProblems,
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

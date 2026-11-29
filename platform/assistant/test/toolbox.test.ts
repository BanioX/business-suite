import { OWNER_PROFILE } from '@onestrand/access';
import { query, queryBase } from '@onestrand/contract';
import { syncFields } from '@onestrand/core';
import { defineTable } from '@onestrand/storage';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  AssistantError,
  EXPLICIT_SENTENCE,
  createToolbox,
  describeCodeInterface,
  setupProblems,
  toolName,
  type OfferedTool,
} from '../src';
import { EXPLICIT, contract, custom, exposure, owner } from './fixtures';

const toolbox = createToolbox({ contract, exposure, explicitConfirmation: EXPLICIT });
const offeredNames = (tools: readonly OfferedTool[]) => tools.map((tool) => tool.operation).sort();

describe('the tool definitions', () => {
  it('has exactly one definition for every operation of the contract, with a stable name', () => {
    const operations = Object.keys(contract);
    expect(toolbox.definitions.map((definition) => definition.operation)).toEqual(operations);
    expect(new Set(toolbox.definitions.map((definition) => definition.name)).size).toBe(
      operations.length,
    );
    expect(toolName('facility.keys.issue')).toBe('facility_keys_issue');
    expect(toolbox.definitions.map((definition) => definition.name)).toContain('customers_create');
  });

  it('carries description, right and a JSON Schema without the base fields', () => {
    const tool = toolbox.offeredTo(owner).find((one) => one.operation === 'team.wages.set');
    expect(tool).toMatchObject({
      description: 'Sets a wage in cents.',
      kind: 'command',
      access: { feature: 'team', level: 'manage', rights: ['wages'] },
      confirmation: 'ordinary',
    });
    expect(Object.keys(tool?.inputSchema.properties ?? {})).toEqual(['cents']);
    expect(tool?.inputSchema.required).toEqual(['cents']);
  });

  it('marks an operation that needs explicit confirmation, in the definition and in the description', () => {
    const issue = toolbox.offeredTo(owner).find((one) => one.operation === 'invoices.issue');
    expect(issue?.confirmation).toBe('explicit');
    expect(issue?.description).toContain(EXPLICIT_SENTENCE);
  });
});

describe('the tools of a person', () => {
  it('gives the owner every tool that the data allows', () => {
    expect(offeredNames(toolbox.offeredTo(owner))).toEqual([
      'customers.create',
      'customers.list',
      'invoices.draft.create',
      'invoices.issue',
      'team.wages.set',
    ]);
  });

  it('never offers an operation the person has no right to', () => {
    expect(offeredNames(toolbox.offeredTo(custom({ customers: 'view' })))).toEqual([
      'customers.list',
    ]);
    // The level is there, the delicate right is not.
    expect(offeredNames(toolbox.offeredTo(custom({ team: 'manage' })))).toEqual([]);
    expect(offeredNames(toolbox.offeredTo(custom({ team: 'manage' }, ['wages'])))).toEqual([
      'team.wages.set',
    ]);
    expect(offeredNames(toolbox.offeredTo(custom({})))).toEqual([]);
  });

  it('offers nothing of a function that is switched off, not even to the owner', () => {
    const off = { ...owner, features: owner.features.filter((feature) => feature !== 'team') };
    expect(offeredNames(toolbox.offeredTo(off))).not.toContain('team.wages.set');
  });
});

describe('what a model may be shown', () => {
  const everything = JSON.stringify([...toolbox.offeredTo(owner), ...toolbox.definitions]);

  it('withholds the operations of a sensitive table and an internal one, with the reason', () => {
    const reasons = Object.fromEntries(
      toolbox.definitions.flatMap((definition) =>
        'withheld' in definition ? [[definition.operation, definition.withheld]] : [],
      ),
    );
    expect(reasons).toEqual({
      'customers.intake': 'required_input_hidden',
      'notes.add': 'internal_table',
      'journal.entries.add': 'sensitive_table',
    });
  });

  it('shows a sensitive field in no schema, no description and no definition', () => {
    expect(everything).not.toContain('health');
    expect(everything).not.toContain('phone');
    const create = toolbox.offeredTo(owner).find((tool) => tool.operation === 'customers.create');
    expect(Object.keys(create?.inputSchema.properties ?? {})).toEqual(['name']);
    const out = JSON.stringify(create?.outputSchema);
    expect(out).toContain('name');
    expect(out).not.toContain('health');
  });

  it('gives the port of the model name, description and input schema and nothing else', () => {
    const forModel = toolbox.forModel(toolbox.offeredTo(owner));
    for (const tool of forModel) {
      expect(Object.keys(tool).sort()).toEqual(['description', 'inputSchema', 'name']);
    }
    expect(JSON.stringify(forModel)).not.toContain('"rights"');
  });

  it('shows an internal field only when the edition names it', () => {
    const allowed = createToolbox({
      contract,
      exposure: { ...exposure, allowInternal: ['customers.phone'] },
    });
    const create = allowed.offeredTo(owner).find((tool) => tool.operation === 'customers.create');
    expect(Object.keys(create?.inputSchema.properties ?? {})).toEqual(['name', 'phone']);
    expect(JSON.stringify(create)).not.toContain('health');
  });

  it('shows an internal table only when the edition names it, and its fields with it', () => {
    const allowed = createToolbox({
      contract,
      exposure: { ...exposure, allowInternal: ['notes'] },
    });
    expect(offeredNames(allowed.offeredTo(owner))).toContain('notes.add');
    // A sensitive table stays shut whatever the allowance says.
    expect(offeredNames(allowed.offeredTo(owner))).not.toContain('journal.entries.add');
  });

  it('refuses to allow what is sensitive or does not exist', () => {
    for (const allowInternal of [
      ['journal'],
      ['customers.health'],
      ['customers.nothing'],
      ['nothing'],
    ]) {
      expect(() => createToolbox({ contract, exposure: { ...exposure, allowInternal } })).toThrow(
        AssistantError,
      );
    }
  });

  it('takes the hidden fields out of a result before a model sees it', () => {
    const row = {
      id: 'a',
      name: 'Muster',
      phone: '079',
      health: 'x',
      nested: [{ health: 'y', ok: 1 }],
    };
    expect(toolbox.redact('customers.list', { customers: [row] })).toEqual({
      customers: [{ id: 'a', name: 'Muster', nested: [{ ok: 1 }] }],
    });
    expect(toolbox.redact('invoices.issue', 'text')).toBe('text');
  });

  it('throws for an operation that is not an offered tool: withheld, or unknown', () => {
    expect(() => toolbox.redact('journal.entries.add', { text: 'x' })).toThrow(AssistantError);
    expect(() => toolbox.redact('notes.add', { text: 'x' })).toThrow(AssistantError);
    expect(() => toolbox.redact('nope', { health: 'x' })).toThrow(AssistantError);
    expect(() => toolbox.redact('toString', {})).toThrow(
      expect.objectContaining({ code: 'unknown_tool' }) as Error,
    );
  });
});

describe('a sensitive field of a table of another function', () => {
  const Row = z.object({
    ...syncFields,
    name: z.string(),
    ahv: z.string().optional(),
    contact: z.object({ phone: z.string() }).optional(),
  });
  const staff = defineTable({
    name: 'staff',
    schema: Row,
    indexes: ['updatedAt'],
    sensitivity: 'normal',
    fields: { ahv: 'sensitive', contact: 'sensitive' },
    sync: 'single_writer',
  });
  const crossContract = {
    'other.search': query({
      name: 'other.search',
      summary: 'Searches everything.',
      access: { feature: 'other', level: 'view' },
      input: z.object({ ...queryBase }),
      output: z.object({ rows: z.array(Row) }),
    }),
  } as const;
  const cross = createToolbox({
    contract: crossContract,
    exposure: { tables: [{ table: staff, feature: 'staff' }] },
  });
  const person = { profile: OWNER_PROFILE, features: ['staff', 'other'] };

  it('is in no schema, no code interface, no model request and no redacted result', () => {
    const offered = cross.offeredTo(person);
    expect(offered.map((tool) => tool.operation)).toEqual(['other.search']);
    const texts = [
      JSON.stringify(offered[0]?.outputSchema),
      describeCodeInterface(offered),
      JSON.stringify(cross.forModel(offered)),
      JSON.stringify(
        cross.redact('other.search', {
          rows: [{ name: 'a', ahv: '756', contact: { phone: '1' } }],
        }),
      ),
    ];
    for (const text of texts) {
      expect(text).not.toContain('ahv');
      expect(text).not.toContain('contact');
      expect(text).not.toContain('phone');
    }
    expect(texts[0]).toContain('name');
  });
});

describe('the setup', () => {
  it('names a mistake as data and refuses it', () => {
    expect(
      setupProblems({ contract, explicitConfirmation: ['nothing.here', 'customers.list'] }),
    ).toEqual([
      'explicitConfirmation nothing.here: the contract has no such operation',
      'explicitConfirmation customers.list: only a command can be confirmed',
    ]);
    expect(() => createToolbox({ contract, explicitConfirmation: ['nothing.here'] })).toThrow(
      AssistantError,
    );
    expect(setupProblems({ contract, exposure, explicitConfirmation: EXPLICIT })).toEqual([]);
  });

  it('refuses a contract of a wrong form, such as a name that would break the code interface', () => {
    const evil = 'f.x}; declare const evil: {';
    const bad = {
      [evil]: { ...contract['notes.add'], name: evil },
    } as unknown as typeof contract;
    expect(setupProblems({ contract: bad }).length).toBeGreaterThan(0);
    expect(() => createToolbox({ contract: bad })).toThrow(AssistantError);
    const wrongKey = {
      'f.x': { ...contract['notes.add'], name: 'f.y' },
    } as unknown as typeof contract;
    expect(setupProblems({ contract: wrongKey }).join(' ')).toContain('f.x');
  });

  it('finds the operation behind a tool name, whoever may use it', () => {
    expect(toolbox.operationOf('notes_add')?.name).toBe('notes.add');
    expect(toolbox.operationOf('toString')).toBeUndefined();
  });
});

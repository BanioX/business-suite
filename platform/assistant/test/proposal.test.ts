import { CommandError } from '@onestrand/contract';
import { describe, expect, it } from 'vitest';
import { ProposalError, createProposalDesk, createToolbox, type DraftStep } from '../src';
import { EXPLICIT, contract, custom, eventTypes, exposure, owner, setup } from './fixtures';
import type { AccessContext } from '@onestrand/access';

const toolbox = createToolbox({ contract, exposure, explicitConfirmation: EXPLICIT });

async function desk(person: AccessContext = owner) {
  const base = await setup(person);
  const proposals = createProposalDesk({
    toolbox,
    person,
    businessId: base.t.businessId,
    ids: base.t.ids,
    invoke: base.invoke,
  });
  return { ...base, proposals };
}

const twoCommands: DraftStep[] = [
  { tool: 'customers_create', input: { name: 'Muster AG' } },
  { tool: 'invoices_draft_create', input: { title: 'Entwurf März' } },
];

describe('a proposal', () => {
  it('writes nothing while it waits', async () => {
    const { t, proposals } = await desk();
    const before = await t.snapshot();
    const proposal = await proposals.propose(
      twoCommands,
      'Ich lege den Kunden und den Entwurf an.',
    );
    expect(proposal.steps).toHaveLength(2);
    expect(proposal.steps.map((step) => step.operation)).toEqual([
      'customers.create',
      'invoices.draft.create',
    ]);
    expect(proposals.status(proposal.id)).toBe('pending');
    expect(await t.snapshot()).toEqual(before);
  });

  it('works like two commands of the interface once confirmed, with their events', async () => {
    const { t, client, proposals } = await desk();
    const proposal = await proposals.propose(twoCommands);
    const result = await proposals.confirm(proposal.id);
    expect(result.status).toBe('confirmed');
    expect(result.ran).toHaveLength(2);
    expect(await eventTypes(t)).toEqual(['customer.created', 'invoice_draft.created']);
    const { customers } = await client.customers.list({});
    expect(customers).toMatchObject([{ name: 'Muster AG' }]);
    // The actor of the events is the person acting, as for a command of the interface.
    expect((await t.snapshot()).events.every((event) => event.actor === t.actor)).toBe(true);
  });

  it('changes nothing when confirmed twice', async () => {
    const { t, proposals } = await desk();
    const proposal = await proposals.propose(twoCommands);
    await proposals.confirm(proposal.id);
    const after = await t.snapshot();
    const again = await proposals.confirm(proposal.id);
    expect(again).toEqual({ status: 'confirmed', ran: [] });
    expect(await t.snapshot()).toEqual(after);
    // Not even when the same steps are asked for by name.
    await proposals.confirm(
      proposal.id,
      proposal.steps.map((step) => step.id),
    );
    expect(await t.snapshot()).toEqual(after);
  });

  it('is safe to repeat after the desk is lost: the command ids are the same', async () => {
    const { t, invoke, proposals } = await desk();
    const proposal = await proposals.propose(twoCommands.slice(0, 1));
    await proposals.confirm(proposal.id);
    const [step] = proposal.steps;
    const after = await t.snapshot();
    await invoke(step?.operation ?? '', step?.input, { commandId: step?.commandId ?? '' });
    expect(await t.snapshot()).toEqual(after);
  });

  it('leaves no trace in the data when rejected', async () => {
    const { t, proposals } = await desk();
    const before = await t.snapshot();
    const proposal = await proposals.propose(twoCommands);
    proposals.reject(proposal.id);
    expect(proposals.status(proposal.id)).toBe('rejected');
    expect(proposals.nextTap(proposal.id)).toEqual([]);
    expect(await t.snapshot()).toEqual(before);
    await expect(proposals.confirm(proposal.id)).rejects.toMatchObject({ code: 'rejected' });
    expect(await t.snapshot()).toEqual(before);
    // Rejecting twice, or after it was confirmed, changes no state.
    proposals.reject(proposal.id);
    const done = await proposals.propose(twoCommands);
    await proposals.confirm(done.id);
    proposals.reject(done.id);
    expect(proposals.status(done.id)).toBe('confirmed');
  });

  it('runs with the rights of the person, through the guard', async () => {
    // The person may use the customers tools; the rights are then taken away behind the desk.
    const base = await setup(custom({ customers: 'operate', invoices: 'operate' }));
    const revoked = await setup(custom({ customers: 'view' }));
    const proposals = createProposalDesk({
      toolbox,
      person: custom({ customers: 'operate', invoices: 'operate' }),
      businessId: revoked.t.businessId,
      ids: revoked.t.ids,
      invoke: revoked.invoke,
    });
    const proposal = await proposals.propose(twoCommands);
    const result = await proposals.confirm(proposal.id);
    expect(result.failed?.error).toBeInstanceOf(CommandError);
    expect(result.failed?.error).toMatchObject({ code: 'forbidden' });
    expect(result.status).toBe('pending');
    expect(await eventTypes(revoked.t)).toEqual([]);
    expect(await eventTypes(base.t)).toEqual([]);
  });

  it('stops at the step that fails and retries only what is left when confirmed again', async () => {
    const { t, invoke } = await desk();
    let failing = true;
    const proposals = createProposalDesk({
      toolbox,
      person: owner,
      businessId: t.businessId,
      ids: t.ids,
      invoke: (name, input, options) =>
        failing && name === 'invoices.draft.create'
          ? Promise.reject(new CommandError('not_allowed', 'Not now'))
          : invoke(name, input, options),
    });
    const proposal = await proposals.propose(twoCommands);
    const first = await proposals.confirm(proposal.id);
    expect(first.ran).toHaveLength(1);
    expect(first.failed).toMatchObject({ stepId: proposal.steps[1]?.id });
    expect(first.status).toBe('pending');
    expect(await eventTypes(t)).toEqual(['customer.created']);
    failing = false;
    const second = await proposals.confirm(proposal.id);
    expect(second).toMatchObject({ status: 'confirmed' });
    expect(second.ran).toHaveLength(1);
    expect(await eventTypes(t)).toEqual(['customer.created', 'invoice_draft.created']);
  });
});

describe('what a proposal may hold', () => {
  it('refuses an empty proposal, an unknown tool and a tool the person is not offered', async () => {
    const { proposals } = await desk(custom({ customers: 'operate' }));
    await expect(proposals.propose([])).rejects.toMatchObject({ code: 'no_steps' });
    await expect(proposals.propose([{ tool: 'nothing_here', input: {} }])).rejects.toMatchObject({
      code: 'unknown_tool',
    });
    await expect(
      proposals.propose([{ tool: 'invoices_draft_create', input: { title: 'x' } }]),
    ).rejects.toMatchObject({ code: 'not_allowed' });
    // Withheld for the data: the same answer as for a right the person lacks.
    await expect(
      proposals.propose([{ tool: 'journal_entries_add', input: { text: 'x' } }]),
    ).rejects.toMatchObject({ code: 'not_allowed' });
  });

  it('holds commands only, and only fields the model may send', async () => {
    const { proposals } = await desk();
    await expect(proposals.propose([{ tool: 'customers_list', input: {} }])).rejects.toMatchObject({
      code: 'not_a_command',
    });
    // A model that sends a field it was never shown (the health note, the business, an id).
    for (const input of [
      { name: 'x', health: 'y' },
      { name: 'x', businessId: 'someone-else' },
      { name: 'x', commandId: 'mine' },
    ]) {
      await expect(proposals.propose([{ tool: 'customers_create', input }])).rejects.toMatchObject({
        code: 'invalid_input',
      });
    }
    await expect(
      proposals.propose([{ tool: 'customers_create', input: { name: 5 } }]),
    ).rejects.toBeInstanceOf(ProposalError);
  });

  it('keeps a copy of the input, so a later change of the draft changes nothing', async () => {
    const { proposals } = await desk();
    const input = { name: 'Vorher' };
    const proposal = await proposals.propose([{ tool: 'customers_create', input }]);
    input.name = 'Nachher';
    expect(proposal.steps[0]?.input).toEqual({ name: 'Vorher' });
    expect(proposals.get(proposal.id)).toBe(proposal);
    expect(proposals.get('unknown')).toBeUndefined();
    expect(() => proposals.status('unknown')).toThrow(ProposalError);
  });
});

describe('a step that needs explicit confirmation', () => {
  const steps: DraftStep[] = [
    { tool: 'invoices_draft_create', input: { title: 'Entwurf' } },
    { tool: 'invoices_issue', input: { title: 'Rechnung März' } },
    { tool: 'customers_create', input: { name: 'Muster AG' } },
  ];

  it('is never confirmed together with another step', async () => {
    const { t, proposals } = await desk();
    const proposal = await proposals.propose(steps);
    expect(proposal.steps.map((step) => step.confirmation)).toEqual([
      'ordinary',
      'explicit',
      'ordinary',
    ]);
    const before = await t.snapshot();
    await expect(proposals.confirm(proposal.id)).rejects.toMatchObject({ code: 'explicit_alone' });
    const ids = proposal.steps.map((step) => step.id);
    await expect(proposals.confirm(proposal.id, ids.slice(0, 2))).rejects.toMatchObject({
      code: 'explicit_alone',
    });
    await expect(proposals.confirm(proposal.id, ids.slice(1))).rejects.toMatchObject({
      code: 'explicit_alone',
    });
    expect(await t.snapshot()).toEqual(before);
  });

  it('is confirmed alone, in the order of the proposal, one tap at a time', async () => {
    const { t, proposals } = await desk();
    const proposal = await proposals.propose(steps);
    const [first, second, third] = proposal.steps.map((step) => step.id) as [
      string,
      string,
      string,
    ];
    expect(proposals.nextTap(proposal.id)).toEqual([first]);
    await expect(proposals.confirm(proposal.id, [second])).rejects.toMatchObject({
      code: 'out_of_order',
    });
    await proposals.confirm(proposal.id, [first]);
    expect(proposals.nextTap(proposal.id)).toEqual([second]);
    expect(await eventTypes(t)).toEqual(['invoice_draft.created']);
    await proposals.confirm(proposal.id, [second]);
    expect(await eventTypes(t)).toEqual(['invoice_draft.created', 'invoice.issued']);
    expect(proposals.status(proposal.id)).toBe('pending');
    expect(proposals.nextTap(proposal.id)).toEqual([third]);
    await proposals.confirm(proposal.id);
    expect(proposals.status(proposal.id)).toBe('confirmed');
    expect(proposals.nextTap(proposal.id)).toEqual([]);
  });

  it('puts the ordinary steps between two explicit ones into one tap each side', async () => {
    const { proposals } = await desk();
    const proposal = await proposals.propose([
      { tool: 'customers_create', input: { name: 'A' } },
      { tool: 'customers_create', input: { name: 'B' } },
      { tool: 'invoices_issue', input: { title: 'R1' } },
      { tool: 'invoices_issue', input: { title: 'R2' } },
    ]);
    const ids = proposal.steps.map((step) => step.id);
    expect(proposals.nextTap(proposal.id)).toEqual([ids[0], ids[1]]);
    await proposals.confirm(proposal.id, ids.slice(0, 2));
    expect(proposals.nextTap(proposal.id)).toEqual([ids[2]]);
  });

  it('refuses a step that is not in the proposal', async () => {
    const { proposals } = await desk();
    const proposal = await proposals.propose(steps);
    await expect(proposals.confirm(proposal.id, ['nothing'])).rejects.toMatchObject({
      code: 'unknown_step',
    });
    await expect(proposals.confirm('nothing')).rejects.toMatchObject({ code: 'not_found' });
    expect(() => proposals.nextTap('nothing')).toThrow(ProposalError);
  });
});

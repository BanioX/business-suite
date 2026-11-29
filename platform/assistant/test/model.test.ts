import { describe, expect, it } from 'vitest';
import { ask, createFixedModel, createProposalDesk, createToolbox } from '../src';
import { EXPLICIT, contract, custom, eventTypes, exposure, owner, setup } from './fixtures';

const toolbox = createToolbox({ contract, exposure, explicitConfirmation: EXPLICIT });

describe('the model port with fixed answers', () => {
  async function run(person = owner) {
    const base = await setup(person);
    const desk = createProposalDesk({
      toolbox,
      person,
      businessId: base.t.businessId,
      actorId: 'tester',
      ids: base.t.ids,
      invoke: base.invoke,
    });
    const model = createFixedModel([
      {
        when: 'neuer Kunde',
        answer: {
          kind: 'proposal',
          note: 'Ich lege den Kunden an.',
          steps: [{ tool: 'customers_create', input: { name: 'Muster AG' } }],
        },
      },
      { when: /Rechnung/, answer: { kind: 'question', text: 'Für welchen Kunden?' } },
    ]);
    return { ...base, desk, model, options: { model, toolbox, person, desk } };
  }

  it('turns the text of the person into a proposal that waits, with no change to the data', async () => {
    const { t, desk, options } = await run();
    const before = await t.snapshot();
    const reply = await ask(options, 'Bitte neuer Kunde Muster AG');
    expect(reply.kind).toBe('proposal');
    if (reply.kind === 'proposal') {
      expect(reply.proposal.note).toBe('Ich lege den Kunden an.');
      expect(desk.status(reply.proposal.id)).toBe('pending');
    }
    expect(await t.snapshot()).toEqual(before);
  });

  it('gives back a question as it is', async () => {
    const { options } = await run();
    expect(await ask(options, 'Eine Rechnung bitte')).toEqual({
      kind: 'question',
      text: 'Für welchen Kunden?',
    });
    expect(await ask(options, 'Etwas ganz anderes')).toEqual({
      kind: 'question',
      text: 'Which one do you mean?',
    });
  });

  it('sends the model the text and the tools of the person, and never a sensitive field', async () => {
    const { model, options } = await run();
    await ask(options, 'neuer Kunde');
    const [request] = model.requests;
    expect(request?.text).toBe('neuer Kunde');
    expect(request?.tools.map((tool) => tool.name).sort()).toEqual([
      'customers_create',
      'customers_list',
      'invoices_draft_create',
      'invoices_issue',
      'team_wages_set',
    ]);
    const sent = JSON.stringify(request);
    expect(sent).not.toMatch(/health|phone|commandId|journal|notes/);
    expect(Object.keys(request ?? {}).sort()).toEqual(['text', 'tools']);
  });

  it('offers a person only their own tools', async () => {
    const { model, options } = await run(custom({ customers: 'view' }));
    // The fixed answer asks for a tool the person is not offered: the proposal is refused.
    await expect(ask(options, 'neuer Kunde')).rejects.toMatchObject({ code: 'not_allowed' });
    expect(model.requests[0]?.tools.map((tool) => tool.name)).toEqual(['customers_list']);
  });

  it('runs once the person confirms, like a command of the interface', async () => {
    const { t, desk, options } = await run();
    const reply = await ask(options, 'neuer Kunde');
    if (reply.kind !== 'proposal') {
      throw new Error('expected a proposal');
    }
    await desk.confirm(reply.proposal.id);
    expect(await eventTypes(t)).toEqual(['customer.created']);
  });
});

import type { AccessContext } from '@onestrand/access';
import type { Invoker } from '@onestrand/client';
import type { IdGenerator } from '@onestrand/contract';
import type { ConfirmationKind, Toolbox } from './toolbox';
import { cloneJson, strayKey, topLevelFields } from './schema';

/** The step a model or a piece of code asks for: a tool by name and its input. */
export interface DraftStep {
  tool: string;
  input: Readonly<Record<string, unknown>>;
}

/** One step of a proposal: a command with its input, waiting for the person. */
export interface ProposalStep {
  /** Stable within the proposal: `<proposal id>:<position>`. */
  id: string;
  operation: string;
  /** The input without the business and the command id; the client adds both. */
  input: Readonly<Record<string, unknown>>;
  /** Fixed when the proposal is made, so confirming again repeats the command safely. */
  commandId: string;
  confirmation: ConfirmationKind;
}

/** A list of commands with inputs that waits for the person. */
export interface Proposal {
  id: string;
  /** What the assistant says about it, for the person; may be empty. */
  note: string;
  /** The person it was made for: only this person confirms or rejects it. */
  actorId: string;
  steps: readonly ProposalStep[];
}

export type ProposalStatus = 'pending' | 'confirmed' | 'rejected';

export type ProposalErrorCode =
  | 'not_found'
  | 'no_steps'
  | 'unknown_tool'
  | 'not_a_command'
  | 'not_allowed'
  | 'invalid_input'
  | 'unknown_step'
  | 'out_of_order'
  | 'explicit_alone'
  | 'rejected'
  | 'busy'
  | 'business_mismatch'
  | 'other_person';

/** A proposal that cannot be made or a confirmation that cannot be done, with a code. */
export class ProposalError extends Error {
  readonly code: ProposalErrorCode;

  constructor(code: ProposalErrorCode, message: string) {
    super(message);
    this.name = 'ProposalError';
    this.code = code;
  }
}

/** What one confirmation did. */
export interface ConfirmResult {
  status: ProposalStatus;
  /** The steps that ran in this call, with what they gave back; steps done before are not listed. */
  ran: readonly { stepId: string; result: unknown }[];
  /** The step that failed and why; the steps after it did not run, and confirming again retries it. */
  failed?: { stepId: string; error: unknown };
}

/** Everything the desk needs from the edition. */
export interface DeskOptions {
  toolbox: Toolbox;
  /** The person acting on this device: the tools are checked against their rights. */
  person: AccessContext;
  /** The business the proposals are for; the invoker must be bound to the same business. */
  businessId: string;
  /** The person this desk acts for: recorded in every proposal; nobody else confirms or rejects it. */
  actorId: string;
  /** Ids for proposals and for the commands of their steps. */
  ids: IdGenerator;
  /**
   * Runs one command with the rights of the person: the invoker of `@onestrand/client` over the
   * use cases that the guard of `@onestrand/access` has wrapped. The desk never calls a use case
   * of its own, so a step runs exactly like a command of the interface.
   */
  invoke: Invoker;
}

/** The proposals of one device and one person, in memory. */
export interface ProposalDesk {
  /**
   * Makes a proposal of steps a model or a piece of code asked for. Every step must be a command
   * of a tool this person is offered, with an input the contract accepts. Nothing is written.
   */
  propose: (steps: readonly DraftStep[], note?: string) => Promise<Proposal>;
  get: (proposalId: string) => Proposal | undefined;
  status: (proposalId: string) => ProposalStatus;
  /**
   * The ids of the steps one tap confirms next: the run of ordinary steps that follows what is
   * done, or the one explicit step that comes next, alone. Empty when nothing is left.
   */
  nextTap: (proposalId: string) => readonly string[];
  /**
   * Confirms steps and runs them in the order of the proposal. Without `stepIds` it takes
   * everything that is left, which a proposal with an explicit step does not allow (`explicit_alone`):
   * use `nextTap` for what one tap may do. A step already done is not run again; confirming twice
   * changes nothing. While a confirmation runs, another call for the same proposal is `busy`.
   * `by` is the person confirming (the person of the desk if omitted); another one is `other_person`.
   */
  confirm: (proposalId: string, stepIds?: readonly string[], by?: string) => Promise<ConfirmResult>;
  /** Rejects what is left of a proposal. It runs nothing and writes nothing. */
  reject: (proposalId: string, by?: string) => void;
}

interface Entry {
  proposal: Proposal;
  status: ProposalStatus;
  done: Map<string, unknown>;
  /** True while a confirmation runs its steps. */
  busy: boolean;
}

function checkActor(entry: Entry, by: string): void {
  if (entry.proposal.actorId !== by) {
    throw new ProposalError(
      'other_person',
      'A proposal is confirmed or rejected by its own person',
    );
  }
}

function entryOf(entries: ReadonlyMap<string, Entry>, proposalId: string): Entry {
  const entry = entries.get(proposalId);
  if (entry === undefined) {
    throw new ProposalError('not_found', `No proposal ${proposalId}`);
  }
  return entry;
}

export function createProposalDesk(options: DeskOptions): ProposalDesk {
  const { toolbox, person, businessId, actorId, ids, invoke } = options;
  if (invoke.businessId !== businessId) {
    throw new ProposalError(
      'business_mismatch',
      'The invoker is bound to another business than the desk',
    );
  }
  const entries = new Map<string, Entry>();

  const left = (entry: Entry): readonly ProposalStep[] =>
    entry.proposal.steps.filter((step) => !entry.done.has(step.id));

  const tap = (steps: readonly ProposalStep[]): readonly string[] => {
    const [first] = steps;
    if (first === undefined) {
      return [];
    }
    if (first.confirmation === 'explicit') {
      return [first.id];
    }
    const run: string[] = [];
    for (const step of steps) {
      if (step.confirmation === 'explicit') {
        break;
      }
      run.push(step.id);
    }
    return run;
  };

  const build = (draft: readonly DraftStep[], note: string): Proposal => {
    if (draft.length === 0) {
      throw new ProposalError('no_steps', 'A proposal needs at least one step');
    }
    const offered = new Map(toolbox.offeredTo(person).map((tool) => [tool.name, tool] as const));
    const id = ids.next();
    const steps = draft.map((step, index): ProposalStep => {
      const tool = offered.get(step.tool);
      const operation = toolbox.operationOf(step.tool);
      if (operation === undefined) {
        throw new ProposalError('unknown_tool', `There is no tool ${step.tool}`);
      }
      if (tool === undefined) {
        throw new ProposalError(
          'not_allowed',
          `The tool ${step.tool} is not offered to this person`,
        );
      }
      if (tool.kind !== 'command') {
        throw new ProposalError(
          'not_a_command',
          `The tool ${step.tool} reads; a proposal holds commands`,
        );
      }
      const allowed = new Set(topLevelFields(tool.inputSchema));
      const stray = Object.keys(step.input).filter((field) => !allowed.has(field));
      if (stray.length > 0) {
        throw new ProposalError('invalid_input', `${step.tool}: no such field ${stray.join(', ')}`);
      }
      const commandId = ids.next();
      const checked = operation.input.safeParse({ ...step.input, businessId, commandId });
      if (!checked.success) {
        const first = checked.error.issues[0];
        throw new ProposalError(
          'invalid_input',
          `${step.tool}: ${first?.path.map(String).join('.') ?? ''} ${first?.message ?? 'does not fit'}`.trim(),
        );
      }
      // No hidden field and no key the contract does not know, at any depth.
      const bad = strayKey(step.input, checked.data, toolbox.hiddenFields);
      if (bad !== undefined) {
        throw new ProposalError('invalid_input', `${step.tool}: no such field ${bad}`);
      }
      return {
        id: `${id}:${index}`,
        operation: operation.name,
        input: cloneJson(step.input),
        commandId,
        confirmation: tool.confirmation,
      };
    });
    const proposal: Proposal = Object.freeze({ id, note, actorId, steps: Object.freeze(steps) });
    entries.set(id, { proposal, status: 'pending', done: new Map(), busy: false });
    return proposal;
  };

  return {
    propose: (draft, note = '') => {
      try {
        return Promise.resolve(build(draft, note));
      } catch (error) {
        return Promise.reject(
          error instanceof Error ? error : new Error(String(error), { cause: error }),
        );
      }
    },
    get: (proposalId) => entries.get(proposalId)?.proposal,
    status: (proposalId) => entryOf(entries, proposalId).status,
    nextTap: (proposalId) => {
      const entry = entryOf(entries, proposalId);
      return entry.status === 'pending' ? tap(left(entry)) : [];
    },
    confirm: async (proposalId, stepIds, by = actorId) => {
      const entry = entryOf(entries, proposalId);
      checkActor(entry, by);
      if (entry.busy) {
        throw new ProposalError('busy', `Proposal ${proposalId} is being confirmed`);
      }
      if (entry.status === 'rejected') {
        throw new ProposalError('rejected', `Proposal ${proposalId} was rejected`);
      }
      const remaining = left(entry);
      const wanted = stepIds ?? remaining.map((step) => step.id);
      const known = new Set(entry.proposal.steps.map((step) => step.id));
      const unknown = wanted.find((stepId) => !known.has(stepId));
      if (unknown !== undefined) {
        throw new ProposalError('unknown_step', `Proposal ${proposalId} has no step ${unknown}`);
      }
      const todo = remaining.filter((step) => wanted.includes(step.id));
      if (todo.some((step) => step.confirmation === 'explicit') && todo.length > 1) {
        throw new ProposalError(
          'explicit_alone',
          'A step that needs explicit confirmation is confirmed alone, never together with others',
        );
      }
      if (todo.some((step, index) => step.id !== remaining[index]?.id)) {
        throw new ProposalError('out_of_order', 'Steps are confirmed in the order of the proposal');
      }
      const ran: { stepId: string; result: unknown }[] = [];
      entry.busy = true;
      try {
        for (const step of todo) {
          try {
            const result = await invoke(step.operation, step.input, { commandId: step.commandId });
            entry.done.set(step.id, result);
            ran.push({ stepId: step.id, result });
          } catch (error) {
            return { status: entry.status, ran, failed: { stepId: step.id, error } };
          }
        }
        if (left(entry).length === 0) {
          entry.status = 'confirmed';
        }
        return { status: entry.status, ran };
      } finally {
        entry.busy = false;
      }
    },
    reject: (proposalId, by = actorId) => {
      const entry = entryOf(entries, proposalId);
      checkActor(entry, by);
      if (entry.busy) {
        throw new ProposalError('busy', `Proposal ${proposalId} is being confirmed`);
      }
      if (entry.status === 'pending') {
        entry.status = 'rejected';
      }
    },
  };
}

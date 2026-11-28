import type { AccessContext } from '@onestrand/access';
import { cloneJson } from './schema';
import type { DraftStep, Proposal, ProposalDesk } from './proposal';
import type { ModelTool, Toolbox } from './toolbox';

/** What goes through the port to a model: the words of the person and the tools they may use. */
export interface ModelRequest {
  text: string;
  tools: readonly ModelTool[];
}

/** What comes back: steps for a proposal, or a question to the person. Never an action. */
export type ModelAnswer =
  | { kind: 'proposal'; note?: string; steps: readonly DraftStep[] }
  | { kind: 'question'; text: string };

/**
 * The port to the model behind the assistant (decision S-24, option a). Stage 1 has no service
 * behind it: only the implementation for tests below. Whatever stands behind it later gets
 * `ModelRequest` and nothing else, so nothing the data marks as sensitive can reach it.
 */
export interface AssistantModel {
  answer: (request: ModelRequest) => Promise<ModelAnswer>;
}

/** A rule of the model for tests: when the text matches, this answer. */
export interface FixedAnswer {
  when: string | RegExp;
  answer: ModelAnswer;
}

/** The model of the tests: fixed answers, no network, and a record of every request it got. */
export interface FixedModel extends AssistantModel {
  readonly requests: readonly ModelRequest[];
}

/**
 * Answers by rule, the first that matches (a string matches when the text contains it). A text
 * no rule matches is answered with `fallback`, or with a question.
 */
export function createFixedModel(
  rules: readonly FixedAnswer[],
  fallback: ModelAnswer = { kind: 'question', text: 'Which one do you mean?' },
): FixedModel {
  const requests: ModelRequest[] = [];
  return {
    requests,
    answer: (request) => {
      requests.push(cloneJson(request));
      const rule = rules.find(({ when }) =>
        typeof when === 'string' ? request.text.includes(when) : when.test(request.text),
      );
      return Promise.resolve(rule?.answer ?? fallback);
    },
  };
}

/** What the assistant gives the person. */
export type AssistantReply =
  { kind: 'question'; text: string } | { kind: 'proposal'; proposal: Proposal };

export interface AskOptions {
  model: AssistantModel;
  toolbox: Toolbox;
  person: AccessContext;
  desk: ProposalDesk;
}

/**
 * One round: the text of the person and the tools they may use go to the model; what comes back
 * is a question, or a proposal that waits at the desk. Nothing is changed in the data.
 */
export async function ask(options: AskOptions, text: string): Promise<AssistantReply> {
  const { model, toolbox, person, desk } = options;
  const answer = await model.answer({
    text,
    tools: toolbox.forModel(toolbox.offeredTo(person)),
  });
  if (answer.kind === 'question') {
    return answer;
  }
  return { kind: 'proposal', proposal: await desk.propose(answer.steps, answer.note) };
}

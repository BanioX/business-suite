import { decideAccess, type AccessContext } from '@onestrand/access';
import {
  fragmentProblems,
  operationJsonSchema,
  type ContractFragment,
  type JsonSchema,
  type Operation,
  type OperationAccess,
} from '@onestrand/contract';
import {
  exposureOf,
  exposureProblems,
  hiddenFieldsOf,
  type ExposurePolicy,
  type ExposureWithheld,
} from './exposure';
import { requiresAnyOf, withoutFields } from './schema';

/** The fields the assistant sets itself, so a model neither sees nor forges them. */
const BASE_FIELDS: ReadonlySet<string> = new Set(['businessId', 'commandId']);

/** The sentence added to the description of an operation that needs explicit confirmation. */
export const EXPLICIT_SENTENCE =
  'Needs explicit confirmation: the person confirms this step alone, never together with others.';

/** What the edition tells the assistant. */
export interface AssistantSetup {
  /** The composed contract: one tool definition for each of its operations. */
  contract: ContractFragment;
  /** The sensitivity of the data; without it no function has a table and nothing is held back. */
  exposure?: ExposurePolicy;
  /**
   * Operations after which something is locked or a third party receives something (an offer or
   * invoice issued, a report signed). They are confirmed one at a time. The contract has no field
   * for it yet (debt TD-171), so the edition lists them by name.
   */
  explicitConfirmation?: readonly string[];
}

/** The two kinds of confirmation of a step. */
export type ConfirmationKind = 'ordinary' | 'explicit';

/** Why a definition is not offered to any model, whoever the person is. */
export type WithheldReason = ExposureWithheld | 'required_input_hidden';

/** An operation turned into a tool of an assistant. */
export interface OfferedTool {
  /** Stable name for a model: the operation name with its dots as underscores. */
  name: string;
  operation: string;
  kind: 'command' | 'query';
  /** English, technical: the summary of the operation, with the sentence on confirmation if needed. */
  description: string;
  /** What a model may send: no business, no command id, no field of data it may not see. */
  inputSchema: JsonSchema;
  /** What comes back, without the fields of data it may not see. */
  outputSchema: JsonSchema;
  /** The right the person needs for the tool: the access of the operation. */
  access: OperationAccess;
  confirmation: ConfirmationKind;
}

/** An operation that has no tool for a model, with the reason; its schemas are not kept. */
export interface WithheldTool {
  name: string;
  operation: string;
  withheld: WithheldReason;
}

/** Exactly one per operation of the contract. */
export type ToolDefinition = OfferedTool | WithheldTool;

/** What goes through the port of the model: nothing else about a tool is passed. */
export interface ModelTool {
  name: string;
  description: string;
  inputSchema: JsonSchema;
}

/** An error of the setup of the assistant, with a code. */
export class AssistantError extends Error {
  readonly code: 'invalid_setup' | 'unknown_tool';

  constructor(code: 'invalid_setup' | 'unknown_tool', message: string) {
    super(message);
    this.name = 'AssistantError';
    this.code = code;
  }
}

/** The tools of one edition. */
export interface Toolbox {
  /** One definition for every operation of the contract, in its order. */
  readonly definitions: readonly ToolDefinition[];
  /** The tools this person may use: allowed by the right, not withheld by the data. */
  offeredTo: (person: AccessContext) => readonly OfferedTool[];
  /** What the port of the model gets: tools by name, description and input schema. */
  forModel: (tools: readonly OfferedTool[]) => readonly ModelTool[];
  /** The operation behind a tool name, whoever may use it. */
  operationOf: (toolName: string) => Operation | undefined;
  /** The fields no model sees, in any operation: a draft step may carry none of them at any depth. */
  readonly hiddenFields: ReadonlySet<string>;
  /**
   * A result with the hidden fields taken out, before a model sees it. For an operation that is
   * not an offered tool (withheld or unknown) it throws `AssistantError('unknown_tool')`.
   */
  redact: (operation: string, value: unknown) => unknown;
}

/** The name of the tool of an operation: `facility.keys.issue` is `facility_keys_issue`. */
export function toolName(operation: string): string {
  return operation.replaceAll('.', '_');
}

/** Mistakes of the setup, as data. */
export function setupProblems(setup: AssistantSetup): readonly string[] {
  const problems: string[] = [];
  const names = new Set(Object.keys(setup.contract));
  // The form first: a name that is not a plain operation name must never reach the generated text.
  for (const problem of fragmentProblems(setup.contract)) {
    problems.push(`contract ${problem.operation}: ${problem.part} ${problem.message}`);
  }
  for (const name of setup.explicitConfirmation ?? []) {
    if (!names.has(name)) {
      problems.push(`explicitConfirmation ${name}: the contract has no such operation`);
    } else if (setup.contract[name]?.kind !== 'command') {
      problems.push(`explicitConfirmation ${name}: only a command can be confirmed`);
    }
  }
  const byTool = new Map<string, string>();
  for (const name of names) {
    const tool = toolName(name);
    const other = byTool.get(tool);
    if (other !== undefined) {
      problems.push(`${name} and ${other} have the same tool name ${tool}`);
    }
    byTool.set(tool, name);
  }
  return [...problems, ...(setup.exposure === undefined ? [] : exposureProblems(setup.exposure))];
}

function define(
  operation: Operation,
  setup: AssistantSetup,
): { definition: ToolDefinition; hidden: ReadonlySet<string> } {
  const name = toolName(operation.name);
  const exposure = exposureOf(operation.access.feature, setup.exposure);
  if (exposure.withheld !== undefined) {
    return {
      definition: { name, operation: operation.name, withheld: exposure.withheld },
      hidden: exposure.hiddenFields,
    };
  }
  const schemas = operationJsonSchema(operation);
  const taken = new Set([...BASE_FIELDS, ...exposure.hiddenFields]);
  // An input that cannot be given without a field the model may not see has no tool.
  if (requiresAnyOf(schemas.input, exposure.hiddenFields)) {
    return {
      definition: { name, operation: operation.name, withheld: 'required_input_hidden' },
      hidden: exposure.hiddenFields,
    };
  }
  const confirmation: ConfirmationKind = setup.explicitConfirmation?.includes(operation.name)
    ? 'explicit'
    : 'ordinary';
  return {
    definition: {
      name,
      operation: operation.name,
      kind: operation.kind,
      description:
        confirmation === 'explicit'
          ? `${operation.summary} ${EXPLICIT_SENTENCE}`
          : operation.summary,
      inputSchema: withoutFields(schemas.input, taken),
      outputSchema: withoutFields(schemas.output, exposure.hiddenFields),
      access: schemas.access,
      confirmation,
    },
    hidden: exposure.hiddenFields,
  };
}

function isOffered(definition: ToolDefinition): definition is OfferedTool {
  return !('withheld' in definition);
}

function scrub(value: unknown, hidden: ReadonlySet<string>): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => scrub(item, hidden));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([field]) => !hidden.has(field))
        .map(([field, inner]) => [field, scrub(inner, hidden)]),
    );
  }
  return value;
}

/**
 * Builds the tools of an edition: one definition per operation, from the same contract the app
 * and the client use. Throws an `AssistantError` (`invalid_setup`) if the setup is wrong.
 */
export function createToolbox(setup: AssistantSetup): Toolbox {
  const problems = setupProblems(setup);
  if (problems.length > 0) {
    throw new AssistantError('invalid_setup', problems.join('; '));
  }
  const built = Object.values(setup.contract).map((operation) => define(operation, setup));
  const definitions = built.map(({ definition }) => definition);
  // Only an offered tool has a result a model may see; for any other name `redact` refuses.
  const offeredHidden = new Map(
    built
      .filter(({ definition }) => isOffered(definition))
      .map(({ definition, hidden }) => [definition.operation, hidden] as const),
  );
  const operations = new Map(
    Object.values(setup.contract).map(
      (operation) => [toolName(operation.name), operation] as const,
    ),
  );
  const toolbox: Toolbox = {
    definitions,
    hiddenFields: hiddenFieldsOf(setup.exposure),
    offeredTo: (person) =>
      definitions.filter(isOffered).filter((tool) => decideAccess(tool.access, person).allowed),
    forModel: (tools) =>
      tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
    operationOf: (name) => operations.get(name),
    redact: (operation, value) => {
      const hidden = offeredHidden.get(operation);
      if (hidden === undefined) {
        throw new AssistantError('unknown_tool', `${operation} is not an offered tool`);
      }
      return scrub(value, hidden);
    },
  };
  return Object.freeze(toolbox);
}

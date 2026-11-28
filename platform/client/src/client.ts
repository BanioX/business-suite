import {
  CommandError,
  type ContractFragment,
  type IdGenerator,
  type Operation,
} from '@onestrand/contract';
import type { CallOptions, Client } from './types';
import type { Transport } from './transport';

/** What a client is bound to. */
export interface ClientOptions {
  /** The business every call is made for. The caller never passes it, so it cannot be forged. */
  businessId: string;
  /** Where the id of a command comes from when a call does not bring one. */
  ids?: IdGenerator;
}

/** One call by operation name, for code that does not know the contract by type. */
export type Invoker = ((
  name: string,
  input: unknown,
  options?: CallOptions,
) => Promise<unknown>) & {
  /** The business every call of this invoker is made for. */
  readonly businessId: string;
};

const BASE_FIELDS = ['businessId', 'commandId'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function issuesOf(error: { issues: readonly { path: PropertyKey[]; message: string }[] }): string {
  return error.issues
    .map((issue) => `${issue.path.map(String).join('.') || '(input)'}: ${issue.message}`)
    .join('; ');
}

function checkedContract(contract: ContractFragment): ReadonlyMap<string, Operation> {
  const operations = new Map<string, Operation>();
  for (const [key, operation] of Object.entries(contract)) {
    if (operation.name !== key) {
      throw new TypeError(
        `The key ${key} of the contract is not the name ${operation.name} of its operation`,
      );
    }
    operations.set(key, operation);
  }
  return operations;
}

/**
 * One call by name. It checks the input against the schema of the operation (a wrong shape is
 * `invalid`, nothing is sent), adds the business and, for a command, the id, sends it through the
 * transport and checks the result against the output schema. A name the contract does not have is
 * `not_found`.
 */
export function createInvoker(
  contract: ContractFragment,
  transport: Transport,
  options: ClientOptions,
): Invoker {
  const operations = checkedContract(contract);
  const { businessId, ids } = options;
  const invoke = async (name: string, input: unknown, callOptions?: CallOptions) => {
    const operation = operations.get(name);
    if (operation === undefined) {
      throw new CommandError('not_found', `The contract has no operation ${name}`);
    }
    if (!isRecord(input)) {
      throw new CommandError('invalid', `The input of ${name} must be an object`);
    }
    for (const field of BASE_FIELDS) {
      if (Object.hasOwn(input, field)) {
        throw new CommandError(
          'invalid',
          `The input of ${name} must not carry ${field}: the client sets it`,
        );
      }
    }
    let full: Record<string, unknown>;
    if (operation.kind === 'command') {
      const commandId = callOptions?.commandId ?? ids?.next();
      if (commandId === undefined) {
        throw new TypeError(
          `A command needs a commandId: pass one with the call or give the client an id generator`,
        );
      }
      full = { ...input, businessId, commandId };
    } else {
      full = { ...input, businessId };
    }
    const checked = operation.input.safeParse(full);
    if (!checked.success) {
      throw new CommandError(
        'invalid',
        `Input of ${name} does not fit: ${issuesOf(checked.error)}`,
      );
    }
    // What the schema accepted is what goes out: a key the schema does not know is not sent.
    const accepted: unknown = checked.data;
    if (!isRecord(accepted)) {
      throw new CommandError('invalid', `The input of ${name} must be an object`);
    }
    const result = await transport.send({
      operation: name,
      kind: operation.kind,
      input: accepted,
    });
    const output = operation.output.safeParse(result);
    if (!output.success) {
      throw new CommandError(
        'invalid',
        `Result of ${name} does not fit its schema: ${issuesOf(output.error)}`,
      );
    }
    return output.data;
  };
  return Object.assign(invoke, { businessId });
}

type Call = (input: unknown, options?: CallOptions) => Promise<unknown>;
interface Node {
  [segment: string]: Node | Call;
}

function nodeAt(root: Node, path: readonly string[], name: string): Node {
  let node = root;
  for (const segment of path) {
    const next = node[segment];
    if (typeof next === 'function') {
      throw new TypeError(`Operation ${name} would sit inside the operation of the same path`);
    }
    if (next === undefined) {
      const created: Node = Object.create(null) as Node;
      node[segment] = created;
      node = created;
    } else {
      node = next;
    }
  }
  return node;
}

function deepFreeze(node: Node): Node {
  for (const child of Object.values(node)) {
    if (typeof child !== 'function') {
      deepFreeze(child);
    }
  }
  return Object.freeze(node);
}

/**
 * The client of a contract: one function for every operation, nested by the segments of its name.
 * What is not in the contract is not there, in the type and at run time. Two operations of which
 * one is the namespace of the other (`a.b` and `a.b.c`) cannot both be calls, so that contract is
 * refused with a `TypeError`.
 */
export function createClient<const TContract extends ContractFragment>(
  contract: TContract,
  transport: Transport,
  options: ClientOptions,
): Client<TContract> {
  const invoke = createInvoker(contract, transport, options);
  const root: Node = Object.create(null) as Node;
  for (const name of checkedContract(contract).keys()) {
    const path = name.split('.');
    const last = path.pop() ?? name;
    const node = nodeAt(root, path, name);
    if (node[last] !== undefined) {
      throw new TypeError(`Operation ${name} would be a namespace and a call at once`);
    }
    node[last] = (input: unknown, callOptions?: CallOptions) => invoke(name, input, callOptions);
  }
  // The shape is built from the names the type reads; the cast is the one place the two meet.
  return deepFreeze(root) as unknown as Client<TContract>;
}

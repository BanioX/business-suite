import type {
  ContractFragment,
  Operation,
  OperationInput,
  OperationOutput,
} from '@onestrand/contract';

/**
 * The types of the client are functions of the contract it is built from: one call for every
 * operation, nested by the segments of its name (`customers.create` is `client.customers.create`).
 * An operation that is not in the contract is not a property of the type, so it does not compile.
 */

/** The base fields the client fills in itself: the business it is bound to and the command id. */
export type BaseField = 'businessId' | 'commandId';

/** What a caller passes to one operation: its input without the base fields. */
export type CallInput<TOperation extends Operation> = Omit<OperationInput<TOperation>, BaseField>;

/** Extra choices of one call of a command. */
export interface CallOptions {
  /**
   * The id that makes the command repeatable: the same id again returns the stored result and
   * changes nothing. Without it the client takes the next id of its generator.
   */
  commandId?: string;
}

/** One call: a command takes options, a query does not. */
export type ClientCall<TOperation extends Operation> = TOperation['kind'] extends 'command'
  ? (input: CallInput<TOperation>, options?: CallOptions) => Promise<OperationOutput<TOperation>>
  : (input: CallInput<TOperation>) => Promise<OperationOutput<TOperation>>;

type Segments<TName extends string> = TName extends `${infer THead}.${infer TRest}`
  ? [THead, ...Segments<TRest>]
  : [TName];

type Nest<TPath extends readonly string[], TLeaf> = TPath extends readonly [
  infer THead extends string,
  ...infer TRest extends string[],
]
  ? { readonly [TKey in THead]: Nest<TRest, TLeaf> }
  : TLeaf;

type UnionToIntersection<TUnion> = (
  TUnion extends unknown ? (value: TUnion) => void : never
) extends (value: infer TIntersection) => void
  ? TIntersection
  : never;

/** The client of a contract: `client.customers.create(input)`. */
export type Client<TContract extends ContractFragment> = UnionToIntersection<
  {
    [TName in keyof TContract & string]: Nest<Segments<TName>, ClientCall<TContract[TName]>>;
  }[keyof TContract & string]
>;

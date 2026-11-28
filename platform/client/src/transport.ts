import { CommandError } from '@onestrand/contract';

/**
 * What the client sends: the name of an operation and its whole input, base fields included. The
 * client has checked the input against the schema of the operation before it sends it.
 */
export interface OperationRequest {
  operation: string;
  kind: 'command' | 'query';
  input: Readonly<Record<string, unknown>>;
}

/**
 * The port between the client and whatever runs the operation. Here there is one way, «in
 * process»; a transport over a network would be another implementation of this port, and a later
 * decision (stage 2).
 */
export interface Transport {
  send: (request: OperationRequest) => Promise<unknown>;
}

/**
 * Use cases by operation name, as an edition gives them out. An entry may be missing; the type of
 * a use case is not asked beyond «takes an input, gives a promise», because the client has
 * checked the input.
 */
export interface UseCaseMap {
  readonly [operation: string]: ((input: never) => Promise<unknown>) | undefined;
}

/**
 * The transport that calls the use cases of the same process, for example the ones of
 * `startEdition`, which the guard of `@onestrand/access` has already wrapped: the rights of the
 * person acting are checked there, not here. An operation without a use case is `not_found`.
 */
export function inProcessTransport(useCases: UseCaseMap): Transport {
  return {
    send: async ({ operation, input }) => {
      const useCase = Object.hasOwn(useCases, operation) ? useCases[operation] : undefined;
      if (useCase === undefined) {
        throw new CommandError('not_found', `No use case for operation ${operation}`);
      }
      // The client checked `input` against the schema of the operation; the use case parses it
      // again, as it does for every caller.
      return (useCase as (value: unknown) => Promise<unknown>)(input);
    },
  };
}

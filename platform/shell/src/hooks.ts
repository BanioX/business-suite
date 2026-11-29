import { useCallback, useEffect, useMemo, useState } from 'react';
import { holdsRight, levelOf, levelReaches, type AccessContext } from '@onestrand/access';
import {
  CommandError,
  type AccessLevel,
  type CommandOperation,
  type OperationInput,
  type OperationOutput,
  type QueryOperation,
} from '@onestrand/contract';
import type { LocalDate } from '@onestrand/core';
import { useAppData } from './app-data';
import { useShellTexts } from './config';
import { useDetailedSwitch } from './detailed';

/** What a page passes to a query: everything but the business, which the app knows. */
export type QueryInput<TOperation extends QueryOperation> = Omit<
  OperationInput<TOperation>,
  'businessId'
>;
/** What a page passes to a command: the app adds the business and a fresh `commandId`. */
export type CommandInput<TOperation extends CommandOperation> = Omit<
  OperationInput<TOperation>,
  'businessId' | 'commandId'
>;

/**
 * `stale`: the result still answers the input before while the query for the new input runs. A
 * page may keep showing it so nothing flickers; what leaves the page (a PDF, a file) waits.
 */
export type QueryResult<TData> =
  | { status: 'loading'; data: undefined; error: undefined; stale?: true }
  | { status: 'ready'; data: TData; error: undefined; stale?: true }
  | { status: 'error'; data: undefined; error: unknown; stale?: true };

const LOADING = { status: 'loading', data: undefined, error: undefined } as const;

/**
 * Runs a query of the contract and keeps it fresh: after every command of this app the query
 * reads again (`revision`). `status` tells loading from an error such as `not_found`, so a page
 * can say «gibt es nicht mehr» instead of loading forever. `enabled: false` waits. The input
 * must be plain data. The query is named by its operation, so input and result are typed.
 */
export function useQueryResult<TOperation extends QueryOperation>(
  operation: TOperation,
  input: QueryInput<TOperation>,
  options: { enabled?: boolean } = {},
): QueryResult<OperationOutput<TOperation>> {
  const { useCases, businessId, revision, today } = useAppData();
  const enabled = options.enabled ?? true;
  const key = JSON.stringify(input);
  const [answered, setAnswered] = useState<
    { key: string; result: QueryResult<OperationOutput<TOperation>> } | undefined
  >(undefined);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let current = true;
    const run = useCases[operation.name];
    const settle = (result: QueryResult<OperationOutput<TOperation>>) => {
      if (current) {
        setAnswered({ key, result });
      }
    };
    if (run === undefined) {
      settle({
        status: 'error',
        data: undefined,
        error: new Error(`No use case for ${operation.name}`),
      });
      return;
    }
    run({ ...(JSON.parse(key) as object), businessId }).then(
      (data) => {
        settle({ status: 'ready', data: data as OperationOutput<TOperation>, error: undefined });
      },
      (error: unknown) => {
        settle({ status: 'error', data: undefined, error });
      },
    );
    return () => {
      current = false;
    };
    // `today`: a new day changes what «heute» means for a query.
  }, [useCases, businessId, operation.name, key, enabled, revision, today]);

  return useMemo(() => {
    if (!enabled || answered === undefined) {
      return LOADING;
    }
    return answered.key === key ? answered.result : { ...answered.result, stale: true };
  }, [answered, key, enabled]);
}

/** Like `useQueryResult` for pages that only need the data: undefined while loading or on error. */
export function useQuery<TOperation extends QueryOperation>(
  operation: TOperation,
  input: QueryInput<TOperation>,
  options: { enabled?: boolean } = {},
): OperationOutput<TOperation> | undefined {
  return useQueryResult(operation, input, options).data;
}

/**
 * Returns `run(operation, input)` for commands of the contract. It adds the business and a
 * fresh `commandId`, so a command that is repeated by mistake runs once; it rejects with a
 * `CommandError` (the right is missing: code `forbidden`) that `errorText` turns into a
 * sentence. After a command ran, every query reads again.
 */
export function useCommand() {
  const { useCases, businessId, ids, invalidate } = useAppData();
  return useCallback(
    async <TOperation extends CommandOperation>(
      operation: TOperation,
      input: CommandInput<TOperation>,
    ): Promise<OperationOutput<TOperation>> => {
      const run = useCases[operation.name];
      if (run === undefined) {
        throw new Error(`No use case for ${operation.name}`);
      }
      try {
        return (await run({
          ...input,
          businessId,
          commandId: ids.next(),
        })) as OperationOutput<TOperation>;
      } finally {
        // A refused or failed command may still have changed what the person may see.
        invalidate();
      }
    },
    [useCases, businessId, ids, invalidate],
  );
}

/** A sentence for a failed command, in the words of the catalogue of the edition. */
export function useErrorText(): (error: unknown) => string {
  const { catalogue } = useAppData();
  const unknown = useShellTexts().errors.unknown;
  return useCallback(
    (error) => {
      const errors = catalogue.errors;
      const table = typeof errors === 'object' ? errors : {};
      const code = error instanceof CommandError ? error.code : 'unknown';
      const text = (table as Record<string, unknown>)[code];
      return typeof text === 'string' ? text : unknown;
    },
    [catalogue, unknown],
  );
}

/** True if the error says the row is gone (deleted, or an old link). */
export function isNotFound(error: unknown): boolean {
  return error instanceof CommandError && error.code === 'not_found';
}

/** Whether a function is switched on in this business. Switched off means no way in, for anybody. */
export function useFeature(feature: string): boolean {
  return useAppData().access.features.includes(feature);
}

/** Whether the person holds a sensitive right (the owner holds every one). */
export function useRight(right: string): boolean {
  return holdsRight(useAppData().access.profile, right);
}

/** Whether the function is on and the person reaches the level in it; the same decision as an operation's. */
export function useCan(feature: string, level: AccessLevel = 'view'): boolean {
  return canUse(useAppData().access, feature, level);
}

/** The decision of `useCan` for an access that is at hand (the rows of a list, the routes). */
export function canUse(
  access: AccessContext,
  feature: string,
  level: AccessLevel = 'view',
): boolean {
  return access.features.includes(feature) && levelReaches(levelOf(access.profile, feature), level);
}

/** Whether this device shows the detailed view («Erweitert»); `useDetailedSwitch` also gives the setter. */
export function useDetailed(): boolean {
  return useDetailedSwitch(useAppData().device)[0];
}

/** Today, the Swiss calendar day of the app. */
export function useToday(): LocalDate {
  return useAppData().today;
}

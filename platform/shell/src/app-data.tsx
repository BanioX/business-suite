import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AccessContext } from '@onestrand/access';
import type { Clock, IdGenerator } from '@onestrand/contract';
import type { CurrencyCode, Id, LocalDate } from '@onestrand/core';
import type { MessageTree } from '@onestrand/i18n';
import type { FeatureRegistry } from '@onestrand/features';
import type { DeviceStore } from '@onestrand/web-data';

/**
 * What every page of the app may ask: who acts, in which business, on which day, with which
 * rights, and the use cases of the contract. Pages never touch the storage: they call the hooks
 * (`useQuery`, `useCommand`), which read this.
 */
export type RunUseCase = (input: unknown) => Promise<unknown>;

export interface AppData {
  readonly businessId: Id;
  /** The person acting on this device. */
  readonly actor: Id;
  readonly currency: CurrencyCode;
  /** The Swiss calendar day, refreshed when the app comes back to the front. */
  readonly today: LocalDate;
  readonly ids: IdGenerator;
  /** Every operation of the contract, each behind the guard of `@onestrand/access`. */
  readonly useCases: Readonly<Record<string, RunUseCase | undefined>>;
  /** The profile of the person and the functions that are on, as last read. */
  readonly access: AccessContext;
  readonly features: FeatureRegistry;
  /** The catalogue of the edition in the language of the person. */
  readonly catalogue: MessageTree;
  readonly device: DeviceStore;
  /** Counts the commands that ran; a query reads again when it changes. */
  readonly revision: number;
  /** Tell the app that data changed: queries read again and the rights are read anew. */
  readonly invalidate: () => void;
}

const AppDataContext = createContext<AppData | undefined>(undefined);

/** The data of the app; throws outside `AppDataProvider`, because a page without data is a bug. */
export function useAppData(): AppData {
  const data = useContext(AppDataContext);
  if (data === undefined) {
    throw new Error('useAppData needs an AppDataProvider above it');
  }
  return data;
}

export interface AppDataProviderProps {
  readonly businessId: Id;
  readonly actor: Id;
  readonly currency: CurrencyCode;
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly useCases: AppData['useCases'];
  readonly features: FeatureRegistry;
  readonly catalogue: MessageTree;
  readonly device: DeviceStore;
  /** Reads the profile of the person and the functions that are on; asked at the start and after every command. */
  readonly loadAccess: () => Promise<AccessContext>;
  /** Shown until the rights are read. */
  readonly fallback?: ReactNode;
  readonly children: ReactNode;
}

/**
 * Holds the data of one open business for the pages below. The rights are read once and again
 * after every command (a command may change a profile or switch a function). Today follows the
 * clock whenever the app becomes visible.
 */
export function AppDataProvider({
  businessId,
  actor,
  currency,
  clock,
  ids,
  useCases,
  features,
  catalogue,
  device,
  loadAccess,
  fallback = null,
  children,
}: AppDataProviderProps) {
  const [access, setAccess] = useState<AccessContext | undefined>(undefined);
  const [revision, setRevision] = useState(0);
  const [today, setToday] = useState<LocalDate>(() => clock.today());

  useEffect(() => {
    let current = true;
    void loadAccess().then((loaded) => {
      if (current) {
        setAccess(loaded);
      }
    });
    return () => {
      current = false;
    };
  }, [loadAccess, revision]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') {
        setToday(clock.today());
      }
    };
    document.addEventListener('visibilitychange', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [clock]);

  const invalidate = useCallback(() => {
    setRevision((count) => count + 1);
  }, []);

  const data = useMemo<AppData | undefined>(
    () =>
      access === undefined
        ? undefined
        : {
            businessId,
            actor,
            currency,
            today,
            ids,
            useCases,
            access,
            features,
            catalogue,
            device,
            revision,
            invalidate,
          },
    [
      access,
      businessId,
      actor,
      currency,
      today,
      ids,
      useCases,
      features,
      catalogue,
      device,
      revision,
      invalidate,
    ],
  );

  return data === undefined ? (
    <>{fallback}</>
  ) : (
    <AppDataContext.Provider value={data}>{children}</AppDataContext.Provider>
  );
}

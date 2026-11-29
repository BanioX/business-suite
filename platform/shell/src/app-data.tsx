import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AccessContext, RightRegistry } from '@onestrand/access';
import type { Clock, IdGenerator } from '@onestrand/contract';
import type { CurrencyCode, Id, LocalDate } from '@onestrand/core';
import type { MessageTree } from '@onestrand/i18n';
import type { FeatureRegistry } from '@onestrand/features';
import { Button } from '@onestrand/ui';
import type { DeviceStore } from '@onestrand/web-data';
import { RefreshCw } from 'lucide-react';
import { useShellTexts } from './config';
import type { DataTools } from './data-tools';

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
  /** The clock of the edition, for what is timed on the device (the wait after wrong PINs). */
  readonly clock: Clock;
  readonly ids: IdGenerator;
  /** Every operation of the contract, each behind the guard of `@onestrand/access`. */
  readonly useCases: Readonly<Record<string, RunUseCase | undefined>>;
  /** The profile of the person and the functions that are on, as last read. */
  readonly access: AccessContext;
  readonly features: FeatureRegistry;
  /** The catalogue of the edition in the language of the person. */
  readonly catalogue: MessageTree;
  readonly device: DeviceStore;
  /** The storage and the backup kit for the page «Daten»; none where the edition gives none. */
  readonly data: DataTools | undefined;
  /** The sensitive rights of the edition, for the page «Team»; none where the edition gives none. */
  readonly rights: RightRegistry | undefined;
  /** Counts the commands that ran; a query reads again when it changes. */
  readonly revision: number;
  /** Tell the app that data changed: queries read again and the rights are read anew. */
  readonly invalidate: () => void;
}

const AppDataContext = createContext<AppData | undefined>(undefined);

/** The data of the app, or nothing where there is none (the page for an error may stand outside it). */
export function useAppDataIfAny(): AppData | undefined {
  return useContext(AppDataContext);
}

/** The rights could not be read: a calm page with the way out, in the texts of the shell. */
function AccessError() {
  const t = useShellTexts().errors;
  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 pt-[calc(1.25rem+env(safe-area-inset-top))]">
      <h1 className="large-title">{t.title}</h1>
      <p role="status">{t.text}</p>
      <Button
        icon={RefreshCw}
        onClick={() => {
          window.location.reload();
        }}
      >
        {t.reload}
      </Button>
    </main>
  );
}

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
  readonly data?: DataTools | undefined;
  readonly rights?: RightRegistry | undefined;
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
  data: dataTools,
  rights,
  loadAccess,
  fallback = null,
  children,
}: AppDataProviderProps) {
  const [access, setAccess] = useState<AccessContext | undefined>(undefined);
  // Rights that cannot be read: guessing the old ones would show what the person may no longer see.
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [today, setToday] = useState<LocalDate>(() => clock.today());

  useEffect(() => {
    let current = true;
    loadAccess().then(
      (loaded) => {
        if (current) {
          setAccess(loaded);
          setFailed(false);
        }
      },
      () => {
        if (current) {
          setFailed(true);
        }
      },
    );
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
            clock,
            ids,
            useCases,
            access,
            features,
            catalogue,
            device,
            data: dataTools,
            rights,
            revision,
            invalidate,
          },
    [
      access,
      businessId,
      actor,
      currency,
      today,
      clock,
      ids,
      useCases,
      features,
      catalogue,
      device,
      dataTools,
      rights,
      revision,
      invalidate,
    ],
  );

  if (failed) {
    return <AccessError />;
  }
  return data === undefined ? (
    <>{fallback}</>
  ) : (
    <AppDataContext.Provider value={data}>{children}</AppDataContext.Provider>
  );
}

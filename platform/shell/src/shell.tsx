import { useMemo, type ComponentType, type ReactNode } from 'react';
import { Link, RouterProvider, type DataRouter } from 'react-router';
import type { AccessContext, Profile, RightRegistry } from '@onestrand/access';
import type { Clock, IdGenerator } from '@onestrand/contract';
import type { CurrencyCode, Id } from '@onestrand/core';
import type { FeatureRegistry } from '@onestrand/features';
import type { MessageTree } from '@onestrand/i18n';
import { SCHEME_ATTRIBUTE, ToastProvider, UiProvider, type KitLinkProps } from '@onestrand/ui';
import type { DeviceStore } from '@onestrand/web-data';
import type { Device } from '@onestrand/web-device';
import { DeviceProvider } from '@onestrand/web-device/web';
import type { DataTools } from './data-tools';
import { AppDataProvider, useAppData, type AppData } from './app-data';
import { ShellConfigProvider } from './config';
import type { DeviceDirectory } from './device/directory';
import { ModeGate } from './device/ModeGate';
import type { IndustryWeb } from './industry-web';
import type { ShellMessages } from './messages';
import type { PaletteSource } from './theme-source';
import type { Role } from './places';
import { createShellRouter } from './routes';

/** The link of the router, in the shape the kit asks for. */
function RouterLink({ href, className, children, ...rest }: KitLinkProps) {
  return (
    <Link to={href} className={className} {...rest}>
      {children}
    </Link>
  );
}

/** The theme choice of the person: light or dark on `<html>` (`data-scheme`), or the device's own. */
export type SchemeChoice = 'light' | 'dark' | 'device';

export interface EditionShellProps {
  readonly businessId: Id;
  readonly actor: Id;
  readonly currency: CurrencyCode;
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly useCases: AppData['useCases'];
  readonly features: FeatureRegistry;
  /** The catalogue of the edition in the language of the person (`composed.catalogues.forLanguage(…)`). */
  readonly catalogue: MessageTree;
  readonly deviceStore: DeviceStore;
  /** The device: `createBrowserDevice()` once at the start; a fake in a test. */
  readonly device: Device;
  readonly loadAccess: () => Promise<AccessContext>;
  readonly industries: readonly IndustryWeb[];
  readonly texts?: ShellMessages | undefined;
  readonly roleOf?: ((profile: Profile) => Role) | undefined;
  /** The name of the app for the title of the tab: «Heute – Name». Without it the title is the page's. */
  readonly appName?: string | undefined;
  /** The version of the edition for the page «Über». */
  readonly appVersion?: string | undefined;
  /** What the page «Daten» needs: storage, backup kit, envelope, tables. */
  readonly data?: DataTools | undefined;
  /** The sensitive rights of the edition: the page «Team» offers them to give. */
  readonly rights?: RightRegistry | undefined;
  /** The businesses and people of the device: the page «Betrieb und Person» lists them. */
  readonly directory?: DeviceDirectory | undefined;
  /** Called after the person opened another business or chose who they are; reloads the page where left out. */
  readonly onDeviceChange?: (() => void) | undefined;
  /** The theme of the edition: documents take its light colours (`useDocumentBase`). The kit's neutral one without it. */
  readonly theme?: PaletteSource | undefined;
  /** A router made by `createShellRouter`; the shell makes the browser's own when left out. */
  readonly router?: DataRouter | undefined;
  readonly fallback?: ReactNode;
}

/** Mounts the kit, the toasts and the device once, on top of the data of the open business. */
function Providers({ device, children }: { device: Device; children: ReactNode }) {
  const { today, currency } = useAppData();
  return (
    <UiProvider today={today} currency={currency} link={RouterLink as ComponentType<KitLinkProps>}>
      <ToastProvider>
        <DeviceProvider device={device}>{children}</DeviceProvider>
      </ToastProvider>
    </UiProvider>
  );
}

/**
 * The app of one open business: data, rights, kit, toasts and device mounted once, then the
 * router with the frame and the pages. The edition mounts it into the page (`react-dom` is the
 * edition's), after `EditionStart` opened the data.
 */
export function EditionShell(props: EditionShellProps) {
  const {
    industries,
    router,
    device,
    texts,
    roleOf,
    appName,
    appVersion,
    directory,
    onDeviceChange,
    theme,
  } = props;
  const made = useMemo(() => router ?? createShellRouter(industries), [router, industries]);
  return (
    <ShellConfigProvider
      config={{
        industries,
        ...(texts === undefined ? {} : { texts }),
        ...(roleOf === undefined ? {} : { roleOf }),
        ...(appName === undefined ? {} : { appName }),
        ...(appVersion === undefined ? {} : { appVersion }),
        ...(directory === undefined ? {} : { directory }),
        ...(onDeviceChange === undefined ? {} : { onDeviceChange }),
        ...(theme === undefined ? {} : { theme }),
      }}
    >
      <AppDataProvider
        businessId={props.businessId}
        actor={props.actor}
        currency={props.currency}
        clock={props.clock}
        ids={props.ids}
        useCases={props.useCases}
        features={props.features}
        catalogue={props.catalogue}
        device={props.deviceStore}
        data={props.data}
        rights={props.rights}
        loadAccess={props.loadAccess}
        fallback={props.fallback}
      >
        <Providers device={device}>
          <ModeGate>
            <RouterProvider router={made} />
          </ModeGate>
        </Providers>
      </AppDataProvider>
    </ShellConfigProvider>
  );
}

export const SCHEME_NAME = 'view.scheme';

/** Reads the choice of the person from the store of the device; anything else is «device». */
export function readScheme(store: DeviceStore): SchemeChoice {
  try {
    const value = store.get(SCHEME_NAME);
    return value === 'light' || value === 'dark' ? value : 'device';
  } catch {
    return 'device';
  }
}

/** Stores the choice on the device (never in a backup, row SE-02) and applies it. */
export function writeScheme(store: DeviceStore, scheme: SchemeChoice, root?: HTMLElement): void {
  try {
    if (scheme === 'device') {
      store.remove(SCHEME_NAME);
    } else {
      store.set(SCHEME_NAME, scheme);
    }
  } catch {
    // The device refused to store it: the choice holds until the page closes.
  }
  applyScheme(scheme, root);
}

/** Sets light or dark on `<html>` as `data-scheme`; «device» removes it so `prefers-color-scheme` decides. */
export function applyScheme(
  scheme: SchemeChoice,
  root: HTMLElement = document.documentElement,
): void {
  if (scheme === 'device') {
    root.removeAttribute(SCHEME_ATTRIBUTE);
  } else {
    root.setAttribute(SCHEME_ATTRIBUTE, scheme);
  }
}

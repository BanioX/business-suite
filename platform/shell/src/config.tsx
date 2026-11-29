import { createContext, useContext, type ReactNode } from 'react';
import type { DeviceDirectory } from './device/directory';
import type { IndustryWeb } from './industry-web';
import { shellMessages, type ShellMessages } from './messages';
import { roleOf, type Role } from './places';
import type { Profile } from '@onestrand/access';
import { neutralTheme, type PaletteSource } from './theme-source';

/** What the shell knows about the edition around it: the web halves of its industries and its words. */
export interface ShellConfig {
  readonly industries: readonly IndustryWeb[];
  readonly texts: ShellMessages;
  /** How the role of a person follows from their rights; `roleOf` unless the edition decides otherwise. */
  readonly roleOf: (profile: Profile) => Role;
  /** The name of the app in the title of the tab; empty means the title of the page alone. */
  readonly appName: string;
  /** The version of the edition, as the page «Über» shows it; empty says nothing. */
  readonly appVersion: string;
  /** The businesses and people of the device, for the page «Betrieb und Person»; none where the edition gives none. */
  readonly directory: DeviceDirectory | undefined;
  /** Called after a choice of business or person, so the app starts again with it; reloads the page where left out. */
  readonly onDeviceChange: () => void;
  /** The theme of the edition; documents on paper take its light colours (`useDocumentBase`). */
  readonly theme: PaletteSource;
}

const DEFAULT_CONFIG: ShellConfig = {
  industries: [],
  texts: shellMessages,
  roleOf,
  appName: '',
  appVersion: '',
  directory: undefined,
  onDeviceChange: () => {
    window.location.reload();
  },
  theme: neutralTheme,
};

const ConfigContext = createContext<ShellConfig>(DEFAULT_CONFIG);

export function ShellConfigProvider({
  config,
  children,
}: {
  config: Partial<ShellConfig>;
  children: ReactNode;
}) {
  return (
    <ConfigContext.Provider value={{ ...DEFAULT_CONFIG, ...config }}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useShellConfig(): ShellConfig {
  return useContext(ConfigContext);
}

/** The texts of the shell in the language of the person. */
export function useShellTexts(): ShellMessages {
  return useShellConfig().texts;
}

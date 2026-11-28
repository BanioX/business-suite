import { createContext, useContext, type ReactNode } from 'react';
import type { IndustryWeb } from './industry-web';
import { shellMessages, type ShellMessages } from './messages';
import { roleOf, type Role } from './places';
import type { Profile } from '@onestrand/access';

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
}

const DEFAULT_CONFIG: ShellConfig = {
  industries: [],
  texts: shellMessages,
  roleOf,
  appName: '',
  appVersion: '',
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

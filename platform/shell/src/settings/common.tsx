import type { ReactNode } from 'react';
import { Card, Notice, PageHeader, Section } from '@onestrand/ui';
import type { MessageTree } from '@onestrand/i18n';
import { useShellTexts } from '../config';
import { SETTINGS_PATH, type SettingsPageId } from '../pages';

/** A text of the catalogue of the edition by its path, or nothing where it has none. */
export function catalogueText(
  catalogue: MessageTree,
  ...path: readonly string[]
): string | undefined {
  let node: unknown = catalogue;
  for (const key of path) {
    if (typeof node !== 'object' || node === null) {
      return undefined;
    }
    node = (node as Record<string, unknown>)[key];
  }
  return typeof node === 'string' && node !== '' ? node : undefined;
}

/** The label of a table: its de-CH name in the catalogue of the edition (`tables.<name>`), otherwise the id (TD-160). */
export function tableLabel(catalogue: MessageTree, name: string): string {
  return catalogueText(catalogue, 'tables', name) ?? name;
}

/** A section of «Daten» that the person may not use, and the reason; no button, nothing that changes data. */
export function LockedSection({ title, text }: { title: string; text: string }) {
  return (
    <Section title={title} titleStyle="group">
      <Card>
        <Notice tone="info">{text}</Notice>
      </Card>
    </Section>
  );
}

/** The page of the settings: the title of its row and the way back to the list. */
export function SettingsFrame({ page, children }: { page: SettingsPageId; children: ReactNode }) {
  const texts = useShellTexts();
  return (
    <>
      <PageHeader
        title={texts.settings[page]}
        back={{ href: SETTINGS_PATH, label: texts.settings.title }}
      />
      <div className="space-y-6">{children}</div>
    </>
  );
}

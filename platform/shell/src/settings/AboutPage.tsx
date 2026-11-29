import { FileText } from 'lucide-react';
import { Card, GroupedList, ListRow } from '@onestrand/ui';
import { useShellConfig, useShellTexts } from '../config';
import { SETTINGS_PAGES } from '../pages';
import { SettingsFrame } from './common';

const LICENCES_PATH =
  SETTINGS_PAGES.find((page) => page.id === 'licences')?.path ?? '/einstellungen/lizenzen';

/**
 * «Über»: the name and version of the edition, who makes it, and that the data stays on the
 * device. A link to the licences inside the app; nothing here loads anything from outside and
 * nothing is measured.
 */
export function AboutPage() {
  const t = useShellTexts();
  const { appName, appVersion } = useShellConfig();
  return (
    <SettingsFrame page="about">
      <Card>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="text-muted">{t.about.edition}</dt>
          <dd className="font-medium">{appName === '' ? '–' : appName}</dd>
          <dt className="text-muted">{t.about.version}</dt>
          <dd>{appVersion === '' ? t.about.unknownVersion : appVersion}</dd>
        </dl>
        <p className="mt-4 text-muted">{t.about.by}</p>
      </Card>
      <Card>
        <p>{t.about.local}</p>
      </Card>
      <GroupedList>
        <ListRow title={t.about.licences} href={LICENCES_PATH} icon={FileText} />
      </GroupedList>
    </SettingsFrame>
  );
}

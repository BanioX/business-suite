import { Card } from '@onestrand/ui';
import { useShellTexts } from '../config';
import { SettingsFrame } from './common';
import generated from './licences.generated.json';

interface LicenceEntry {
  readonly name: string;
  readonly version: string;
  readonly licence: string;
}

/** The shipped packages with their licence, written at build from the lockfile (`tools/licences-list.mjs`). */
export const LICENCES: readonly LicenceEntry[] = generated;

/** «Lizenzen von Drittanbietern»: the list as data, nothing fetched. */
export function LicencesPage() {
  const t = useShellTexts().licences;
  return (
    <SettingsFrame page="licences">
      <p className="text-muted">{t.intro}</p>
      {LICENCES.length === 0 ? (
        <p>{t.empty}</p>
      ) : (
        <Card>
          <p className="mb-3 text-muted">{t.count(LICENCES.length)}</p>
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className="pb-2 pr-4 font-semibold">
                  {t.package}
                </th>
                <th scope="col" className="pb-2 font-semibold">
                  {t.licence}
                </th>
              </tr>
            </thead>
            <tbody>
              {LICENCES.map((entry) => (
                <tr key={`${entry.name}@${entry.version}`} className="border-t border-line">
                  <td className="py-2 pr-4 break-all">{`${entry.name} ${entry.version}`}</td>
                  <td className="py-2">{entry.licence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </SettingsFrame>
  );
}

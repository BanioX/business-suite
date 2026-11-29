import { availableSlotEntries, type SlotPage } from '@onestrand/manifest';
import { useAppData } from './app-data';
import { useShellConfig } from './config';

/**
 * The sections the industries put on a page of the platform: only those whose function is on and
 * whose level the person reaches, in the order of the editions' industries. A page of the
 * platform that takes sections puts this under its own content.
 */
export function PageSections({ page }: { page: SlotPage }) {
  const { industries } = useShellConfig();
  const { access } = useAppData();
  const entries = industries.flatMap((industry) =>
    availableSlotEntries(
      industry.sections.filter((entry) => entry.page === page),
      access,
    ),
  );
  return (
    <>
      {entries.map((entry) => (
        <entry.Section key={entry.id} />
      ))}
    </>
  );
}

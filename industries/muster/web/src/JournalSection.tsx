import { Section, ButtonLink } from '@onestrand/ui';
import { NEW_PATH } from './paths';
import { useTexts } from './texts';

/** The section of the journal on «Heute»: one sentence and the way to the form. */
export function JournalSection() {
  const t = useTexts()['muster.section'];
  return (
    <Section title={t.title} titleStyle="group" hint={t.hint}>
      <ButtonLink href={NEW_PATH} variant="secondary">
        {t.add}
      </ButtonLink>
    </Section>
  );
}

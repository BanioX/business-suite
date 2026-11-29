import { BookOpen } from 'lucide-react';
import { ENTRIES_FEATURE } from '@onestrand-industry/muster';
import { defineIndustryWeb } from '@onestrand/shell';
import { musterMessages } from '../messages';
import { EntriesPage } from './EntriesPage';
import { EntryDetailPage } from './EntryDetailPage';
import { EntryFormPage } from './EntryFormPage';
import { JournalSection } from './JournalSection';
import { LIST_PATH, NEW_PATH } from './paths';
import { TodayCard } from './TodayCard';

/**
 * The web half of `muster` (suite ADR-0004, 3): one page with a detail route that takes a
 * parameter, one entry of the navigation, one action under «＋ Erfassen», one card in «Heute»,
 * one section on «Heute» and, behind the detail page, one document. Every entry names the
 * function, so a business that switched it off has no way in.
 */
export const musterWeb = defineIndustryWeb({
  id: 'muster',
  messages: musterMessages,
  routes: [
    {
      id: 'muster.entries.list',
      feature: ENTRIES_FEATURE,
      path: 'muster/eintraege',
      Page: EntriesPage,
    },
    {
      id: 'muster.entries.new',
      feature: ENTRIES_FEATURE,
      level: 'operate',
      path: 'muster/eintraege/neu',
      Page: EntryFormPage,
    },
    {
      id: 'muster.entries.detail',
      feature: ENTRIES_FEATURE,
      path: 'muster/eintraege/:entryId',
      Page: EntryDetailPage,
    },
  ],
  navigation: [
    {
      id: 'muster.entries.nav',
      feature: ENTRIES_FEATURE,
      path: LIST_PATH,
      label: (m) => m.nav['muster.entries'],
      icon: BookOpen,
      place: 'orders',
    },
  ],
  capture: [
    {
      id: 'muster.entries.capture',
      feature: ENTRIES_FEATURE,
      level: 'operate',
      path: NEW_PATH,
      label: (m) => m.capture['muster.entry'],
    },
  ],
  today: [{ id: 'muster.entries.today', feature: ENTRIES_FEATURE, Card: TodayCard }],
  sections: [
    {
      id: 'muster.entries.section',
      feature: ENTRIES_FEATURE,
      level: 'operate',
      page: 'today',
      Section: JournalSection,
    },
  ],
});

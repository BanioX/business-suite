import {
  Building2,
  Database,
  FileText,
  Info,
  Inbox,
  Settings,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { EmptyState, GroupedList, IconButton, ListRow, PageHeader, Section } from '@onestrand/ui';
import { useAppData } from './app-data';
import { useShellTexts } from './config';
import { useNavigation } from './navigation';
import { OVERFLOW_PLACE, type PlaceId } from './places';
import type { NavigationEntry } from './industry-web';
import type { MessageTree } from '@onestrand/i18n';
import { useLocation } from 'react-router';

/** The addresses of the settings; stage 3b of W0-03 fills the pages behind them. */
export const SETTINGS_PATH = '/einstellungen';
export const SETTINGS_PAGES = [
  { id: 'business', path: `${SETTINGS_PATH}/betrieb`, icon: Building2 },
  { id: 'features', path: `${SETTINGS_PATH}/funktionen`, icon: SlidersHorizontal },
  { id: 'team', path: `${SETTINGS_PATH}/team`, icon: Users },
  { id: 'data', path: `${SETTINGS_PATH}/daten`, icon: Database },
  { id: 'about', path: `${SETTINGS_PATH}/ueber`, icon: Info },
  { id: 'licences', path: `${SETTINGS_PATH}/lizenzen`, icon: FileText },
] as const satisfies readonly { id: string; path: string; icon: LucideIcon }[];

/** The cogwheel at the top right (S-26, point 2). */
function SettingsCorner() {
  const texts = useShellTexts();
  const navigate = useNavigate();
  return (
    <IconButton
      icon={Settings}
      label={texts.settings.label}
      onClick={() => {
        void navigate(SETTINGS_PATH);
      }}
    />
  );
}

function EntryRows({ entries }: { entries: readonly NavigationEntry<MessageTree>[] }) {
  const { catalogue } = useAppData();
  return (
    <GroupedList>
      {entries.map((entry) => (
        <ListRow
          key={entry.id}
          title={entry.label(catalogue)}
          href={entry.path}
          {...(entry.icon === undefined ? {} : { icon: entry.icon })}
        />
      ))}
    </GroupedList>
  );
}

/** «Heute»: stage 3b fills it with the cards of the slots; until then an empty state with the cogwheel. */
export function TodayPage() {
  const texts = useShellTexts();
  return (
    <>
      <PageHeader title={texts.places.today} corner={<SettingsCorner />} />
      <EmptyState icon={Inbox} title={texts.places.today} text={texts.place.empty} />
    </>
  );
}

/** A place of the bar other than «Heute» and the overflow place: the entries an industry put there. */
export function PlacePage({ place }: { place: PlaceId }) {
  const texts = useShellTexts();
  const { pathname } = useLocation();
  const navigation = useNavigation(pathname);
  const entries =
    navigation.model.places.find((candidate) => candidate.id === place)?.entries ?? [];
  return (
    <>
      <PageHeader title={texts.places[place]} />
      {entries.length === 0 ? (
        <EmptyState icon={Inbox} title={texts.places[place]} text={texts.place.empty} />
      ) : (
        <EntryRows entries={entries} />
      )}
    </>
  );
}

/**
 * «Mehr» for the office and «Ich» for staff: whatever fits no place of the bar (the sixth entry
 * of an industry lands here), and the way to the settings. The cogwheel stands at the top right.
 */
export function MorePage() {
  const texts = useShellTexts();
  const { pathname } = useLocation();
  const { role, model } = useNavigation(pathname);
  const title = OVERFLOW_PLACE[role] === 'me' ? texts.more.meTitle : texts.more.title;
  return (
    <>
      <PageHeader title={title} corner={<SettingsCorner />} />
      <div className="space-y-6">
        {model.overflow.length === 0 ? null : (
          <Section title={texts.more.others} titleStyle="group">
            <EntryRows entries={model.overflow} />
          </Section>
        )}
        <Section title={texts.more.settings} titleStyle="group">
          <GroupedList>
            <ListRow title={texts.settings.title} href={SETTINGS_PATH} icon={Settings} />
          </GroupedList>
        </Section>
      </div>
    </>
  );
}

/** The settings: one row for each page of stage 3b. */
export function SettingsPage() {
  const texts = useShellTexts();
  const { pathname } = useLocation();
  const { role } = useNavigation(pathname);
  const back = OVERFLOW_PLACE[role];
  return (
    <>
      <PageHeader
        title={texts.settings.title}
        back={{ href: back === 'me' ? '/ich' : '/mehr', label: texts.places[back] }}
      />
      <GroupedList label={texts.settings.title}>
        {SETTINGS_PAGES.map((page) => (
          <ListRow
            key={page.id}
            title={texts.settings[page.id]}
            href={page.path}
            icon={page.icon}
          />
        ))}
      </GroupedList>
    </>
  );
}

/** A page of the settings that stage 3b fills: an empty state with the way back. */
export function PendingPage({ page }: { page: (typeof SETTINGS_PAGES)[number]['id'] }) {
  const texts = useShellTexts();
  return (
    <>
      <PageHeader
        title={texts.settings[page]}
        back={{ href: SETTINGS_PATH, label: texts.settings.title }}
      />
      <EmptyState icon={Inbox} title={texts.pending.title} text={texts.pending.text} />
    </>
  );
}

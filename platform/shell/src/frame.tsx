import { useState } from 'react';
import { Inbox } from 'lucide-react';
import { Outlet, useLocation } from 'react-router';
import { EmptyState, GroupedList, ListRow, Sheet } from '@onestrand/ui';
import { useAppData } from './app-data';
import { useShellTexts } from './config';
import { PlaceBar, useNavigation } from './navigation';

/**
 * The frame of the app on its devices (S-26): the page in the middle, the five places as a bar
 * at the bottom on the phone and at the side from tablet width, and the sheet «Erfassen». No
 * brand bar over the content: the title of the page leads. Safe areas of the device (notch, home
 * indicator, rounded corners) are padded everywhere.
 */
export function Frame() {
  const texts = useShellTexts();
  const { catalogue } = useAppData();
  const { pathname } = useLocation();
  const navigation = useNavigation(pathname);
  // The sheet belongs to the page it was opened on: choosing an action leaves the page and closes it.
  const [openedAt, setOpenedAt] = useState<string | undefined>(undefined);
  const captureOpen = openedAt === pathname;

  return (
    <div className="min-h-dvh bg-app text-fg md:pl-24 lg:pl-60 print:pl-0">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-3 focus:shadow-float"
      >
        {texts.skipToContent}
      </a>
      <main
        id="content"
        className="mx-auto max-w-xl px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-32 pl-[max(1rem,env(safe-area-inset-left))] md:max-w-3xl md:px-6 md:pb-16 lg:max-w-5xl lg:px-8 print:max-w-none print:p-0"
      >
        <Outlet />
      </main>
      <PlaceBar
        items={navigation.items}
        label={texts.navLabel}
        onCapture={() => {
          setOpenedAt(pathname);
        }}
      />
      <Sheet
        open={captureOpen}
        onClose={() => {
          setOpenedAt(undefined);
        }}
        title={texts.capture.title}
      >
        <p className="mb-3 text-muted">{texts.capture.summary}</p>
        {navigation.capture.length === 0 ? (
          <EmptyState
            variant="plain"
            icon={Inbox}
            title={texts.capture.title}
            text={texts.capture.empty}
          />
        ) : (
          <GroupedList label={texts.capture.title}>
            {navigation.capture.map((entry) => (
              <ListRow
                key={entry.id}
                title={entry.label(catalogue)}
                href={entry.path}
                {...(entry.icon === undefined ? {} : { icon: entry.icon })}
              />
            ))}
          </GroupedList>
        )}
      </Sheet>
    </div>
  );
}

import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router';
import { useCan } from './hooks';
import { RouteError, NotFoundPage } from './errors';
import { Frame } from './frame';
import type { IndustryWeb, RouteEntry } from './industry-web';
import { MorePage, PendingPage, PlacePage, SETTINGS_PAGES, SettingsPage, TodayPage } from './pages';
import { PLACES_OF, PLACE_PATHS, type PlaceId } from './places';
import { useAppData } from './app-data';
import { useShellConfig } from './config';

/** A page of an industry: only while its function is on and the person reaches its level. */
function Gated({ entry }: { entry: RouteEntry }) {
  const allowed = useCan(entry.feature, entry.level ?? 'view');
  return allowed ? <entry.Page /> : <NotFoundPage />;
}

/** A place of the bar exists only for the role that has it; for the other role the address is unknown. */
function PlaceRoute({ place }: { place: PlaceId }) {
  const { access } = useAppData();
  const role = useShellConfig().roleOf(access.profile);
  return PLACES_OF[role].includes(place) ? <PlacePage place={place} /> : <NotFoundPage />;
}

/** The routes of the shell: the places, the settings, the pages of the industries, and the page for what is not there. */
export function createShellRoutes(industries: readonly IndustryWeb[]): RouteObject[] {
  const place = (id: PlaceId): RouteObject => ({
    path: PLACE_PATHS[id].slice(1),
    element: <PlaceRoute place={id} />,
  });
  return [
    {
      path: '/',
      element: <Frame />,
      errorElement: <RouteError />,
      children: [
        { index: true, element: <TodayPage /> },
        place('orders'),
        place('customers'),
        place('assignments'),
        place('hours'),
        { path: 'mehr', element: <MorePage /> },
        { path: 'ich', element: <MorePage /> },
        { path: 'einstellungen', element: <SettingsPage /> },
        ...SETTINGS_PAGES.map((page) => ({
          path: page.path.slice(1),
          element: <PendingPage page={page.id} />,
        })),
        ...industries.flatMap((industry) =>
          industry.routes.map((entry) => ({ path: entry.path, element: <Gated entry={entry} /> })),
        ),
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ];
}

/** The router of the app: the address bar in the browser, an in-memory history in a test. */
export function createShellRouter(
  industries: readonly IndustryWeb[],
  options: { memory?: readonly string[] } = {},
) {
  const routes = createShellRoutes(industries);
  return options.memory === undefined
    ? createBrowserRouter(routes)
    : createMemoryRouter(routes, { initialEntries: [...options.memory] });
}

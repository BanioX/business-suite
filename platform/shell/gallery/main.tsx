import 'virtual:theme.css';
import './gallery.css';
import { createRoot } from 'react-dom/client';
import { UiProvider } from '@onestrand/ui';
import { BusinessSetup, applyScheme } from '../src';
import { makeWorld, type Who } from '../test/fake';

const params = new URLSearchParams(window.location.search);
const scheme = params.get('scheme');
if (scheme === 'dark' || scheme === 'light') {
  applyScheme(scheme);
}
const who = params.get('who');
const path = params.get('path') ?? '/';
void makeWorld().then((world) => {
  if (params.get('view') === 'setup') {
    const host = document.getElementById('root');
    if (host !== null) {
      createRoot(host).render(
        <UiProvider>
          <main className="mx-auto max-w-xl px-4 pt-6">
            <BusinessSetup
              registry={world.composed.features}
              catalogue={world.composed.catalogue}
              create={() => Promise.resolve()}
            />
          </main>
        </UiProvider>,
      );
    }
    return;
  }
  world.show(who === 'staff' || who === 'viewer' ? (who satisfies Who) : 'owner', path);
});

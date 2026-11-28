import 'virtual:theme.css';
import './gallery.css';
import { applyScheme } from '../src';
import { makeWorld, type Who } from '../test/fake';

const params = new URLSearchParams(window.location.search);
const scheme = params.get('scheme');
if (scheme === 'dark' || scheme === 'light') {
  applyScheme(scheme);
}
const who = params.get('who');
const path = params.get('path') ?? '/';
void makeWorld().then((world) => {
  world.show(who === 'staff' || who === 'viewer' ? (who satisfies Who) : 'owner', path);
});

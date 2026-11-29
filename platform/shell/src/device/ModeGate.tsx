import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { Button, Sheet } from '@onestrand/ui';
import { holdsRight } from '@onestrand/access';
import { RIGHT_SETTINGS } from '@onestrand/business';
import { useDevice } from '@onestrand/web-device/web';
import { useAppData } from '../app-data';
import { useShellConfig, useShellTexts } from '../config';
import { PasswordField } from '../settings/PasswordField';
import { NORMAL_MODE, enterMode, leaveMode, readMode, type LeaveResult } from './mode';

/** What the page of the device asks of the mode: which one it is in, which are offered, how to enter and leave. */
export interface ModeApi {
  readonly mode: string;
  /** The modes the register offers with the functions that are on, `normal` left out. */
  readonly offered: readonly string[];
  /** Refused (false) for a person without the right «Einstellungen» and while a mode is on: a PIN is never replaced without the old one. */
  enter(mode: string, pin: string): Promise<boolean>;
  leave(pin: string): Promise<LeaveResult>;
}

const ModeContext = createContext<ModeApi | undefined>(undefined);

export function useDeviceMode(): ModeApi {
  const api = useContext(ModeContext);
  if (api === undefined) {
    throw new Error('useDeviceMode needs the frame of the shell above it');
  }
  return api;
}

/** The page of the mode, alone: a memory router of its own, so links and hooks of the page work. */
function ModePage({ Page, onLeave }: { Page: ComponentType; onLeave: () => void }) {
  const texts = useShellTexts().device;
  const router = useMemo(() => createMemoryRouter([{ path: '*', element: <Page /> }]), [Page]);
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <main className="flex-1">
        <RouterProvider router={router} />
      </main>
      <div className="flex justify-end py-3">
        <Button variant="quiet" size="sm" onClick={onLeave}>
          {texts.leave}
        </Button>
      </div>
    </div>
  );
}

/**
 * The frame of a device mode (P-06/P-09). In `normal` the app is as it is. In a mode of the
 * register that an industry gave a page for, the device shows that page and nothing else of
 * the app; «Modus verlassen» asks for the PIN, and a wrong PIN changes nothing. A mode that the
 * register no longer offers (its function was switched off) or that has no page is `normal`:
 * a device is never shut out of the app by a missing page.
 */
export function ModeGate({ children }: { children: ReactNode }) {
  const { device: store, businessId, access, features, ids, clock } = useAppData();
  const { industries } = useShellConfig();
  const shellTexts = useShellTexts();
  const texts = shellTexts.device;
  const device = useDevice();
  const [stamp, setStamp] = useState(0);
  const [asking, setAsking] = useState(false);
  const [pin, setPin] = useState('');
  /** What the sheet says under the PIN: wrong, or how long to wait. */
  const [problem, setProblem] = useState<string | null>(null);

  const offered = useMemo(
    () => features.deviceModesFor(access.features).filter((id) => id !== NORMAL_MODE),
    [features, access.features],
  );
  const pages = useMemo(
    () =>
      Object.assign({}, ...industries.map((industry) => industry.deviceModes)) as Record<
        string,
        ComponentType
      >,
    [industries],
  );
  const stored = useMemo(
    () => readMode(store, businessId, offered),
    // `stamp` makes a change of the stored mode read again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, businessId, offered, stamp],
  );
  const mode = pages[stored] === undefined ? NORMAL_MODE : stored;
  const mayEnter = mode === NORMAL_MODE && holdsRight(access.profile, RIGHT_SETTINGS);

  const enter = useCallback(
    async (next: string, secret: string) => {
      if (!mayEnter) {
        return false;
      }
      const done = await enterMode(store, device, businessId, next, secret, ids.next());
      setStamp((count) => count + 1);
      return done;
    },
    [mayEnter, store, device, businessId, ids],
  );
  const leave = useCallback(
    async (secret: string) => {
      const result = await leaveMode(store, device, businessId, secret, Date.parse(clock.now()));
      setStamp((count) => count + 1);
      return result;
    },
    [store, device, businessId, clock],
  );
  const api = useMemo<ModeApi>(
    () => ({ mode, offered, enter, leave }),
    [mode, offered, enter, leave],
  );

  const Page = pages[mode];
  const close = () => {
    setAsking(false);
    setPin('');
    setProblem(null);
  };
  return (
    <ModeContext.Provider value={api}>
      {mode === NORMAL_MODE || Page === undefined ? (
        children
      ) : (
        <>
          <ModePage
            Page={Page}
            onLeave={() => {
              setAsking(true);
            }}
          />
          <Sheet
            open={asking}
            onClose={close}
            title={texts.leaveTitle}
            footer={
              <div className="flex gap-3">
                <Button variant="secondary" onClick={close}>
                  {shellTexts.setup.cancel}
                </Button>
                <Button
                  onClick={() => {
                    void leave(pin).then(({ left, waitMs }) => {
                      if (left) {
                        close();
                      } else {
                        setProblem(
                          waitMs > 0 ? texts.pinWait(Math.ceil(waitMs / 60_000)) : texts.pinWrong,
                        );
                      }
                    });
                  }}
                >
                  {texts.leaveAction}
                </Button>
              </div>
            }
          >
            <p className="mb-3 text-muted">{texts.leaveText}</p>
            <PasswordField
              label={texts.pinLabel}
              value={pin}
              onChange={(value) => {
                setPin(value);
                setProblem(null);
              }}
              error={problem}
              autoComplete="current-password"
              inputMode="numeric"
            />
          </Sheet>
        </>
      )}
    </ModeContext.Provider>
  );
}

import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouteError } from 'react-router';
import { Button, ButtonLink } from '@onestrand/ui';
import { useAppDataIfAny } from './app-data';
import { useShellTexts } from './config';
import { RELOAD_MARK, isStaleBuildError, mayReloadForUpdate, reloadForUpdate } from './new-version';

/** An address that leads nowhere, or a row that was deleted, or a page the person may not use. */
export function NotFoundPage({ text }: { text?: string }) {
  const t = useShellTexts().errors;
  return (
    <div className="space-y-3">
      <h1 className="large-title">{t.notFoundTitle}</h1>
      <p className="text-muted">{text ?? t.notFoundText}</p>
      <ButtonLink href="/" variant="secondary">
        {t.home}
      </ButtonLink>
    </div>
  );
}

/**
 * Instead of the router's «Unexpected Application Error»: after an update the app reloads itself
 * once (new version); any other error gets a calm page that says what was and what goes now.
 * The data stays on the device either way.
 */
export function RouteError() {
  const t = useShellTexts().errors;
  const error = useRouteError();
  // The mark carries the prefix of the edition, as the store of the device does.
  const mark = useAppDataIfAny()?.device.key(RELOAD_MARK) ?? RELOAD_MARK;
  const [updating] = useState(() => isStaleBuildError(error) && mayReloadForUpdate(mark));

  useEffect(() => {
    if (updating) {
      reloadForUpdate(mark);
    }
  }, [updating, mark]);

  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 pt-[calc(1.25rem+env(safe-area-inset-top))]">
      <h1 className="large-title">{updating ? t.updating : t.title}</h1>
      <p role="status">{updating ? t.updatingText : t.text}</p>
      {updating ? null : (
        <div className="flex flex-wrap gap-2">
          <Button
            icon={RefreshCw}
            onClick={() => {
              window.location.reload();
            }}
          >
            {t.reload}
          </Button>
          <ButtonLink href="/" variant="quiet">
            {t.home}
          </ButtonLink>
        </div>
      )}
    </main>
  );
}

import { localDate } from '@onestrand/core';
import { Card, PageHeader, Section, ToastProvider, UiProvider, Button } from '@onestrand/ui';
import { createBrowserDevice } from '@onestrand/web-device';
import { DeviceProvider } from '@onestrand/web-device/web';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DocumentView } from '../src/web/index';
import {
  buildFormPdf,
  buildOverviewPdf,
  buildStripsPdf,
  formSample,
  overviewSample,
  sampleLogo,
  stripsSample,
} from './samples';

/** The day the gallery counts from: fixed, so the pictures stay the same. */
const TODAY = localDate('2026-11-28');

type Kind = 'overview' | 'strips' | 'form';
const KINDS: readonly { id: Kind; label: string; fileName: string }[] = [
  { id: 'overview', label: 'Übersicht', fileName: 'wochenbericht.pdf' },
  { id: 'strips', label: 'Streifen', fileName: 'tagesblatt.pdf' },
  { id: 'form', label: 'Formular', fileName: 'offerte.pdf' },
];

export function Gallery() {
  const device = useMemo(() => createBrowserDevice(), []);
  const [logo, setLogo] = useState<Uint8Array | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState<Kind | null>(() => {
    const doc = new URLSearchParams(window.location.search).get('doc');
    return doc === 'overview' || doc === 'strips' || doc === 'form' ? doc : null;
  });
  useEffect(() => {
    void sampleLogo().then((bytes) => {
      setLogo(bytes);
      setReady(true);
    });
  }, []);
  const signed = new URLSearchParams(window.location.search).get('signed') === '1';

  const build = useCallback(
    async (kind: Kind) => {
      const built =
        kind === 'overview'
          ? buildOverviewPdf(overviewSample(logo))
          : kind === 'strips'
            ? buildStripsPdf(stripsSample(logo))
            : buildFormPdf(formSample(logo, signed));
      return Promise.resolve(built.toBlob());
    },
    [logo, signed],
  );
  const builders = useMemo(
    () => ({
      overview: () => build('overview'),
      strips: () => build('strips'),
      form: () => build('form'),
    }),
    [build],
  );

  return (
    <UiProvider today={TODAY}>
      <ToastProvider>
        <DeviceProvider device={device}>
          <main className="mx-auto max-w-xl p-4">
            <PageHeader title="PDF" />
            <Section title="Dokumente">
              <Card>
                <div className="flex flex-col gap-3">
                  {KINDS.map((kind) => (
                    <Button
                      key={kind.id}
                      variant="secondary"
                      disabled={!ready}
                      onClick={() => {
                        setOpen(kind.id);
                      }}
                    >
                      {kind.label}
                    </Button>
                  ))}
                </div>
              </Card>
            </Section>
          </main>
          {ready
            ? KINDS.map((kind) => (
                <DocumentView
                  key={kind.id}
                  open={open === kind.id}
                  onClose={() => {
                    setOpen(null);
                  }}
                  pdf={{ buildPdf: builders[kind.id], fileName: kind.fileName, title: kind.label }}
                />
              ))
            : null}
        </DeviceProvider>
      </ToastProvider>
    </UiProvider>
  );
}

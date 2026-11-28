import { localDate } from '@onestrand/core';
import { ToastProvider, UiProvider } from '@onestrand/ui';
import type { Device } from '@onestrand/web-device';
import { DeviceProvider } from '@onestrand/web-device/web';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DocumentView, viewMessages, type PageRenderer } from '../src/web/index';

/** A device with the parts printing and sharing read; the rest of the port is not touched by the view. */
function fakeDevice(options: { dialog?: boolean } = {}) {
  const print = vi.fn<() => void>();
  const share = vi.fn<(data: ShareData) => Promise<void>>(() => Promise.resolve());
  const device = {
    environment: {
      secureContext: true,
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130',
      maxTouchPoints: 0,
      standalone: undefined,
      matches: () => false,
    },
    files: { canShare: () => true, share, download: vi.fn(() => true) },
    print: options.dialog === false ? undefined : print,
  } as unknown as Device;
  return { device, print, share };
}

function wrap(device: Device, node: ReactNode) {
  return (
    <UiProvider today={localDate('2026-11-28')}>
      <ToastProvider>
        <DeviceProvider device={device}>{node}</DeviceProvider>
      </ToastProvider>
    </UiProvider>
  );
}

const blob = () => new Blob(['%PDF-1.4 test'], { type: 'application/pdf' });
const threePages: PageRenderer = () =>
  Promise.resolve([
    'data:image/png;base64,AAAA',
    'data:image/png;base64,BBBB',
    'data:image/png;base64,CCCC',
  ]);

function setup(
  overrides: {
    renderPages?: PageRenderer;
    buildPdf?: () => Promise<Blob>;
    onClose?: () => void;
    dialog?: boolean;
  } = {},
) {
  const fake = fakeDevice({ dialog: overrides.dialog ?? true });
  const onClose = overrides.onClose ?? vi.fn();
  const pdf = {
    buildPdf: overrides.buildPdf ?? (() => Promise.resolve(blob())),
    fileName: 'offerte.pdf',
    title: 'Offerte',
  };
  const view = (open: boolean) =>
    wrap(
      fake.device,
      <DocumentView
        open={open}
        onClose={onClose}
        pdf={pdf}
        renderPages={overrides.renderPages ?? threePages}
      />,
    );
  const result = render(view(true));
  return { ...fake, onClose, pdf, result, view };
}

describe('the document view', () => {
  it('shows the preparing text first and then every page with its number', async () => {
    setup();
    expect(screen.getByText(viewMessages.loading)).toBeTruthy();
    const pages = await screen.findAllByRole('img');
    expect(pages).toHaveLength(3);
    expect(pages.map((page) => page.getAttribute('alt'))).toEqual([
      'Seite 1 von 3',
      'Seite 2 von 3',
      'Seite 3 von 3',
    ]);
  });

  it('draws the pages of the PDF the caller built, at the width of the screen', async () => {
    const renderPages = vi.fn<PageRenderer>(() => Promise.resolve(['data:image/png;base64,AAAA']));
    setup({ renderPages });
    await screen.findAllByRole('img');
    const [bytes, width] = renderPages.mock.calls[0] ?? [];
    expect(Buffer.from(bytes ?? new Uint8Array()).toString('latin1')).toBe('%PDF-1.4 test');
    expect(width).toBeGreaterThanOrEqual(200);
    expect(width).toBeLessThanOrEqual(820);
  });

  it('builds nothing while it is closed', () => {
    const buildPdf = vi.fn(() => Promise.resolve(blob()));
    setup({ buildPdf }).result.rerender(
      wrap(
        fakeDevice().device,
        <DocumentView open={false} onClose={vi.fn()} pdf={{ buildPdf, fileName: 'x.pdf' }} />,
      ),
    );
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('offers print, share and close, and prints the file it showed', async () => {
    const user = userEvent.setup();
    const { print } = setup();
    await screen.findAllByRole('img');
    expect(screen.getAllByRole('button', { name: 'Schliessen' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Teilen' }).disabled).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Drucken' }));
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('prints and shares the file it showed, and builds no second one', async () => {
    const user = userEvent.setup();
    let builds = 0;
    const buildPdf = vi.fn(() => {
      builds += 1;
      return Promise.resolve(new Blob([`%PDF-1.4 build ${builds}`], { type: 'application/pdf' }));
    });
    // No print dialog on this device: printing hands the PDF over, as it does on an iPhone.
    const { share } = setup({ buildPdf, dialog: false });
    await screen.findAllByRole('img');
    await user.click(screen.getByRole('button', { name: 'Teilen' }));
    await waitFor(() => {
      expect(share).toHaveBeenCalledTimes(1);
    });
    await user.click(screen.getByRole('button', { name: 'Drucken' }));
    await waitFor(() => {
      expect(share).toHaveBeenCalledTimes(2);
    });
    const [shared, printed] = share.mock.calls.map(([data]) => data.files?.[0]);
    expect(buildPdf).toHaveBeenCalledTimes(1);
    expect(await printed?.text()).toBe('%PDF-1.4 build 1');
    expect(await printed?.text()).toBe(await shared?.text());
    expect(printed?.name).toBe(shared?.name);
  });

  it('shares the file under its name', async () => {
    const user = userEvent.setup();
    const { share } = setup();
    await screen.findAllByRole('img');
    await user.click(screen.getByRole('button', { name: 'Teilen' }));
    await waitFor(() => {
      expect(share).toHaveBeenCalledTimes(1);
    });
    const [data] = share.mock.calls[0] ?? [];
    expect(data?.files?.[0]?.name).toBe('offerte.pdf');
    expect(data?.files?.[0]?.type).toBe('application/pdf');
  });

  it('closes with the button at the foot and with the one at the top', async () => {
    const user = userEvent.setup();
    const { onClose } = setup();
    await screen.findAllByRole('img');
    for (const button of screen.getAllByRole('button', { name: 'Schliessen' })) {
      await user.click(button);
    }
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('says what is wrong and offers «Noch einmal» when the PDF cannot be made, and tries again', async () => {
    const user = userEvent.setup();
    const buildPdf = vi
      .fn<() => Promise<Blob>>()
      .mockRejectedValueOnce(new Error('no'))
      .mockResolvedValue(blob());
    setup({ buildPdf });
    expect((await screen.findByRole('alert')).textContent).toContain(viewMessages.failed);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Drucken' }).disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: viewMessages.retry }));
    expect(await screen.findAllByRole('img')).toHaveLength(3);
    expect(buildPdf).toHaveBeenCalledTimes(2);
  });

  it('keeps print and share when only the pages cannot be drawn, and says so', async () => {
    const user = userEvent.setup();
    const { share } = setup({
      renderPages: () => Promise.reject(new Error('offline')),
      dialog: false,
    });
    expect((await screen.findByRole('alert')).textContent).toContain(viewMessages.pagesUnavailable);
    expect(screen.queryByRole('img')).toBeNull();
    await waitFor(() => {
      expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Drucken' }).disabled).toBe(
        false,
      );
    });
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Teilen' }).disabled).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Teilen' }));
    await waitFor(() => {
      expect(share).toHaveBeenCalledTimes(1);
    });
    expect(share.mock.calls[0]?.[0].files?.[0]?.name).toBe('offerte.pdf');
  });
});

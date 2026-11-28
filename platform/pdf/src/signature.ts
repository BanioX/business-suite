import { PdfError } from './errors';
import { fitInBox, imageData, imageInfo } from './image';
import {
  PAGE,
  TYPE,
  lineHeight,
  mutedStyle,
  bodyStyle,
  room,
  rule,
  write,
  heading,
  paragraph,
  type Flow,
} from './kit';
import { formatSwissDateTime } from './time';

/**
 * A signature as the PDF prints it. `SignatureRecord` of `@onestrand/web-device` fits as it is
 * (a drawn one has its PNG, a typed one has none), and this package does not import the device:
 * its logic runs without a browser.
 */
export type PdfSignature =
  | {
      readonly method: 'drawn';
      readonly signer: string;
      /** ISO-UTC, as the data keeps it; the paper shows Europe/Zurich. */
      readonly signedAt: string;
      /** SHA-256 of the document that was shown to the signer. */
      readonly documentChecksum: string;
      readonly image: { readonly bytes: Uint8Array };
    }
  | {
      readonly method: 'typed';
      readonly signer: string;
      readonly signedAt: string;
      readonly documentChecksum: string;
    };

/** The box for a drawn signature, in millimetres. */
export const SIGNATURE_BOX = { width: 62, height: 24 } as const;
/** Height of the whole block, so it is kept on one page. */
const BLOCK_HEIGHT = SIGNATURE_BOX.height + 28;

/**
 * A place for a signature on the document: a drawn one (PNG, scaled into its box and never
 * stretched) or a typed one (the name, and the word «getippt»: it is not a drawing), under a
 * line with the signer, the moment in Europe/Zurich and the checksum of the document. With
 * `null` it draws the empty place, to sign on paper. The block stays on one page.
 *
 * The checksum is the one of the document **without** its signatures: a file cannot hold its own
 * checksum. Build the document, take `checksumOf` of its bytes, let the person sign, build it again
 * with the signature.
 */
export function drawSignature(
  flow: Flow,
  signature: PdfSignature | null,
  options: { lead?: string | undefined } = {},
): void {
  const { doc, colors, texts } = flow.ctx;
  const t = texts.signature;
  room(flow, BLOCK_HEIGHT + 8);
  heading(flow, t.title, BLOCK_HEIGHT);
  if (options.lead !== undefined) {
    paragraph(flow, options.lead, mutedStyle(flow.ctx), { after: 2 });
  }
  const top = flow.y;
  const x = PAGE.margin;
  const lineY = top + SIGNATURE_BOX.height;

  if (signature?.method === 'drawn') {
    const info = imageInfo(signature.image.bytes);
    if (info === null) {
      throw new PdfError('bad_image', 'The signature is not a PNG or a JPEG');
    }
    const size = fitInBox(info, SIGNATURE_BOX);
    try {
      doc.addImage(
        imageData(signature.image.bytes, info.format),
        info.format,
        x,
        lineY - size.height,
        size.width,
        size.height,
      );
    } catch {
      throw new PdfError('bad_image', 'The signature cannot be read: its data is cut or damaged');
    }
  } else if (signature?.method === 'typed') {
    write(doc, signature.signer, x + 1, lineY - 4, {
      size: 16,
      color: colors.ink,
      italic: true,
    });
  } else {
    write(doc, t.place, x, top + 4, mutedStyle(flow.ctx, { size: TYPE.footer }));
  }
  rule(doc, lineY, {
    color: colors.lineStrong,
    width: 0.3,
    from: x,
    to: x + SIGNATURE_BOX.width + 20,
  });

  let y = lineY + 2;
  const small = mutedStyle(flow.ctx);
  const step = lineHeight(small);
  if (signature === null) {
    write(doc, t.open, x, y, { ...small, baseline: 'top' });
    flow.y = y + step + 4;
    return;
  }
  const signer =
    signature.method === 'typed' ? `${signature.signer} (${t.typed})` : signature.signer;
  write(doc, `${t.signer}: ${signer}`, x, y, bodyStyle(flow.ctx, { baseline: 'top' }));
  y += lineHeight(bodyStyle(flow.ctx));
  write(doc, `${t.signedAt}: ${formatSwissDateTime(signature.signedAt)}`, x, y, {
    ...small,
    baseline: 'top',
  });
  y += step;
  write(doc, `${t.checksum}:`, x, y, { ...small, baseline: 'top' });
  y += step;
  // The checksum on two lines of 32 characters: a line no wrap has to break.
  const sum = signature.documentChecksum;
  for (const part of [sum.slice(0, 32), sum.slice(32)]) {
    write(doc, part, x, y, { ...small, size: TYPE.footer, baseline: 'top' });
    y += lineHeight({ size: TYPE.footer });
  }
  flow.y = y + 4;
}

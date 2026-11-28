import { PdfError } from './errors';

/** What a PNG or a JPEG says about itself. */
export interface ImageInfo {
  readonly format: 'PNG' | 'JPEG';
  /** Pixels. */
  readonly width: number;
  readonly height: number;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function u32(bytes: Uint8Array, at: number): number {
  return (
    (bytes[at] ?? 0) * 0x1000000 +
    (((bytes[at + 1] ?? 0) << 16) | ((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0))
  );
}

function u16(bytes: Uint8Array, at: number): number {
  return ((bytes[at] ?? 0) << 8) | (bytes[at + 1] ?? 0);
}

/** Start-of-frame markers of a JPEG: the ones that carry the size. */
const JPEG_FRAMES = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

function jpegInfo(bytes: Uint8Array): ImageInfo | null {
  let at = 2;
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) {
      return null;
    }
    const marker = bytes[at + 1] ?? 0;
    if (marker === 0xff) {
      at += 1;
    } else if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      at += 2;
    } else if (JPEG_FRAMES.has(marker)) {
      const height = u16(bytes, at + 5);
      const width = u16(bytes, at + 7);
      return width > 0 && height > 0 ? { format: 'JPEG', width, height } : null;
    } else {
      at += 2 + u16(bytes, at + 2);
    }
  }
  return null;
}

/** The format and size of a PNG or a JPEG, or null for anything else. Reads the header only. */
export function imageInfo(bytes: Uint8Array): ImageInfo | null {
  if (bytes.length > 24 && PNG_SIGNATURE.every((value, index) => bytes[index] === value)) {
    const width = u32(bytes, 16);
    const height = u32(bytes, 20);
    return width > 0 && height > 0 ? { format: 'PNG', width, height } : null;
  }
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return jpegInfo(bytes);
  }
  return null;
}

/** The most a logo may differ in its sides: beyond it the box makes it a hair that no one sees. */
export const MAX_LOGO_RATIO = 20;

/**
 * Whether an image is fit to be a logo: `'proportion'` when one side is more than 20 times the
 * other (4000 × 1 px), else `null`. The edition checks it when it stores a logo.
 */
export function logoProblem(image: Pick<ImageInfo, 'width' | 'height'>): 'proportion' | null {
  const ratio = Math.max(image.width / image.height, image.height / image.width);
  return ratio > MAX_LOGO_RATIO ? 'proportion' : null;
}

/**
 * The size an image gets in a box: as large as the box allows and never stretched, so the ratio
 * of its sides stays.
 */
export function fitInBox(
  image: Pick<ImageInfo, 'width' | 'height'>,
  box: { width: number; height: number },
): { width: number; height: number } {
  if (image.width <= 0 || image.height <= 0 || box.width <= 0 || box.height <= 0) {
    throw new PdfError('bad_image', 'An image and its box need a size above zero');
  }
  const scale = Math.min(box.width / image.width, box.height / image.height);
  return { width: image.width * scale, height: image.height * scale };
}

/**
 * The bytes of an image as a data URL, the form jsPDF reads in every runtime. Bytes from another
 * realm (a test in a DOM, a worker) are not `instanceof Uint8Array` for it, a string always is.
 */
export function imageData(bytes: Uint8Array, format: ImageInfo['format']): string {
  let binary = '';
  const step = 0x8000;
  for (let at = 0; at < bytes.length; at += step) {
    binary += String.fromCharCode(...bytes.subarray(at, at + step));
  }
  return `data:image/${format.toLowerCase()};base64,${btoa(binary)}`;
}

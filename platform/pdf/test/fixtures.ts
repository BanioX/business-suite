import { defineTheme } from '@onestrand/ui';
import { deflateSync } from 'node:zlib';

/** The example theme of S-27, as the kit's tests have it (a copy: a test may not reach into another package). */
export const theme = defineTheme({
  id: 'example',
  light: {
    ground: '#e6e9ee',
    app: '#f4f6f9',
    surface: '#ffffff',
    'surface-muted': '#eceff3',
    'calm-start': '#ffffff',
    'calm-end': '#e6e9ee',
    fg: '#10141b',
    muted: '#545c69',
    line: '#dde1e7',
    'line-strong': '#7a8291',
    accent: '#8dbdff',
    'on-accent': '#061633',
    'accent-strong': '#0a5bea',
    'accent-edge': '#0a5bea',
    'accent-soft': '#e6f0ff',
    ok: '#1d6b3f',
    'ok-soft': '#e3f4e8',
    warn: '#8a5200',
    'warn-soft': '#fcf0db',
    bad: '#b3261e',
    'bad-soft': '#fdecea',
  },
  dark: {
    ground: '#000000',
    app: '#05070b',
    surface: '#10141b',
    'surface-muted': '#1b212b',
    'calm-start': '#161b23',
    'calm-end': '#0b0f15',
    fg: '#f4f6f9',
    muted: '#9aa1ac',
    line: '#232a35',
    'line-strong': '#6b7484',
    accent: '#5aa2ff',
    'on-accent': '#061633',
    'accent-strong': '#8dbdff',
    'accent-edge': '#8dbdff',
    'accent-soft': '#0f2142',
    ok: '#6fcf97',
    'ok-soft': '#0f2a1b',
    warn: '#f2b56b',
    'warn-soft': '#2e1f0a',
    bad: '#ff8a80',
    'bad-soft': '#3a1513',
  },
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'latin1');
  Buffer.from(data).copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

/** A solid-colour RGB PNG of `width` × `height` pixels: a logo that needs no file. */
export function solidPng(
  width: number,
  height: number,
  rgb: readonly [number, number, number] = [10, 91, 234],
): Uint8Array {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const row = Buffer.alloc(1 + width * 3);
  for (let x = 0; x < width; x += 1) {
    row[1 + x * 3] = rgb[0];
    row[2 + x * 3] = rgb[1];
    row[3 + x * 3] = rgb[2];
  }
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', new Uint8Array()),
  ]);
}

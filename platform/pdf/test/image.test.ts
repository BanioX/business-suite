import { describe, expect, it } from 'vitest';
import { PdfError, fitInBox, imageInfo } from '../src/index';
import { solidPng } from './fixtures';

/** A minimal JPEG: start, the frame header of a baseline image of 120 × 40, end. Enough for its size. */
function jpegHeader(width: number, height: number): Uint8Array {
  return Uint8Array.from([
    0xff,
    0xd8,
    0xff,
    0xe0,
    0x00,
    0x10,
    0x4a,
    0x46,
    0x49,
    0x46,
    0x00,
    0x01,
    0x01,
    0x00,
    0x00,
    0x01,
    0x00,
    0x01,
    0x00,
    0x00,
    0xff,
    0xc0,
    0x00,
    0x0b,
    0x08,
    height >> 8,
    height & 255,
    width >> 8,
    width & 255,
    0x01,
    0x01,
    0x11,
    0x00,
    0xff,
    0xd9,
  ]);
}

describe('imageInfo', () => {
  it('reads the size of a PNG from its header', () => {
    expect(imageInfo(solidPng(120, 40))).toEqual({ format: 'PNG', width: 120, height: 40 });
  });

  it('reads the size of a JPEG, past the segments in front of the frame', () => {
    expect(imageInfo(jpegHeader(300, 200))).toEqual({ format: 'JPEG', width: 300, height: 200 });
  });

  it('gives null for bytes that are no image, and for a header without a size', () => {
    expect(imageInfo(new TextEncoder().encode('%PDF-1.4 not an image at all'))).toBeNull();
    expect(imageInfo(new Uint8Array())).toBeNull();
    expect(imageInfo(jpegHeader(0, 0))).toBeNull();
  });
});

describe('fitInBox', () => {
  it('keeps the ratio of a wide image and fills the width of the box', () => {
    const size = fitInBox({ width: 400, height: 100 }, { width: 44, height: 18 });
    expect(size.width).toBeCloseTo(44);
    expect(size.height).toBeCloseTo(11);
  });

  it('keeps the ratio of a tall image and fills the height of the box', () => {
    const size = fitInBox({ width: 100, height: 400 }, { width: 44, height: 18 });
    expect(size.height).toBeCloseTo(18);
    expect(size.width).toBeCloseTo(4.5);
  });

  it('refuses an image or a box without a size', () => {
    expect(() => fitInBox({ width: 0, height: 10 }, { width: 44, height: 18 })).toThrow(PdfError);
  });
});

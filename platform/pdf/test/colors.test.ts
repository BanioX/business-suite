import { describe, expect, it } from 'vitest';
import { PdfError, parseHex, pdfColorsOf } from '../src/index';
import { theme } from './fixtures';

describe('colours of the theme', () => {
  it('reads #rrggbb in either case', () => {
    expect(parseHex('#0a5bea')).toEqual([10, 91, 234]);
    expect(parseHex('#FFFFFF')).toEqual([255, 255, 255]);
  });

  it('refuses a colour that is no #rrggbb, with a code', () => {
    for (const bad of ['red', '#fff', '#12345g', 'rgb(1,2,3)', '']) {
      expect(() => parseHex(bad), bad).toThrow(PdfError);
    }
    try {
      parseHex('red');
    } catch (error) {
      expect(error).toMatchObject({ code: 'bad_color' });
    }
  });

  it('takes the light palette: print is light whatever the mode of the device', () => {
    const colors = pdfColorsOf(theme);
    expect(colors.ink).toEqual(parseHex(theme.light.fg));
    expect(colors.accentStrong).toEqual(parseHex(theme.light['accent-strong']));
    expect(colors.band).toEqual(parseHex(theme.light['surface-muted']));
    expect(colors.ink).not.toEqual(parseHex(theme.dark.fg));
    expect(Object.isFrozen(colors)).toBe(true);
  });
});

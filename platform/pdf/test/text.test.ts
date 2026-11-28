// Origin: BanioX/Randen apps/web/src/ui/pdf/kit.test.ts @ e0f0907 — adapted: the tests of pdfText only
import { describe, expect, it } from 'vitest';
import { pdfText } from '../src/index';

describe('pdfText', () => {
  it('keeps what the standard font draws: umlauts, «», dashes, ellipsis, apostrophe', () => {
    expect(pdfText('Rapport «Grossreinigung» – CHF 1’200.00 … Spätzli ß')).toBe(
      'Rapport «Grossreinigung» – CHF 1’200.00 … Spätzli ß',
    );
  });

  it('turns thin spaces into spaces and leaves out what it cannot draw', () => {
    expect(pdfText('5 °C\tkühl')).toBe('5 °C kühl');
    expect(pdfText('Farbe 🎨 und​ Pinsel')).toBe('Farbe  und Pinsel');
    expect(pdfText('Zeile\r\nzwei')).toBe('Zeile\nzwei');
  });

  it('prints a letter the font lacks as its base letter, and keeps the letters it has', () => {
    expect(pdfText('Ćevapčići')).toBe('Cevapcici');
    expect(pdfText('Đuveč mit Łosoś')).toBe('Duvec mit Losos');
    expect(pdfText('Crème brûlée')).toBe('Crème brûlée');
    // The same «ö», typed as «o» and a combining diaeresis.
    expect(pdfText('Rösti')).toBe('Rösti');
  });

  it('opens ligatures and unit signs, and leaves out a symbol without a stand-in', () => {
    expect(pdfText('Soufﬂé')).toBe('Soufflé');
    expect(pdfText('Kühlung unter 5 ℃')).toBe('Kühlung unter 5 °C');
    expect(pdfText('⅓ Liter')).toBe('1/3 Liter');
    expect(pdfText('Weiter ✓ fertig')).toBe('Weiter  fertig');
  });

  it('spells the symbols that mean something', () => {
    expect(pdfText('Wert ≥ 5')).toBe('Wert >= 5');
    expect(pdfText('Wert ≤ 5')).toBe('Wert <= 5');
    expect(pdfText('Wert ≠ 5')).toBe('Wert != 5');
    expect(pdfText('Weiter → fertig')).toBe('Weiter -> fertig');
    expect(pdfText('Zurück ← hier')).toBe('Zurück <- hier');
    expect(pdfText('5′ und 3″')).toBe('5\' und 3"');
  });

  it('prints «?» for a letter with no stand-in, so the loss is seen', () => {
    expect(pdfText('Ольга Петрова')).toBe('????? ???????');
    expect(pdfText('東京')).toBe('??');
  });
});

import { describe, it, expect } from 'vitest';
import { LOOKS, floorCurve } from '../../src/render/theme';

/** Boden-Kurve (E-053): dunkle Platten lesbar, heller Sand nicht grell, Reihenfolge der Helligkeiten bleibt */
describe('Boden-Kurve der Bildstimmung', () => {
  for (const [name, look] of Object.entries(LOOKS)) {
    const lut = floorCurve(look.floor);
    it(`${name}: steigt monoton und bleibt im Bereich`, () => {
      expect(lut.length).toBe(256);
      expect(lut[0]).toBe(0);
      for (let i = 1; i < 256; i++) expect(lut[i]).toBeGreaterThanOrEqual(lut[i - 1]);
      expect(lut[255]).toBeLessThanOrEqual(255);
    });
    it(`${name}: hebt die dunkle Stahlplatte (Helligkeit 28) auf mindestens das Doppelte`, () => {
      expect(lut[28]).toBeGreaterThanOrEqual(56);
      expect(lut[28]).toBeLessThanOrEqual(96);
    });
    it(`${name}: hebt Dunkles stärker als Helles`, () => {
      expect(lut[28] / 28).toBeGreaterThan(lut[50] / 50);
      expect(lut[50] / 50).toBeGreaterThan(lut[140] / 140);
    });
  }
});

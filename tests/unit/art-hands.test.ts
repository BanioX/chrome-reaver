/** Teil 2.2 Bild: jede Waffe in jeder Hand (gespiegelte Haltungssätze beim Backen, zwei Fernkampfwaffen, Faust) */
import { describe, expect, it } from 'vitest';
import { bakeSet, setsFor, stanceOf, type BakedSet } from '../../src/art/bake';
import { SAMPLE_LOOKS, STARTER_LOOK, weapon } from '../../src/art/looks';
import { meleeClass } from '../../src/art/look';

/** opaque mask of a frame (1 = pixel set), w x h */
function mask(s: BakedSet, name: string): { m: Uint8Array; w: number; h: number; ax: number } {
  const f = s.frames[name];
  const page = new Uint32Array(s.pixels[f.p].buffer), pw = s.pages[f.p].w;
  const m = new Uint8Array(f.w * f.h);
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) m[y * f.w + x] = page[(f.y + y) * pw + f.x + x] >>> 24 ? 1 : 0;
  return { m, w: f.w, h: f.h, ax: f.ax };
}

describe('Teil 2.2: Haltungssätze je Hand', () => {
  it('der Bau von heute bakt dieselben Sätze wie vorher (nichts Gespiegeltes)', () => {
    expect(setsFor(STARTER_LOOK)).toEqual(['lower', 'wpn:R', 'wpn:L', 'melee:1h', 'ranged:gun1h', 'melee:1h+', 'ranged:gun1h+', 'wpn:trophy', 'full']);
  });
  it('jede Hand hat ihren Satz: gespiegelt für die andere Hand, zwei Fernkampfwaffen teilen einen', () => {
    expect([0, 1].map((h) => stanceOf(SAMPLE_LOOKS.blades, h as 0 | 1))).toEqual(['melee:1h', 'melee:1h@L']);
    expect([0, 1].map((h) => stanceOf(SAMPLE_LOOKS.guns, h as 0 | 1))).toEqual(['ranged:dual', 'ranged:dual']);
    expect([0, 1].map((h) => stanceOf(SAMPLE_LOOKS.swapped, h as 0 | 1))).toEqual(['ranged:gun1h@R', 'melee:1h@L']);
    expect([0, 1].map((h) => stanceOf(SAMPLE_LOOKS.fists, h as 0 | 1))).toEqual(['melee:fist', 'melee:fist@L']);
    expect(setsFor(SAMPLE_LOOKS.guns).filter((s) => s.startsWith('ranged'))).toEqual(['ranged:dual', 'ranged:dual+']);
  });
  it('der Hammer ist einhändig: er teilt die Sätze der Klinge', () => {
    expect(meleeClass(weapon('hammer', 'ferrox'))).toBe('1h');
    expect(stanceOf({ ...SAMPLE_LOOKS.blades, handL: weapon('hammer', 'ferrox') }, 1)).toBe('melee:1h@L');
  });
});

describe('Teil 2.2: Spiegeln beim Backen', () => {
  const look = { ...SAMPLE_LOOKS.nivex, handL: SAMPLE_LOOKS.nivex.handR };
  const R = bakeSet(look, 'melee:1h'), L = bakeSet(look, 'melee:1h@L');
  const RA = bakeSet(look, 'melee:1h+'), LA = bakeSet(look, 'melee:1h@L+');
  it('der gespiegelte Satz zeigt die Form seitenverkehrt, mit Licht aus derselben Richtung (kein umgeklapptes Bild)', () => {
    // Richtung 4: die Figur schaut zur Kamera, ihre Seiten liegen links und rechts im Bild
    for (const name of ['idle/0/4', 'atk1/2/4', 'atk3/4/12']) {
      let inter = 0, uni = 0;
      const [a, b] = [mask(name.startsWith('idle') ? R : RA, name), mask(name.startsWith('idle') ? L : LA, name)];
      // compare a with the horizontal flip of b about the anchors
      const H = Math.max(a.h, b.h);
      for (let y = 0; y < H; y++) for (let x = -80; x < 80; x++) {
        const ia = a.m[y * a.w + Math.round(a.ax + x)] ?? 0, ib = b.m[y * b.w + Math.round(b.ax - x)] ?? 0;
        const va = y < a.h && a.ax + x >= 0 && a.ax + x < a.w ? ia : 0, vb = y < b.h && b.ax - x >= 0 && b.ax - x < b.w ? ib : 0;
        if (va && vb) inter++;
        if (va || vb) uni++;
      }
      expect(inter / uni).toBeGreaterThan(0.85);
    }
  });
  it('die Griffe: im gespiegelten Satz liegt die rechte Hand, wo im normalen die linke liegt', () => {
    for (const name of ['idle/0/4', 'atk1/2/4']) {
      const [r, l] = name.startsWith('idle') ? [R, L] : [RA, LA];
      const g = r.frames[name].grip!, m = l.frames[name].grip!;
      // right-hand grip of the mirrored set (mount 0) at the mirror point of the left-hand grip of the normal one
      expect(Math.abs(m[0] + g[5])).toBeLessThan(3);
      expect(Math.abs(m[1] - g[6])).toBeLessThan(3);
      expect(Math.abs(m[5] + g[0])).toBeLessThan(3);
    }
  });
  it('ist deterministisch und gleich gross wie sein Vorbild', () => {
    const again = bakeSet(look, 'melee:1h@L');
    expect(again.frames).toEqual(L.frames);
    expect(Object.keys(L.frames).length).toBe(Object.keys(R.frames).length);
    expect(L.pages.length).toBe(R.pages.length);
  });
});

import { describe, expect, it } from 'vitest';
import { bakeCast, packCast } from '../../src/art/cast';
import { STARTER_LOOK, makerLook } from '../../src/art/looks';
import { bossFigure, cyanShare, edgeContrast, edgeOf, floorTiles, meanLum, nullFigure, unitFigure, type Fig } from '../../src/art/legible';
import { ART_RES } from '../../src/art/hires';

// Lesbarkeits-Pruefung (Zielbild R8, Teil 1.3, E-073): Kontrast am Umriss jeder Figur gegen den Boden der Halle,
// Cyan nur bei Null. Grenzwert 1,75:1 (WCAG-Verhaeltnis), gegen jede Bodenart: Fassung A erreicht ihn bei 9 von 16
// Figuren nicht (dunkle Gegner mit duenner Tusche), D2 mit dicker Tusche und Kantenlicht bei allen.
const MIN_EDGE = 1.75;
const { entries, manifest: m } = bakeCast();
const packed = packCast(entries);
const floors = Object.entries(floorTiles()).map(([k, v]) => [k, meanLum(v)] as const);
/** ink band 3 image px (Null res 2: the ink; units res 1.5: ink and its soft edge), then 2 px of edge light */
const INK_W = 3, RIM_W = 2;

function figures(): [string, Fig][] {
  const out: [string, Fig][] = [];
  const cache = new Map();
  for (const d of [1, 3, 6, 11]) {
    out.push([`Null Start ${d}`, nullFigure(STARTER_LOOK, 'melee', d, cache)]);
    out.push([`Null Eisen ${d}`, nullFigure(makerLook('ferrox', 'blade', 'pulse'), 'melee', d, cache)]);
    out.push([`Null Keramik ${d}`, nullFigure(makerLook('nivex', 'blade', 'pulse'), 'ranged', d, cache)]);
  }
  for (const [kind, k] of Object.entries(m.enemies)) for (const v of k.variants) for (const d of k.dirs === 16 ? [0, 3, 6, 11] : [0, 1, 3, 6]) {
    out.push([`${kind}/${v.id} ${d}`, unitFigure(packed, m, kind, v.id, d)]);
    out.push([`${kind}/${v.id} ${d} windup`, unitFigure(packed, m, kind, v.id, d, 'windup', 1)]);
  }
  for (const d of [0, 3, 6, 11]) out.push([`Mahlwerk ${d}`, bossFigure(packed, m, d)]);
  return out;
}
const figs = figures();

describe('Lesbarkeit: Kontrast am Umriss (R8)', () => {
  it('liest den Boden der Halle dunkel, wie das Spiel ihn hebt', () => {
    for (const [, l] of floors) expect(l).toBeGreaterThan(0.02);
    for (const [, l] of floors) expect(l).toBeLessThan(0.15);
  });

  it('hebt jede Figur in jeder Richtung gegen jede Bodenart ab (Tusche oder Kantenlicht)', () => {
    expect(ART_RES.k).toBe(1);
    const bad: string[] = [];
    for (const [name, f] of figs) {
      const e = edgeOf(f.img, INK_W, RIM_W);
      expect(e.n).toBeGreaterThan(20);
      for (const [mat, l] of floors) { const c = edgeContrast(e, l); if (c < MIN_EDGE) bad.push(`${name} auf ${mat}: ${c.toFixed(2)}`); }
    }
    expect(bad).toEqual([]);
  }, 60000);
});

describe('Lesbarkeit: Cyan gehoert Null allein (E-051, E-068)', () => {
  it('kein Gegnerbild und kein Bild von Mahlwerk traegt Cyan', () => {
    const bad: string[] = [];
    for (const e of entries) if (e.name[0] === 'e' || e.name[0] === 'w' || e.name[0] === 'b') {
      const s = cyanShare(e.img);
      if (s > 0) bad.push(`${e.name}: ${(s * 100).toFixed(2)} %`);
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });

  it('Null traegt Cyan in jedem Bau, am meisten in Keramik (neben einem weissen Gegner auf einen Blick)', () => {
    for (const [name, f] of figs) if (name.startsWith('Null')) expect(cyanShare(f.img), name).toBeGreaterThan(0.005);
    const ceramic = figs.filter(([n]) => n.startsWith('Null Keramik')).map(([, f]) => cyanShare(f.img));
    expect(Math.min(...ceramic)).toBeGreaterThan(0.02);
  });
});

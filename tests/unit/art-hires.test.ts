import { afterEach, describe, expect, it } from 'vitest';
import { Vox, col } from '../../src/art/voxel';
import { ART_RES, scalePiece, setArtRes, upscaleVox } from '../../src/art/hires';
import { bakeSet } from '../../src/art/bake';
import { STARTER_LOOK } from '../../src/art/looks';

// Bildprobe (Teil 1.1): die feinere Aufloesung ist nur Option; ohne sie bleibt alles wie heute (art-raster.test.ts).
describe('Bildprobe: feinere Aufloesung als Option', () => {
  afterEach(() => setArtRes({}));

  it('ist ohne Einstellung aus', () => {
    setArtRes({});
    expect(ART_RES.k).toBe(1);
    expect(ART_RES.tag).toBe('');
  });

  it('vergroessert ohne Glaetten blockweise', () => {
    const v = new Vox(2, 2, 2).box(0, 0, 0, 1, 1, 1, col(0x808080));
    const o = upscaleVox(v, 2, 2, 2, false);
    expect([o.w, o.d, o.h]).toEqual([4, 4, 4]);
    expect(o.count()).toBe(64);
  });

  it('rundet beim Glaetten Ecken ab und behaelt das Innere', () => {
    const v = new Vox(3, 3, 3).box(0, 0, 0, 2, 2, 2, col(0x808080));
    const o = upscaleVox(v, 2, 2, 2, true);
    expect(o.count()).toBeLessThan(216);
    expect(o.count()).toBeGreaterThan(150);
    expect(o.get(3, 3, 3)).toBe(col(0x808080));
    expect(o.get(0, 0, 0)).toBe(0);
  });

  it('skaliert Drehpunkt und Andockpunkte mit', () => {
    const p = scalePiece({ vox: new Vox(4, 3, 12).box(0, 0, 0, 3, 2, 11, col(0x808080)), pivot: [2, 1.5, 12], sockets: { hand: [1.5, 1.5, 0.3] }, layer: 1 }, [3, 3, 3], true);
    expect(p.pivot).toEqual([6, 4.5, 36]);
    expect(p.sockets.hand[2]).toBeCloseTo(0.9);
  });

  it('backt bei k = 2 etwa doppelt so grosse Bilder', () => {
    // Fassung A ausdruecklich (ohne Einstellung backt Null seit Teil 1.2 in D2, src/art/nullres.ts)
    setArtRes({ tag: 'A' });
    const a = bakeSet(STARTER_LOOK, 'lower');
    setArtRes({ k: 2, smooth: true, stack: { soft: 4, ink: 3 } });
    const b = bakeSet(STARTER_LOOK, 'lower');
    const fa = a.frames['idle/0/0'], fb = b.frames['idle/0/0'];
    expect(fb.h / fa.h).toBeGreaterThan(1.6);
    expect(fb.h / fa.h).toBeLessThan(2.4);
    expect(b.frames['idle/0/0'].waist![1] / a.frames['idle/0/0'].waist![1]).toBeGreaterThan(1.6);
  });
});

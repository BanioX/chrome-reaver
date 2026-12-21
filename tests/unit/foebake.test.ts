import { describe, expect, it } from 'vitest';
import { bakeFoe, foeSetKey, fullBits, FOE_DIRS, FOE_LIVE, type FoeReq } from '../../src/art/foebake';
import { NULL_RES } from '../../src/art/nullres';
import { DIRS } from '../../src/art/bake';
import { metaOf, rowOk } from '../../src/art/persist';
import { figureScale, FIGURE_SCALE, ELITE_SCALE } from '../../src/data/figures';
import { PARTS, findEnemy } from '../../src/data/enemies';
import { HUMANOIDS } from '../../src/art/cast/enemies';

const req = (bits: number, part: FoeReq['part'] = 'live', kind = 'slasher', variant = 0): FoeReq => ({ kind, variant, bits, part });
const opaque = (s: ReturnType<typeof bakeFoe>, name: string): number => {
  const f = s.frames[name], px = s.pixels[f.p], W = s.pages[f.p].w;
  let n = 0;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (px[((f.y + y) * W + f.x + x) * 4 + 3] > 16) n++;
  return n;
};

const pixels = (s: ReturnType<typeof bakeFoe>, name: string): number[] => {
  const f = s.frames[name], px = s.pixels[f.p], W = s.pages[f.p].w, out: number[] = [f.w, f.h];
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) out.push(px[((f.y + y) * W + f.x + x) * 4 + 3], px[((f.y + y) * W + f.x + x) * 4]);
  return out;
};

describe('KILN units baked like Null (E-083)', () => {
  const intact = bakeFoe(req(0));
  const noWeapon = bakeFoe(req(1));
  const noHead = bakeFoe(req(4));

  it('uses Null\'s resolution and directions', () => {
    expect(intact.res).toBe(NULL_RES.k);
    expect(intact.dirs).toBe(FOE_DIRS);
    expect(FOE_DIRS).toBe(DIRS);
    for (const a of FOE_LIVE) expect(intact.anims[a]).toBeGreaterThan(0);
  });

  it('removes exactly the torn part: the head torn first keeps the weapon arm (the E-080 fault)', () => {
    const name = 'idle/0/4';
    // the weapon stays in hand when only the head is gone, and goes with the weapon arm
    expect(noHead.frames[name].use).toBeGreaterThan(0);
    expect(noWeapon.frames[name].use).toBe(0);
    expect(Object.keys(noHead.frames).some((n) => n.startsWith('w/'))).toBe(true);
    expect(Object.keys(noWeapon.frames).some((n) => n.startsWith('w/'))).toBe(false);
    // the torn arm takes pixels away; the torn head leaves the bare head of the frame (another image, same arm)
    expect(opaque(noWeapon, name)).toBeLessThan(opaque(intact, name));
    expect(pixels(noHead, name)).not.toEqual(pixels(intact, name));
    expect(pixels(noHead, name)).not.toEqual(pixels(noWeapon, name));
    // the tear points name the parts still worn
    expect(noHead.frames[name].pt?.tear0).toBeDefined();
    expect(noHead.frames[name].pt?.tear2).toBeUndefined();
    expect(noWeapon.frames[name].pt?.tear0).toBeUndefined();
  });

  it('draws every weapon step its frames use from its own weapon images', () => {
    for (const [n, f] of Object.entries(intact.frames)) {
      if (n.startsWith('w/') || !f.use) continue;
      const g = f.grip!;
      expect(intact.frames[`w/${g[2]}/${g[3]}`], n).toBeDefined();
    }
  });

  it('bakes death and the wreck per part mask', () => {
    const end = bakeFoe(req(2, 'end'));
    expect(end.anims.death).toBeGreaterThan(0);
    expect(end.frames['wreck/0/0']).toBeDefined();
    expect(end.frames['death/0/0'].use).toBeGreaterThan(0);
  });

  it('keys one set per kind, variant, part bits and set', () => {
    const keys = new Set([foeSetKey(req(0)), foeSetKey(req(1)), foeSetKey(req(4)), foeSetKey(req(0, 'end')), foeSetKey(req(0, 'live', 'slasher', 1))]);
    expect(keys.size).toBe(5);
    expect(foeSetKey(req(8 | 1))).toBe(foeSetKey(req(1)));
  });

  it('the part bits are the same as the game\'s (PARTS bit = 1 << index of the tear order)', () => {
    for (const k of Object.values(HUMANOIDS)) {
      const parts = findEnemy(k.id)!.parts!;
      expect(parts.length).toBe(k.tear.length);
      parts.forEach((p, i) => expect(PARTS[p].bit).toBe(1 << i));
      expect(fullBits(k.id)).toBe((1 << k.tear.length) - 1);
    }
  });
});

describe('scale of the figures (E-083)', () => {
  it('a normal unit is as tall as Null, an elite a bit taller, heavy kinds taller', () => {
    expect(figureScale('slasher', false)).toBe(1);
    expect(figureScale('gunner', false)).toBe(1);
    expect(figureScale('slasher', true)).toBeGreaterThan(1);
    expect(figureScale('slasher', true)).toBeLessThan(1.25);
    expect(FIGURE_SCALE.shield_guard).toBeGreaterThan(1);
    expect(figureScale('shield_guard', true)).toBeCloseTo(FIGURE_SCALE.shield_guard * ELITE_SCALE);
  });
});

describe('stored sets keep their resolution (E-083)', () => {
  it('a set loaded from IndexedDB is drawn at 1/res, rows without res are baked again', () => {
    const m = metaOf({ key: 'k', set: 'lower', kind: 'lower', dirs: 16, anims: {}, frames: {}, pages: [], res: 2 });
    expect(m.res).toBe(2);
    expect(rowOk(m)).toBe(true);
    expect(rowOk({ ...m, res: undefined })).toBe(false);
  });
});

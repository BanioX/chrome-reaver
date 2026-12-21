import { describe, it, expect } from 'vitest';
import { bakeSet, setsFor, setKey, DIRS, WEAPON_YAWS, type BakedSet } from '../../src/art/bake';
import { lowerKey, upperKey, fullKey, weaponKey } from '../../src/art/look';
import { SAMPLE_LOOKS, STARTER_LOOK, makerLook, part, weapon } from '../../src/art/looks';
import { PART_MODELS, BODY_MODELS, WEAPON_MODELS, piece } from '../../src/art/parts/registry';
import { MAKER_IDS } from '../../src/art/parts/style';
import { ShelfPacker, PAGE_MAX } from '../../src/art/pack';
import { composeSplit, blitFrame } from '../../src/art/compose';
import { LookAtlas } from '../../src/art/atlas';
import { fullRig } from '../../src/art/rig';
import { poseInto } from '../../src/art/figure';
import { withRes } from '../../src/art/hires';
import { NULL_RES } from '../../src/art/nullres';
import { LOWER, MELEE_SETS, expand } from '../../src/art/anims';
import { Img } from '../../src/art/voxel';
import { renderBody } from '../../src/art/bake';

const sum = (s: BakedSet): number => s.pixels.reduce((h, p) => p.reduce((a, v, i) => (a + v * ((i % 251) + 1)) % 2147483647, h), 7);

describe('art: part registry', () => {
  const need: Record<string, string[]> = { pelvis: ['waist', 'hipL', 'hipR'], torso: ['waist', 'neck', 'shoulderL', 'shoulderR', 'back'], arm: ['hand', 'elbow'], armUpper: ['hand', 'elbow'], head: ['center'], leg: [], back: [] };
  for (const maker of [...MAKER_IDS, 'frame']) for (const model of BODY_MODELS) it(`${model} / ${maker} builds with sockets`, () => {
    for (const pc of PART_MODELS[model].pieces) for (const side of ['L', 'R'] as const) {
      const p = piece(model, pc, { maker, rarity: 'legendary' }, side);
      expect(p.vox.count()).toBeGreaterThan(8);
      for (const s of need[pc]) expect(p.sockets[s], `${model}.${pc}.${s}`).toBeDefined();
      expect(p.layer).toBeGreaterThan(0);
    }
  });
  for (const model of WEAPON_MODELS) for (const maker of MAKER_IDS) it(`weapon ${model} / ${maker} has grip and tip or muzzle`, () => {
    const p = piece(model, 'weapon', { maker, rarity: 'signature' });
    expect(p.sockets.grip).toBeDefined();
    expect(p.sockets.tip ?? p.sockets.muzzle).toBeDefined();
    expect(PART_MODELS[model].weapon?.mount).toMatch(/hand|forearm/);
  });
  it('rarity changes colours only, never the shape', () => {
    const a = piece('shade_torso', 'torso', { maker: 'ferrox', rarity: 'normal' }), b = piece('shade_torso', 'torso', { maker: 'ferrox', rarity: 'ancient' });
    expect(a.vox.data.map((v) => (v ? 1 : 0))).toEqual(b.vox.data.map((v) => (v ? 1 : 0)));
    expect(a.vox.data).not.toEqual(b.vox.data);
  });
  it('makers differ by silhouette (ferrox is broader than nivex, front view)', () => {
    const area = (maker: string) => { const s = bakeSet(makerLook(maker, 'blade', 'pulse'), 'melee:1h'); const f = s.frames['idle/0/4']; let n = 0; const px = new Uint32Array(s.pixels[f.p].buffer); for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (px[(f.y + y) * s.pages[f.p].w + f.x + x] >>> 24) n++; return { n, w: f.w }; };
    const fe = area('ferrox'), ni = area('nivex');
    expect(fe.n / ni.n).toBeGreaterThan(1.25);
    expect(fe.w - ni.w).toBeGreaterThanOrEqual(3);
  });
});

describe('art: keys', () => {
  const base = SAMPLE_LOOKS.nivex;
  it('a weapon swap changes no body key', () => {
    const swapped = { ...base, melee: weapon('hammer', 'ferrox', 'legendary'), ranged: weapon('pulse', 'ferrox', 'rare') };
    expect([lowerKey(swapped), upperKey(swapped), fullKey(swapped)]).toEqual([lowerKey(base), upperKey(base), fullKey(base)]);
    expect(weaponKey(swapped.melee!)).not.toBe(weaponKey(base.melee!));
  });
  it('a head swap changes only the upper key', () => {
    const h = { ...base, parts: { ...base.parts, head: part('shade_head', 'ferrox', 'rare') } };
    expect(lowerKey(h)).toBe(lowerKey(base));
    expect(upperKey(h)).not.toBe(upperKey(base));
  });
  it('a legs swap changes only the lower key', () => {
    const l = { ...base, parts: { ...base.parts, legs: part('shade_legs', 'ferrox') } };
    expect(upperKey(l)).toBe(upperKey(base));
    expect(lowerKey(l)).not.toBe(lowerKey(base));
  });
});

describe('art: bake', () => {
  it('is deterministic (same look, same bytes, also after other bakes)', () => {
    const a = bakeSet(STARTER_LOOK, 'melee:1h');
    bakeSet(SAMPLE_LOOKS.ferrox, 'melee:2h');
    bakeSet(SAMPLE_LOOKS.ferrox, 'lower');
    const b = bakeSet(STARTER_LOOK, 'melee:1h');
    expect(sum(b)).toBe(sum(a));
    expect(b.frames).toEqual(a.frames);
  });
  const sets = setsFor(SAMPLE_LOOKS.mixed);
  const baked = sets.map((s) => bakeSet(SAMPLE_LOOKS.mixed, s));
  it('pages never exceed 1024 px and every frame lies inside its page', () => {
    for (const s of baked) {
      for (const p of s.pages) { expect(p.w).toBeLessThanOrEqual(PAGE_MAX); expect(p.h).toBeLessThanOrEqual(PAGE_MAX); }
      for (const f of Object.values(s.frames)) { expect(f.x + f.w).toBeLessThanOrEqual(s.pages[f.p].w); expect(f.y + f.h).toBeLessThanOrEqual(s.pages[f.p].h); }
    }
    expect(() => new ShelfPacker(2048, 1024)).toThrow();
  });
  it('every body frame has the waist or grip data it needs, in all 16 directions', () => {
    for (const s of baked) {
      if (s.kind === 'weapon') { expect(Object.keys(s.frames).length).toBe(WEAPON_YAWS * 7); continue; }
      const n = Object.values(s.anims).reduce((a, b) => a + b, 0) * DIRS;
      expect(Object.keys(s.frames).length).toBe(n);
      for (const f of Object.values(s.frames)) {
        if (s.kind !== 'full') expect(f.waist?.every(Number.isFinite)).toBe(true);
        if (s.kind !== 'lower') { expect(f.grip).toHaveLength(25); expect(f.grip!.every(Number.isFinite)).toBe(true); expect(f.use).toBeGreaterThan(0); }
      }
    }
  });
  it('set keys separate body and weapons', () => {
    expect(setKey(STARTER_LOOK, 'wpn:melee')).toBe(weaponKey(STARTER_LOOK.melee!));
    expect(setKey(STARTER_LOOK, 'melee:1h')).toContain(upperKey(STARTER_LOOK));
  });
  it('the seam between the halves stays small (split vs one full-body render)', () => {
    let diff = 0, opaque = 0;
    for (const lk of [SAMPLE_LOOKS.ferrox, SAMPLE_LOOKS.nivex, SAMPLE_LOOKS.mixed]) {
      const lower = bakeSet(lk, 'lower'), upper = bakeSet(lk, `melee:${lk.melee!.poseClass}` as 'melee:1h');
      // Teil 1.2: Null is baked in Fassung D2, the reference image is rendered the same way
      withRes(NULL_RES, () => {
      const rig = fullRig(lk);
      const lp = expand(LOWER.idle)[0], up = expand(MELEE_SETS[lk.melee!.poseClass as '1h'].idle)[0];
      const posed = poseInto(rig, { j: { ...lp.j, ...up.j }, lift: lp.lift, lean: lp.lean });
      for (let d = 0; d < 16; d++) {
        const a = new Img(160, 160), b = new Img(160, 160);
        composeSplit(a, 80, 128, { lower, upper }, `idle/0/${d}`, `idle/0/${d}`);
        const r = renderBody(posed.vox, (d / 16) * Math.PI * 2, posed.cols, 0.3);
        const pages = [new Uint8ClampedArray(r.img.px.buffer)];
        blitFrame(b, { key: '', set: 'full', kind: 'full', dirs: 16, anims: {}, frames: {}, pages: [{ w: r.img.w, h: r.img.h }], pixels: pages }, { p: 0, x: 0, y: 0, w: r.img.w, h: r.img.h, ax: r.ax, ay: r.ay }, 80, 128);
        for (let i = 0; i < a.px.length; i++) { if ((a.px[i] | b.px[i]) >>> 24) opaque++; if ((a.px[i] >>> 24) !== (b.px[i] >>> 24)) diff++; }
      }
      });
    }
    expect(diff / opaque).toBeLessThan(0.08);
  });
});

describe('art: look atlas (main-thread fallback in Node)', () => {
  it('bakes a look progressively, switches when ready, keeps the old look meanwhile', async () => {
    const pages: string[] = [];
    const ready: string[] = [];
    const atlas = new LookAtlas({ worker: null, budgetMs: 50, onPage: (p) => pages.push(p.setKey), onReady: (r) => ready.push(r.key) });
    atlas.request(STARTER_LOOK);
    expect(atlas.current).toBeNull();
    while (!atlas.current) await new Promise((r) => setTimeout(r, 5));
    const first = atlas.current!;
    expect(first.sets.lower && first.sets.melee && first.sets.ranged && first.sets.wMelee && first.sets.wRanged).toBeTruthy();
    atlas.request(SAMPLE_LOOKS.nivex);
    expect(atlas.current!.key).toBe(first.key);
    while (atlas.current!.key === first.key) await new Promise((r) => setTimeout(r, 5));
    expect(ready).toHaveLength(2);
    while (atlas.baking) await new Promise((r) => setTimeout(r, 5));
    // weapon-only swap of the current look: no body set is baked again
    const before = pages.length;
    const swap = { ...SAMPLE_LOOKS.nivex, melee: weapon('blade', 'ferrox', 'rare') };
    atlas.request(swap);
    while (atlas.baking) await new Promise((r) => setTimeout(r, 5));
    const newSets = pages.slice(before);
    expect(newSets.every((k) => k.startsWith('W'))).toBe(true);
    expect(atlas.frame(atlas.current!, 'lower', 'run/3/5')?.waist).toBeDefined();
  }, 20000);
});

describe('art: hangar doll', () => {
  it('renders 32 angles with weapons and caches them', async () => {
    const { dollImage, clearDoll } = await import('../../src/art/doll');
    clearDoll();
    const a = dollImage(SAMPLE_LOOKS.mixed, 3), b = dollImage(SAMPLE_LOOKS.mixed, 35);
    expect(b).toBe(a);
    const noWeapons = dollImage({ ...SAMPLE_LOOKS.mixed, melee: null, ranged: null }, 3);
    const n = (i: Img) => i.px.filter((v) => v >>> 24).length;
    expect(n(a.img)).toBeGreaterThan(n(noWeapons.img));
  });
});

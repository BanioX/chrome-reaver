import { describe, expect, it } from 'vitest';
import { bakeCast, packCast, manifestNames, groupMiB, CAST_MIB, CAST_PAGE } from '../../src/art/cast';
import { USE } from '../../src/art/anims';

const { entries, manifest } = bakeCast();
const packed = packCast(entries);

describe('cast atlas (KILN units, boss, items, props)', () => {
  it('bakes every frame the manifest lists, and nothing twice', () => {
    const names = manifestNames(manifest);
    expect(names.length).toBeGreaterThan(1000);
    const missing = names.filter((n) => !packed.frames[n]);
    expect(missing.slice(0, 5)).toEqual([]);
    expect(new Set(entries.map((e) => e.name)).size).toBe(entries.length);
  });

  it('keeps every group inside its memory budget in MiB, each group on its own pages (E-073)', () => {
    for (const g of ['enemy', 'boss', 'item', 'prop'] as const) expect(groupMiB(packed, g)).toBeLessThanOrEqual(CAST_MIB[g]);
    for (const e of entries) expect(packed.groupPages[e.group]).toContain(packed.frames[e.name].p);
    for (const pg of packed.pages) expect(pg.w).toBeLessThanOrEqual(CAST_PAGE);
  });

  it('has the six enemy kinds of the slice with both makers on the humanoids', () => {
    expect(Object.keys(manifest.enemies).sort()).toEqual(['gunner', 'kamikaze', 'ram_drone', 'repair_drone', 'shield_guard', 'slasher']);
    for (const k of Object.values(manifest.enemies)) if (k.body === 'humanoid') {
      expect(new Set(k.variants.map((v) => v.maker))).toEqual(new Set(['ferrox', 'nivex']));
      // weapon arm first in the tear order (design 2.5), at most three parts
      if (k.tear.length > 1) expect(k.tear[0].id).toBe('weapon');
      expect(k.tear.length).toBeLessThanOrEqual(3);
      expect(Object.keys(k.masks).length).toBe(k.tear.length + 1);
    }
  });

  it('draws the worn weapon from the hostile weapon images at the exported grip', () => {
    let checked = 0;
    for (const [kind, k] of Object.entries(manifest.enemies)) for (const v of k.variants) {
      if (!v.weapon) continue;
      const anims = k.masks[0];
      for (const a of Object.keys(anims)) {
        if (a === 'wreck') continue;
        const d = manifest.data[`e/${kind}/${v.id}/0/${a}/0/3`];
        expect(d?.grip?.length).toBe(25);
        const mi = d!.use! & USE.melee ? 0 : 1;
        expect(packed.frames[`w/${v.weapon}/${v.maker}/${d!.grip![mi * 5 + 2]}/${d!.grip![mi * 5 + 3]}`]).toBeDefined();
        checked++;
      }
      // the torn weapon arm takes the weapon with it
      expect(manifest.data[`e/${kind}/${v.id}/1/death/0/0`]?.use).toBe(0);
    }
    expect(checked).toBeGreaterThan(50);
  });
});

describe('boss Mahlwerk', () => {
  it('has every state with body and the three part images per direction, and marks the weak points', () => {
    const b = manifest.boss;
    for (const st of ['idle', 'move', 'sweepWindup', 'sweep', 'lob', 'suction', 'charge', 'exposed', 'staggered']) expect(b.states[st]).toBeGreaterThan(0);
    for (const [st, n] of Object.entries(b.states)) for (let f = 0; f < n; f++) for (let d = 0; d < b.dirs; d++) {
      const d0 = manifest.data[`b/mahlwerk/${st}/${f}/${d}`];
      expect(Object.keys(d0.parts!).sort()).toEqual(['claw', 'fist', 'hopper']);
      expect(d0.pt!.weak_claw && d0.pt!.weak_hopper && d0.pt!.weak_fist).toBeTruthy();
      for (const p of b.parts) expect(packed.frames[`b/mahlwerk/${p}/${st}/${f}/${d}`]).toBeDefined();
    }
  });
});

describe('item pictures', () => {
  it('has an icon and 8 ground steps per base and maker, a frame and a marker per rarity', () => {
    const it = manifest.items;
    expect(it.bases).toEqual(['blade', 'hammer', 'pulse', 'scatter', 'shredder_fist', 'core', 'head', 'torso', 'arms', 'legs', 'back']);
    for (const b of it.bases) for (const mk of it.makers) {
      const f = packed.frames[`i/${b}/${mk}`];
      expect([f.w, f.h]).toEqual([it.icon, it.icon]);
      for (let s = 0; s < it.groundSteps; s++) expect(packed.frames[`g/${b}/${mk}/${s}`]).toBeDefined();
    }
    for (const r of it.rarities) expect(packed.frames[`i/frame/${r}`] && packed.frames[`m/${r}`]).toBeTruthy();
  });
});

describe('zone props of the scrap yard hall', () => {
  it('has floors, belts with arrows, walls, presses, piles, grinder, cache, doors with an icon point and reward icons', () => {
    const p = manifest.props;
    for (const f of p.floors) for (let v = 0; v < p.floorVariants; v++) expect(packed.frames[`p/floor/${f}/${v}`].w).toBe(p.tile);
    for (const n of ['p/belt/0', 'p/arrow/on', 'p/arrow/off', 'p/press/down/0', 'p/presszone/0/0', 'p/grinder/3/0', 'p/cache/closed/0', 'p/cache/open/0', 'fx/elite_glow', 'fx/elite_ring', 'fx/weak']) expect(packed.frames[n]).toBeDefined();
    for (const st of ['closed', 'open', 'locked']) expect(manifest.data[`p/door/${st}/0`].pt!.icon).toHaveLength(2);
    for (const k of ['fight', 'elite', 'cache', 'boss']) expect(packed.frames[`r/${k}`]).toBeDefined();
  });
});

import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { dropRng, lootCtx, roomHard, rollDrop, rollItem, runStreams, sigMissKey, streamSeed } from '../../src/core/loot';
import { validateItem } from '../../src/core/items';
import { DROP, ITEM_CHANCE, THREAT_HARD } from '../../src/data/balance';
import { findBase } from '../../src/data/bases';
import type { DropSource, GearRef } from '../../src/core/types';
import { unitSeed } from '../../src/core/units';
import { UNITS, findUnit, wornUnit } from '../../src/data/units';

const ctx = lootCtx('scrapyard', 2, 1);
const valid = (seed: ReturnType<typeof rollItem>): string[] => validateItem({ ...seed, uid: 1 });

describe('loot: items', () => {
  it('every find is a fixed unit (R13): valid, exactly the values of its row, no roll of rarity, quality or properties', () => {
    const rng = new Rng(11);
    const seen = new Set<string>();
    for (let i = 0; i < 5000; i++) {
      const it = rollItem(i % 3 ? {} : { slot: (['head', 'melee', 'ranged', 'core'] as const)[i % 4] }, ctx, rng);
      expect(valid(it)).toEqual([]);
      const u = findUnit(it.unit)!;
      expect(u.drop).toBe(true);
      expect(it).toEqual(unitSeed(u));
      // the item carries nothing of the old dice (Teil 3.1b)
      expect(Object.keys(it).sort()).toEqual(Object.keys(unitSeed(u)).sort());
      for (const k of ['rarity', 'gs', 'quality', 'props', 'legend']) expect(k in it).toBe(false);
      seen.add(u.id);
    }
    // every droppable unit comes, nothing else
    expect([...seen].sort()).toEqual(UNITS.filter((u) => u.drop).map((u) => u.id).sort());
  });
  it('worn-gear rule: base and maker exactly as worn, the unit it wears (Leitsatz)', () => {
    const rng = new Rng(3);
    for (let i = 0; i < 2000; i++) {
      const g: GearRef = i % 2 ? { base: 'scatter', maker: 'nivex' } : { base: 'ferrox_arms', maker: 'ferrox' };
      const r = rollDrop({ kind: 'tear', enemy: 'gunner', elite: false, gear: g }, ctx, {}, rng);
      expect(r.items.length).toBe(1);
      expect(r.items[0].base).toBe(g.base);
      expect(r.items[0].maker).toBe(g.maker);
      expect(r.items[0].unit).toBe(wornUnit(g.base, g.maker)!.id);
    }
  });
  it('a worn part is always the same unit, whatever the rng and whether an elite wore it', () => {
    const g: GearRef = { base: 'ferrox_torso', maker: 'ferrox' };
    const a = rollDrop({ kind: 'tear', enemy: 'slasher', elite: false, gear: g }, ctx, {}, new Rng(1));
    const b = rollDrop({ kind: 'tear', enemy: 'slasher', elite: true, gear: g }, ctx, {}, new Rng(99));
    expect(a.items[0]).toEqual(b.items[0]);
    expect(a.items[0].unit).toBe('boiler_chest');
  });
  it('hardness from zone, depth and threat (Teil 3.1b: not an item level any more)', () => {
    expect(roomHard('scrapyard', 0, 1)).toBe(1);
    expect(roomHard('scrapyard', 3, 2)).toBe(1 + 3 + THREAT_HARD);
    expect(lootCtx('scrapyard', 4, 1).hard).toBe(5);
  });
});

describe('loot: sources', () => {
  const gear: GearRef[] = [{ base: 'pulse', maker: 'ferrox' }];
  it('elite: tears and deaths give the worn unit', () => {
    const rng = new Rng(5);
    for (let i = 0; i < 300; i++) {
      const a = rollDrop({ kind: 'tear', enemy: 'gunner', elite: true, gear: gear[0] }, ctx, {}, rng);
      const b = rollDrop({ kind: 'eliteDeath', enemy: 'gunner', gear }, ctx, {}, rng);
      for (const it of [...a.items, ...b.items]) expect(it.unit).toBe('rivet_pulse');
    }
  });
  it('normal kills: currencies and a few items, mostly worn', () => {
    const rng = new Rng(9);
    let items = 0; let worn = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) {
      const r = rollDrop({ kind: 'enemy', enemy: 'gunner', ttk: 'normal', gear }, ctx, {}, rng);
      expect(r.credits).toBeGreaterThan(0);
      items += r.items.length;
      if (r.items[0]?.base === 'pulse' && r.items[0].maker === 'ferrox') worn++;
    }
    expect(Math.abs(items / n - DROP.normalItemChance)).toBeLessThan(0.01);
    expect(worn / items).toBeGreaterThan(DROP.preferWorn - 0.05);
  });
  it('cache: 3 droppable units', () => {
    const r = rollDrop({ kind: 'cache' }, ctx, {}, new Rng(1));
    expect(r.items.length).toBe(DROP.cacheItems);
    for (const it of r.items) expect(findUnit(it.unit)?.drop).toBe(true);
  });
  it('boss kill: DROP.bossItems units (E-038: the signature and the torn parts come from the tears)', () => {
    const r = rollDrop({ kind: 'boss', boss: 'mahlwerk' }, ctx, {}, new Rng(1));
    expect(r.items.length).toBe(DROP.bossItems);
    expect(r.items[0].unit).toBeTruthy();
  });
  it('plain kill of a normal enemy (D1): credits and scrap always, an item only rarely', () => {
    const g = [{ base: 'blade', maker: 'ferrox' }];
    let items = 0, cur = 0;
    const rng = new Rng(7);
    for (let i = 0; i < 4000; i++) {
      const r = rollDrop({ kind: 'enemy', enemy: 'slasher', ttk: 'normal', gear: g } as DropSource, ctx, {}, rng);
      items += r.items.length;
      if (r.credits > 0 || r.scrap > 0) cur++;
    }
    expect(cur).toBe(4000);
    expect(ITEM_CHANCE.normal).toBeLessThanOrEqual(0.03);
    expect(items / 4000).toBeGreaterThan(ITEM_CHANCE.normal * 0.6);
    expect(items / 4000).toBeLessThan(ITEM_CHANCE.normal * 1.5);
  });
  it('tear (D1): the torn part always drops, also from a normal enemy', () => {
    const rng = new Rng(3);
    for (let i = 0; i < 50; i++) {
      const r = rollDrop({ kind: 'tear', enemy: 'slasher', elite: false, gear: { base: 'blade', maker: 'ferrox' } } as DropSource, ctx, {}, rng);
      expect(r.items.length).toBe(1);
      expect(r.items[0].base).toBe('blade');
    }
  });
  it('signature: first kill guaranteed, then guaranteed again after exactly 4 misses (a miss gives scrap)', () => {
    const src: DropSource = { kind: 'bossTear', boss: 'mahlwerk', part: 'shredder_fist', gear: null, sig: true };
    const key = sigMissKey('mahlwerk');
    const first = rollDrop(src, ctx, {}, new Rng(1));
    expect(first.items[0].base).toBe('shredder_fist');
    expect(first.items[0].unit).toBe('shredder_fist');
    expect(first.items[0].abilities).toEqual(findBase('shredder_fist')!.sig!.abilities);
    expect(first.sigMiss[key]).toBe(0);
    for (let s = 1; s < 400; s++) {
      const r = rollDrop(src, ctx, { [key]: DROP.sigPity }, new Rng(s));
      expect(r.items.length).toBe(1);
    }
    let missSeen = false;
    for (let s = 1; s < 400; s++) {
      const r = rollDrop(src, ctx, { [key]: DROP.sigPity - 1 }, new Rng(s));
      if (!r.items.length) { missSeen = true; expect(r.sigMiss[key]).toBe(DROP.sigPity); expect(r.scrap).toBeGreaterThan(0); }
    }
    expect(missSeen).toBe(true);
    let hits = 0;
    for (let s = 1; s < 4001; s++) if (rollDrop(src, ctx, { [key]: 0 }, new Rng(s)).items.length) hits++;
    expect(Math.abs(hits / 4000 - DROP.sigChance)).toBeLessThan(0.03);
  });
  it('the miss record stays untouched', () => {
    const miss = { 'sig:mahlwerk': 3 };
    rollDrop({ kind: 'bossTear', boss: 'mahlwerk', part: 'fist', gear: null, sig: true }, ctx, miss, new Rng(4));
    expect(miss).toEqual({ 'sig:mahlwerk': 3 });
  });
});

describe('loot: determinism', () => {
  it('same room seed and counter give the same finds', () => {
    const src: DropSource = { kind: 'cache' };
    const a = rollDrop(src, ctx, {}, dropRng(1234, 3, 2));
    const b = rollDrop(src, ctx, {}, dropRng(1234, 3, 2));
    const c = rollDrop(src, ctx, {}, dropRng(1234, 3, 3));
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });
  it('streams are independent: loot use does not shift the mission stream', () => {
    const s1 = runStreams(99); const s2 = runStreams(99);
    for (let i = 0; i < 50; i++) rollItem({}, ctx, s1.loot);
    expect(s1.mission.next()).toBe(s2.mission.next());
    expect(streamSeed(99, 'world')).not.toBe(streamSeed(99, 'mission'));
  });
});

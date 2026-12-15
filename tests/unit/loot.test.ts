import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { dropRng, lootCtx, lootGs, rollDrop, rollItem, rollRarity, runStreams, sigPityKey, streamSeed } from '../../src/core/loot';
import { rarityRank, validateItem } from '../../src/core/items';
import { DROP, ITEM_CHANCE, LEGEND_PITY, PROP_COUNT, RARITY_WEIGHTS, THREAT_GS } from '../../src/data/balance';
import { findBase } from '../../src/data/bases';
import type { DropSource, GearRef, Rarity } from '../../src/core/types';

const ctx = lootCtx('scrapyard', 2, 1);
const valid = (seed: ReturnType<typeof rollItem>): string[] => validateItem({ ...seed, uid: 1 });

describe('loot: items', () => {
  it('rarity distribution follows the weights (100 000 rolls)', () => {
    const rng = new Rng(7);
    const w = RARITY_WEIGHTS.enemy;
    const n = 100000;
    const count: Partial<Record<Rarity, number>> = {};
    for (let i = 0; i < n; i++) { const r = rollRarity(w, 'normal', rng); count[r] = (count[r] ?? 0) + 1; }
    const sum = Object.values(w).reduce((a, b) => a + (b ?? 0), 0);
    for (const [r, v] of Object.entries(w)) expect(Math.abs((count[r as Rarity] ?? 0) / n - v / sum)).toBeLessThan(0.006);
  });
  it('items are valid, with property counts, abilities without duplicates, legends', () => {
    const rng = new Rng(11);
    const rars: Rarity[] = ['normal', 'reinforced', 'rare', 'legendary'];
    let legends = 0; let perfect = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) {
      const it = rollItem({ rarity: rars[i % 4] }, ctx, rng);
      expect(valid(it)).toEqual([]);
      expect(it.props.length).toBe(PROP_COUNT[it.rarity]);
      expect(new Set(it.props.map((p) => p.id)).size).toBe(it.props.length);
      if (it.abilities) { expect(it.abilities.length).toBe(2); expect(it.abilities[0]).not.toBe(it.abilities[1]); }
      if (it.rarity === 'legendary') { expect(it.legend).toBeTruthy(); legends++; expect(it.legend!.tier).toBeGreaterThanOrEqual(1); expect(it.legend!.tier).toBeLessThanOrEqual(5); }
      if (it.quality === 100) perfect++;
      expect(it.gs).toBe(ctx.gs);
    }
    expect(legends).toBe(n / 4);
    expect(perfect / n).toBeLessThan(0.01);
  });
  it('worn-gear rule: base and maker exactly as worn', () => {
    const rng = new Rng(3);
    for (let i = 0; i < 2000; i++) {
      const g: GearRef = i % 2 ? { base: 'scatter', maker: 'nivex', rarity: 'normal' } : { base: 'ferrox_arms', maker: 'ferrox', rarity: 'reinforced' };
      const r = rollDrop({ kind: 'tear', enemy: 'gunner', elite: false, gear: g }, ctx, {}, rng);
      expect(r.items.length).toBe(1);
      expect(r.items[0].base).toBe(g.base);
      expect(r.items[0].maker).toBe(g.maker);
      expect(rarityRank(r.items[0].rarity)).toBeGreaterThanOrEqual(rarityRank(g.rarity));
    }
  });
  it('no legendary without a legend: worn torso and back tears stay rare and keep the legend pity', () => {
    const rng = new Rng(9);
    let pity: Record<string, number> = { legendRare: LEGEND_PITY - 1 };
    for (let i = 0; i < 3000; i++) {
      const g: GearRef = { base: i % 2 ? 'ferrox_torso' : 'ferrox_back', maker: 'ferrox', rarity: i % 3 ? 'rare' : 'legendary' };
      const r = rollDrop({ kind: 'tear', enemy: 'gunner', elite: true, gear: g }, ctx, pity, rng);
      for (const it of r.items) {
        if (it.rarity === 'legendary' || it.rarity === 'ancient') expect(it.legend, it.base).toBeDefined();
      }
      expect(r.pity.legendRare).toBe(LEGEND_PITY - 1);
      pity = r.pity;
    }
    // an explicit legendary spec on such a base falls back to rare
    expect(rollItem({ base: 'ferrox_torso', rarity: 'legendary' }, ctx, rng).rarity).toBe('rare');
  });
  it('gs from zone, depth and threat', () => {
    expect(lootGs('scrapyard', 0, 1)).toBe(1);
    expect(lootGs('scrapyard', 3, 2)).toBe(1 + 3 + THREAT_GS);
  });
});

describe('loot: sources', () => {
  const gear: GearRef[] = [{ base: 'pulse', maker: 'ferrox', rarity: 'normal' }];
  it('elite: tears and deaths at least rare', () => {
    const rng = new Rng(5);
    for (let i = 0; i < 3000; i++) {
      const a = rollDrop({ kind: 'tear', enemy: 'gunner', elite: true, gear: gear[0] }, ctx, {}, rng);
      const b = rollDrop({ kind: 'eliteDeath', enemy: 'gunner', gear }, ctx, {}, rng);
      for (const it of [...a.items, ...b.items]) expect(rarityRank(it.rarity)).toBeGreaterThanOrEqual(rarityRank('rare'));
      expect(b.items[0].base).toBe('pulse');
    }
  });
  it('normal kills: currencies and about 12 % items, mostly worn', () => {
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
  it('cache: 3 items, legend flag gives a legendary', () => {
    const r = rollDrop({ kind: 'cache', legend: true }, ctx, {}, new Rng(1));
    expect(r.items.length).toBe(DROP.cacheItems);
    expect(r.items[0].rarity).toBe('legendary');
    expect(r.items[0].legend).toBeTruthy();
  });
  it('boss kill: 1 legendary (E-038: no extra rares, the signature and the torn parts come from the tears)', () => {
    const r = rollDrop({ kind: 'boss', boss: 'mahlwerk' }, ctx, {}, new Rng(1));
    expect(DROP.bossRare).toBe(0);
    expect(r.items.map((i) => i.rarity).sort()).toEqual(['legendary']);
  });
  it('plain kill of a normal enemy (D1): credits and scrap always, an item only rarely, mostly what it wore', () => {
    const gear = [{ base: 'blade', maker: 'ferrox', rarity: 'normal' as const }];
    let items = 0, cur = 0;
    const rng = new Rng(7);
    for (let i = 0; i < 4000; i++) {
      const r = rollDrop({ kind: 'enemy', enemy: 'slasher', ttk: 'normal', gear } as DropSource, ctx, {}, rng);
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
      const r = rollDrop({ kind: 'tear', enemy: 'slasher', elite: false, gear: { base: 'blade', maker: 'ferrox', rarity: 'normal' } } as DropSource, ctx, {}, rng);
      expect(r.items.length).toBe(1);
      expect(r.items[0].base).toBe('blade');
    }
  });
  it('signature: first kill guaranteed, then pity after exactly 4 misses', () => {
    const src: DropSource = { kind: 'bossTear', boss: 'mahlwerk', part: 'shredder_fist', gear: null, sig: true };
    const key = sigPityKey('mahlwerk');
    const first = rollDrop(src, ctx, {}, new Rng(1));
    expect(first.items[0].base).toBe('shredder_fist');
    expect(first.items[0].rarity).toBe('signature');
    expect(first.items[0].abilities).toEqual(findBase('shredder_fist')!.sig!.abilities);
    expect(first.pity[key]).toBe(0);
    // 4 misses in a row: the next one is guaranteed
    for (let s = 1; s < 400; s++) {
      const r = rollDrop(src, ctx, { [key]: DROP.sigPity }, new Rng(s));
      expect(r.items.length).toBe(1);
    }
    let missSeen = false;
    for (let s = 1; s < 400; s++) {
      const r = rollDrop(src, ctx, { [key]: DROP.sigPity - 1 }, new Rng(s));
      if (!r.items.length) { missSeen = true; expect(r.pity[key]).toBe(DROP.sigPity); expect(r.shards).toBeGreaterThan(0); }
    }
    expect(missSeen).toBe(true);
    // chance near 25 %
    let hits = 0;
    for (let s = 1; s < 4001; s++) if (rollDrop(src, ctx, { [key]: 0 }, new Rng(s)).items.length) hits++;
    expect(Math.abs(hits / 4000 - DROP.sigChance)).toBeLessThan(0.03);
  });
  it('legend pity: a legendary after LEGEND_PITY rare drops without one', () => {
    const r = rollDrop({ kind: 'eliteDeath', enemy: 'x', gear: [] }, ctx, { legendRare: LEGEND_PITY - 1 }, new Rng(2));
    expect(r.items[0].rarity).toBe('legendary');
    expect(r.pity.legendRare).toBe(0);
  });
  it('pity input stays untouched', () => {
    const pity = { legendRare: 3 };
    rollDrop({ kind: 'cache', legend: false }, ctx, pity, new Rng(4));
    expect(pity).toEqual({ legendRare: 3 });
  });
});

describe('loot: determinism', () => {
  it('same room seed and counter give the same finds', () => {
    const src: DropSource = { kind: 'cache', legend: false };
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

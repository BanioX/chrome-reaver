import { describe, it, expect } from 'vitest';
import type { Item, Rarity } from '../../src/core/types';
import { RARITIES } from '../../src/core/types';
import { effectiveLegend, itemAbilities, itemStats, itemTags, propCount, propValue, validateItem } from '../../src/core/items';
import { findProp } from '../../src/data/props';
import { power, qualityMul, POWER_GROWTH } from '../../src/data/balance';
import { WEAPON_STATS, PART_STATS } from '../../src/data/balance';

let uid = 1;
export function mk(base: string, slot: Item['slot'], o: Partial<Item> = {}): Item {
  return { uid: uid++, base, slot, maker: 'ferrox', rarity: 'normal', gs: 1, quality: 50, props: [], ...o };
}

describe('items', () => {
  it('power(gs) grows by 1.06 per level', () => {
    expect(POWER_GROWTH).toBeCloseTo(1.06);
    expect(power(1)).toBe(1);
    expect(power(11) / power(10)).toBeCloseTo(1.06);
  });

  it('base stats scale with gs only where STAT_DEFS says so', () => {
    const a = itemStats(mk('hammer', 'melee', { gs: 1 }));
    const b = itemStats(mk('hammer', 'melee', { gs: 11 }));
    expect(a.structure).toBeCloseTo(WEAPON_STATS.hammer.structure);
    expect(b.structure! / a.structure!).toBeCloseTo(power(11));
    // postureDmg does not scale
    expect(b.postureDmg).toBeCloseTo(a.postureDmg!);
  });

  it('quality scales base stats but never properties; rolls scale properties but never base stats', () => {
    const p = [{ id: 'p_structure', roll: 0.5 }];
    const lo = mk('ferrox_torso', 'torso', { quality: 0, props: p, rarity: 'normal' });
    const hi = mk('ferrox_torso', 'torso', { quality: 100, props: p, rarity: 'normal' });
    const prop = propValue(findProp('p_structure')!, 0.5, 1);
    expect(itemStats(lo).structure! - prop).toBeCloseTo(PART_STATS.ferrox.torso.structure * qualityMul(0));
    expect(itemStats(hi).structure! - prop).toBeCloseTo(PART_STATS.ferrox.torso.structure * qualityMul(100));
    const r0 = itemStats(mk('ferrox_torso', 'torso', { props: [{ id: 'p_structure', roll: 0 }] }));
    const r1 = itemStats(mk('ferrox_torso', 'torso', { props: [{ id: 'p_structure', roll: 1 }] }));
    const range = findProp('p_structure')!.range;
    expect(r1.structure! - r0.structure!).toBeCloseTo(range[1] - range[0]);
    expect(r0.armor).toBeCloseTo(r1.armor!);
  });

  it('rarity property counts follow the brief', () => {
    const want: Record<Rarity, number> = { normal: 1, reinforced: 2, rare: 3, legendary: 3, signature: 2, set: 3, ancient: 4 };
    for (const r of RARITIES) expect(propCount(r)).toBe(want[r]);
    const tooMany = mk('blade', 'melee', { props: [{ id: 'p_melee_dmg', roll: 0.1 }, { id: 'p_crit_dmg', roll: 0.1 }] });
    expect(validateItem(tooMany).join()).toMatch(/too many props/);
  });

  it('validation catches unknown ids and wrong slots', () => {
    expect(validateItem(mk('blade', 'melee', { abilities: ['whirl_cut', 'storm_thrust'] }))).toEqual([]);
    expect(validateItem(mk('nope', 'melee'))[0]).toMatch(/unknown base/);
    expect(validateItem(mk('blade', 'ranged')).join()).toMatch(/slot/);
    expect(validateItem(mk('blade', 'melee', { maker: 'acme' })).join()).toMatch(/maker/);
    expect(validateItem(mk('blade', 'melee', { abilities: ['quake'] })).join()).toMatch(/not in pool/);
    expect(validateItem(mk('blade', 'melee', { props: [{ id: 'p_speed', roll: 0.5 }] })).join()).toMatch(/not allowed/);
    expect(validateItem(mk('blade', 'melee', { legend: { id: 'beam_ender', tier: 3 } })).join()).toMatch(/legend on rarity/);
    expect(validateItem(mk('blade', 'melee', { rarity: 'legendary', legend: { id: 'dash_mine', tier: 3 } })).join()).toMatch(/belongs to legs/);
    expect(validateItem(mk('nivex_legs', 'legs', { maker: 'ferrox' })).join()).toMatch(/part maker/);
  });

  it('signature abilities are fixed; tags are the union of abilities and legend', () => {
    const sig = mk('shredder_fist', 'melee', { rarity: 'signature', abilities: ['quake'] });
    expect(itemAbilities(sig)).toEqual(['maelstrom', 'scrap_shot']);
    expect(itemTags(sig).sort()).toEqual(['area', 'projectile', 'whirl']);
    const leg = mk('pulse', 'ranged', { rarity: 'legendary', abilities: ['burst_volley'], legend: { id: 'whirl_vortex', tier: 1 } });
    expect(itemTags(leg).sort()).toEqual(['area', 'projectile', 'whirl']);
  });

  it('effective legend = imprint ?? legend (imprint only in its own slot)', () => {
    const it = mk('blade', 'melee', { rarity: 'legendary', legend: { id: 'beam_ender', tier: 2 } });
    expect(effectiveLegend(it)!.def.id).toBe('beam_ender');
    expect(effectiveLegend({ ...it, imprint: { id: 'beam_ender', tier: 5 } })!.tier).toBe(5);
    expect(effectiveLegend({ ...it, imprint: { id: 'dash_mine', tier: 5 } })!.def.id).toBe('beam_ender');
  });
});

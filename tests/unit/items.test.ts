import { describe, it, expect } from 'vitest';
import type { Item } from '../../src/core/types';
import { itemAbilities, itemFactor, itemStats, itemTags, unitFx, validateItem } from '../../src/core/items';
import { unitItem } from '../../src/core/units';
import { UNITS, UNIT_FX, findUnitFx } from '../../src/data/units';
import { UNIT_POWER, WEAPON_STATS, PART_STATS } from '../../src/data/balance';
import { findMod } from '../../src/data/modlist';
import { describeModStrict } from '../../src/core/mods';

let uid = 1;
/** An item of a fixed unit (Teil 3.1b: an item is a unit id plus copies of base, slot and maker) */
export function mk(unit: string, o: Partial<Item> = {}): Item {
  return { ...unitItem(unit), uid: uid++, ...o };
}

describe('items (fixed units, Teil 3.1b)', () => {
  it('the unit power scales the weapon hit and only the base stats STAT_DEFS lets grow', () => {
    expect(itemFactor(mk('proto_blade'))).toBe(UNIT_POWER.start);
    expect(itemFactor(mk('press_bolt'))).toBe(UNIT_POWER.worn);
    expect(itemFactor(mk('shredder_fist'))).toBe(UNIT_POWER.boss);
    const h = itemStats(mk('press_bolt'));
    expect(h.structure).toBeCloseTo(WEAPON_STATS.hammer.structure * UNIT_POWER.worn);
    // postureDmg does not scale: base plus the unit's bonus
    expect(h.postureDmg).toBeCloseTo(WEAPON_STATS.hammer.postureDmg + 0.09);
  });
  it('a body part: base stats x power plus the fixed bonus of the unit', () => {
    const t = itemStats(mk('boiler_chest'));
    expect(t.structure).toBeCloseTo(PART_STATS.ferrox.torso.structure * UNIT_POWER.worn + 14);
    expect(t.armor).toBeCloseTo(PART_STATS.ferrox.torso.armor * UNIT_POWER.worn);
  });
  it('every unit is valid; validation catches unknown units, wrong bases, makers, slots and abilities', () => {
    for (const u of UNITS) expect(validateItem(mk(u.id)), u.id).toEqual([]);
    expect(validateItem(mk('proto_blade', { unit: 'nope' }))[0]).toMatch(/unknown unit/);
    expect(validateItem(mk('proto_blade', { base: 'hammer' })).join()).toMatch(/unit base/);
    expect(validateItem(mk('proto_blade', { slot: 'ranged' })).join()).toMatch(/slot/);
    expect(validateItem(mk('proto_blade', { maker: 'acme' })).join()).toMatch(/maker/);
    expect(validateItem(mk('proto_blade', { abilities: ['quake'] })).join()).toMatch(/not in pool/);
  });
  it('signature abilities are fixed; tags are the union of abilities and effects', () => {
    const sig = mk('shredder_fist', { abilities: ['quake'] });
    expect(itemAbilities(sig)).toEqual(['maelstrom', 'scrap_shot']);
    expect(itemTags(sig).sort()).toEqual(['area', 'projectile', 'whirl']);
    expect(itemTags(mk('press_bolt')).sort()).toEqual(['area', 'leap']);
  });
  it('acting effects (Teil 3.1b): every worn weapon has one, start units and body parts none, every text complete', () => {
    for (const u of UNITS) {
      const fx = unitFx(mk(u.id));
      const weapon = mk(u.id).slot === 'melee' || mk(u.id).slot === 'ranged';
      if (weapon && u.from === 'worn') expect(fx?.id, u.id).toBe(`fx_${u.id}`);
      else expect(fx, u.id).toBeNull();
    }
    for (const m of UNIT_FX) {
      expect(findUnitFx(m.id)).toBe(m);
      expect(findMod(m.id)).toBe(m);
      expect(m.kind).toBe('unit');
      for (const lang of ['de', 'en'] as const) expect(describeModStrict(m, 1, lang).missing, m.id + ' ' + lang).toEqual([]);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { fresh } from '../../src/core/save';
import { compareCard } from '../../src/core/fieldswap';
import type { ItemSeed } from '../../src/core/types';
import { STRONG_ROUND } from '../../src/data/balance';

const seed = (o: Partial<ItemSeed> & Pick<ItemSeed, 'base' | 'slot'>): ItemSeed =>
  ({ maker: 'ferrox', rarity: 'normal', gs: 1, quality: 50, props: [], ...o });

describe('compare card: weapon damage lines (lead note H4)', () => {
  it('a melee weapon find shows damage per hit and per second against the equipped weapon', () => {
    const c = compareCard(fresh(), seed({ base: 'hammer', slot: 'melee', gs: 6 }), 'de');
    const keys = c.weapon.map((l) => l.key);
    expect(keys).toEqual(['hit', 'dps']);
    for (const l of c.weapon) { expect(l.from).toBeGreaterThan(0); expect(l.to).toBeGreaterThan(0); expect(l.better).toBe(l.to > l.from); }
  });
  it('a ranged weapon find shows the shot, per second and the charged shot', () => {
    const c = compareCard(fresh(), seed({ base: 'scatter', slot: 'ranged', gs: 6 }), 'de');
    expect(c.weapon.map((l) => l.key)).toEqual(['shot', 'dps', 'charged']);
    const shot = c.weapon[0], ch = c.weapon[2];
    expect(ch.to).toBeCloseTo(shot.to * STRONG_ROUND.scatter.mul, 5);
  });
  it('a stronger copy of the equipped weapon never reads as no change', () => {
    const c = compareCard(fresh(), seed({ base: 'blade', slot: 'melee', gs: 8 }), 'de');
    expect(c.deltas.length + c.weapon.length).toBeGreaterThan(0);
    expect(c.weapon.every((l) => l.better)).toBe(true);
  });
  it('other slots carry no weapon lines', () => {
    expect(compareCard(fresh(), seed({ base: 'ferrox_legs', slot: 'legs' }), 'de').weapon).toEqual([]);
  });
});

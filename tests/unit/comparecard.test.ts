import { describe, expect, it } from 'vitest';
import { fresh } from '../../src/core/save';
import { compareCard } from '../../src/core/fieldswap';
import { STRONG_ROUND } from '../../src/data/balance';
import { unitItem as seed } from '../../src/core/units';

describe('compare card: weapon damage lines (lead note H4)', () => {
  it('a melee weapon find shows damage per hit and per second against the equipped weapon', () => {
    const c = compareCard(fresh(), seed('press_bolt'), 'de');
    const keys = c.weapon.map((l) => l.key);
    expect(keys).toEqual(['hit', 'dps']);
    for (const l of c.weapon) { expect(l.from).toBeGreaterThan(0); expect(l.to).toBeGreaterThan(0); expect(l.better).toBe(l.to > l.from); }
  });
  it('a ranged weapon find shows the shot, per second and the charged shot', () => {
    const c = compareCard(fresh(), seed('scatter_cannon'), 'de');
    expect(c.weapon.map((l) => l.key)).toEqual(['shot', 'dps', 'charged']);
    const shot = c.weapon[0], ch = c.weapon[2];
    expect(ch.to).toBeCloseTo(shot.to * STRONG_ROUND.scatter.mul, 5);
  });
  it('a stronger copy of the equipped weapon never reads as no change', () => {
    const c = compareCard(fresh(), seed('rust_edge'), 'de');
    expect(c.deltas.length + c.weapon.length).toBeGreaterThan(0);
    expect(c.weapon.every((l) => l.better)).toBe(true);
  });
  it('other slots carry no weapon lines', () => {
    expect(compareCard(fresh(), seed('stomp_legs'), 'de').weapon).toEqual([]);
  });
});

describe('compare card: fixed units (Teil 3.1b)', () => {
  it('shows the acting effect of a worn weapon and nothing for a start unit', () => {
    const c = compareCard(fresh(), seed('press_bolt'), 'de');
    expect(c.find.fx).toMatch(/schwerem Treffer/);
    expect(c.equipped?.fx).toBeNull();
  });
  it('«wird Schrott»: a find over the collection cap is marked', () => {
    let s = fresh();
    expect(compareCard(s, seed('proto_blade'), 'de').scrap).toBe(false);
    s = { ...s, stash: [...s.stash, { ...seed('proto_blade'), uid: 50 }] };
    expect(compareCard(s, seed('proto_blade'), 'de').scrap).toBe(true);
    expect(compareCard(s, seed('rust_edge'), 'de').scrap).toBe(false);
  });
});

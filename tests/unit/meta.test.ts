import { describe, expect, it } from 'vitest';
import { fresh } from '../../src/core/save';
import {
  autoSalvageOverflow, equip, finishRoom, finishRun, kitCtxOf, pickup, pickupItem, recordBossKill, recordKill, salvage,
  salvageAll, saveRunState, setLocked, startRun, takeDrop, unequip, unequippedCount,
} from '../../src/core/meta';
import { buildKit } from '../../src/core/kit';
import { Rng } from '../../src/core/rng';
import { lootCtx, rollItem, sigPityKey } from '../../src/core/loot';
import { SALVAGE_SCRAP, STASH_CAP } from '../../src/data/balance';
import type { ItemSeed, MissionGraph, MissionSpec } from '../../src/core/types';

const seed = (o: Partial<ItemSeed> = {}): ItemSeed =>
  ({ base: 'hammer', slot: 'melee', maker: 'ferrox', rarity: 'normal', gs: 3, quality: 50, props: [], abilities: ['quake', 'leap_smash'], ...o });
const spec: MissionSpec = { zone: 'scrapyard', mode: 'campaign', threat: 1, orders: [], seed: 4242 };
const graph: MissionGraph = {
  start: 0,
  nodes: [
    { id: 0, layer: 0, kind: 'fight', next: [1], reward: { kind: 'credits' }, seed: 11 },
    { id: 1, layer: 1, kind: 'cache', next: [], reward: { kind: 'items', n: 3 }, seed: 22 },
  ],
};
const ctx = lootCtx('scrapyard', 0, 1);

describe('meta: hangar operations', () => {
  it('pickup assigns uids, input stays untouched', () => {
    const s0 = fresh();
    const { save: s1, uid } = pickupItem(s0, seed({ rarity: 'legendary', legend: { id: 'beam_ender', tier: 2 } }));
    expect(uid).toBe(4);
    expect(s1.nextUid).toBe(5);
    expect(s1.stash.length).toBe(4);
    expect(s0.stash.length).toBe(3);
    expect(s1.archive.beam_ender).toBe(2);
    expect(s1.flags.firstLegend).toBe(1);
    expect(s1.maxGs).toBe(3);
  });
  it('equip, unequip, kitCtxOf and buildKit', () => {
    let s = pickup(fresh(), seed());
    s = equip(s, 4);
    expect(s.builds[0].equip.melee).toBe(4);
    expect(equip(s, 4, 'ranged')).toBe(s);
    expect(equip(s, 99)).toBe(s);
    const kc = kitCtxOf(s);
    expect(kc.items.melee?.base).toBe('hammer');
    expect(kc.items.ranged?.base).toBe('pulse');
    expect(buildKit(kc).abilities.length).toBeGreaterThan(0);
    s = unequip(s, 'melee');
    expect(s.builds[0].equip.melee).toBeUndefined();
    expect(kitCtxOf(s).items.melee).toBeUndefined();
  });
  it('salvage: scrap, never equipped or locked', () => {
    let s = pickup(fresh(), seed());
    s = pickup(s, seed({ rarity: 'reinforced' }));
    s = setLocked(s, 5, true);
    const out = salvage(s, [1, 4, 5]);
    expect(out.stash.map((i) => i.uid)).toEqual([1, 2, 3, 5]);
    expect(out.scrap).toBe(SALVAGE_SCRAP.normal);
    const all = salvageAll(setLocked(s, 5, false), 'reinforced');
    expect(all.stash.map((i) => i.uid)).toEqual([1, 2, 3]);
    const leg = salvage(pickup(fresh(), seed({ rarity: 'legendary', legend: { id: 'beam_ender', tier: 1 } })), [4]);
    expect(leg.shards).toBeGreaterThan(0);
  });
  it('overflow: beyond the cap the lowest go first, never locked or legendary', () => {
    let s = fresh();
    const rng = new Rng(3);
    for (let i = 0; i < STASH_CAP + 20; i++) s = pickup(s, rollItem({ rarity: i < 5 ? 'legendary' : i < 30 ? 'rare' : 'normal' }, ctx, rng));
    s = setLocked(s, s.stash[s.stash.length - 1].uid, true);
    const out = autoSalvageOverflow(s);
    expect(unequippedCount(out)).toBe(STASH_CAP);
    expect(out.stash.filter((i) => i.rarity === 'legendary').length).toBe(5);
    expect(out.stash.filter((i) => i.rarity === 'rare').length).toBe(25);
    expect(out.stash.some((i) => i.locked)).toBe(true);
    expect(out.stash.length).toBe(STASH_CAP + 3);
  });
});

describe('meta: run operations', () => {
  it('start, drop, pickup into the bag, next room, finish', () => {
    let s = startRun(fresh(), spec, graph);
    expect(s.run?.node).toBe(0);
    expect(s.run?.roomSeed).toBe(11);
    const a = takeDrop(s, { kind: 'cache', legend: true }, ctx);
    expect(a.drop.items.length).toBe(3);
    expect(a.save.run?.drops).toBe(1);
    s = a.save;
    for (const it of a.drop.items) s = pickup(s, it);
    expect(s.run?.bag.length).toBe(3);
    s = saveRunState(s, { charge: 40, pools: { structure: 0.5, shield: 1, armor: 0 }, time: 60 });
    s = recordKill(s, 'gunner', { elite: true, finisher: true });
    expect(s.kills).toEqual({ gunner: 1, 'elite:gunner': 1 });
    expect(s.run?.kills).toBe(1);
    s = finishRoom(s, 1);
    expect(s.run?.node).toBe(1);
    expect(s.run?.drops).toBe(0);
    expect(s.run?.path).toEqual([0, 1]);
    s = recordBossKill(s, 'mahlwerk');
    s = finishRun(s, true);
    expect(s.run).toBeNull();
    expect(s.stash.length).toBe(6);
    expect(s.stats.wins).toBe(1);
    expect(s.flags.firstMission).toBe(1);
    expect(s.last?.time).toBe(60);
    expect(s.kills['boss:mahlwerk']).toBe(1);
  });
  it('reload reproduces the finds: same run state, same drops', () => {
    const s = startRun(fresh(), spec, graph);
    const src = { kind: 'cache', legend: false } as const;
    const a = takeDrop(s, src, ctx);
    const b = takeDrop(JSON.parse(JSON.stringify(s)), src, ctx);
    expect(a.drop).toEqual(b.drop);
    const c = takeDrop(a.save, src, ctx);
    expect(c.drop.items).not.toEqual(a.drop.items);
  });
  it('signature pity is kept in the save across runs', () => {
    let s = startRun(fresh(), spec, graph);
    const src = { kind: 'bossTear', boss: 'mahlwerk', part: 'shredder_fist', gear: null, sig: true } as const;
    const first = takeDrop(s, src, ctx);
    expect(first.drop.items[0].rarity).toBe('signature');
    s = first.save;
    s.pity[sigPityKey('mahlwerk')] = 4;
    const forced = takeDrop(s, src, ctx);
    expect(forced.drop.items.length).toBe(1);
    expect(forced.save.pity[sigPityKey('mahlwerk')]).toBe(0);
  });
});

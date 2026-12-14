import { describe, expect, it } from 'vitest';
import { mkWorld, run, STEP } from './helpers';
import { ArenaRun, applyRun } from '../../src/core/arena';
import { kitOf, starterKit } from '../../src/core/starter';
import { fresh } from '../../src/core/save';
import { equip, pickupItem } from '../../src/core/meta';
import { TRIGGERS, type ItemSeed } from '../../src/core/types';
import { ABILITY_FLAGS, enemyRef } from '../../src/core/types';
import { perfectDodge } from '../../src/core/combat/dodge';
import { ENEMY_IDS, variantsOf } from '../../src/data/enemies';
import { lootCtx, rollItem } from '../../src/core/loot';
import { rarityRank, validateItem } from '../../src/core/items';
import { Rng } from '../../src/core/rng';
import { FieldLoot } from '../../src/core/fieldloot';
import { addPosture } from '../../src/core/combat/posture';
import { startFinisher, tear } from '../../src/core/combat/finisher';

const T = (id: (typeof TRIGGERS)[number]): number => TRIGGERS.indexOf(id);
const seed = (o: Partial<ItemSeed> & Pick<ItemSeed, 'base' | 'slot'>): ItemSeed =>
  ({ maker: 'ferrox', rarity: 'normal', gs: 1, quality: 50, props: [], ...o });
/** A fresh save with one more item equipped */
function withItem(s: ItemSeed) {
  const r = pickupItem(fresh(), s);
  return equip(r.save, r.uid);
}

describe('wire: player kit from the save (buildKit)', () => {
  it('the starter kit plays chain, shots and all four abilities from the data rows', () => {
    const w = mkWorld({ kit: starterKit() });
    const p = w.player;
    expect(p.kit.abilities.map((a) => a?.id)).toEqual(['whirl_cut', 'storm_thrust', 'burst_volley', 'stasis_mine']);
    const e = w.spawnEnemy('dummy', p.x + 18, p.y, { spawnT: 0 })!;
    p.aim = 0;
    run(w, 1, { attack: true, attackP: true });
    run(w, 30);
    expect(w.dmgBy[0]).toBeGreaterThan(0);
    p.charge = 100;
    run(w, 60, { fire: true, fireP: true, point: true, px: e.x, py: e.y });
    expect(w.dmgBy[1]).toBeGreaterThan(0);
    for (const k of ['ab1', 'ab2', 'ab3', 'ab4'] as const) { p.charge = 100; run(w, 1, { [k]: true }); run(w, 50); }
    for (let k = 0; k < 4; k++) expect(p.abCd[k]).toBeGreaterThan(0);
    expect(w.dmgBy[2]).toBeGreaterThan(0);
  });

  it('the shade passive reaches the trigger runtime (perfect dodge frees the next ranged ability)', () => {
    const k = starterKit();
    expect(k.mods.map((m) => m.id)).toContain('frame_shade');
    expect(k.effects[T('perfect')].length).toBe(1);
    const w = mkWorld({ kit: k });
    const e = w.spawnEnemy('slasher', w.player.x + 30, w.player.y, { spawnT: 0 })!;
    perfectDodge(w, enemyRef(e.idx, e.gen));
    expect(w.player.freeRanged).toBe(true);
  });

  it('a legend item feeds its effect: dash_mine lays a mine on dash', () => {
    const save = withItem(seed({ base: 'ferrox_legs', slot: 'legs', rarity: 'legendary', legend: { id: 'dash_mine', tier: 3 } }));
    const k = kitOf(save);
    expect(k.effects[T('dash')].length).toBe(1);
    const w = mkWorld({ kit: k });
    const before = w.castPool.n + w.areaPool.n;
    run(w, 1, { dash: true, mx: 1 });
    run(w, 5);
    expect(w.castPool.n + w.areaPool.n).toBeGreaterThan(before);
  });

  it('the signature passive compiles into the kit (shredder_fist: whirl abilities scrap twice)', () => {
    const save = withItem(seed({ base: 'shredder_fist', slot: 'melee', rarity: 'signature', abilities: ['maelstrom', 'scrap_shot'] }));
    const k = kitOf(save);
    expect(k.mods.map((m) => m.id)).toContain('sig_shredder_fist');
    expect(k.melee?.base).toBe('shredder_fist');
    const whirl = k.abilities.find((a) => a?.id === 'maelstrom')!;
    expect(whirl.flags & (1 << ABILITY_FLAGS.indexOf('doubleScrap'))).not.toBe(0);
    // the fist chain runs (move ids '<base>.atk1' resolve to attack steps)
    const w = mkWorld({ kit: k });
    w.spawnEnemy('dummy', w.player.x + 18, w.player.y, { spawnT: 0 });
    w.player.aim = 0;
    run(w, 1, { attack: true, attackP: true });
    run(w, 30);
    expect(w.dmgBy[0]).toBeGreaterThan(0);
  });
});

describe('wire: worn gear, drops into the field, field swap', () => {
  it('every enemy variant wears real bases with a legal maker', () => {
    for (const id of ENEMY_IDS) for (const elite of [false, true]) for (const v of variantsOf(id, elite)) {
      for (const g of v.gear) {
        const it = { ...rollItem({ base: g.base, maker: g.maker, minRarity: g.rarity }, lootCtx('scrapyard', 1, 1), new Rng(5)), uid: 1 };
        expect(validateItem(it), `${id} ${g.base} ${g.maker}`).toEqual([]);
        expect(it.base).toBe(g.base);
        expect(it.maker).toBe(g.maker);
      }
    }
  });

  it('a tear lays the worn item into the field (base and maker equal, elite at least rare) and walking over takes it', () => {
    const w = mkWorld();
    const p = w.player;
    const loot = new FieldLoot(lootCtx('scrapyard', 1, 1), {}, new Rng(9));
    const e = w.spawnEnemy('gunner', p.x + 20, p.y, { spawnT: 0, elite: true })!;
    const worn = e.gear[0];
    addPosture(w, e, e.postureMax, null);
    startFinisher(w, e);
    tear(w, e);
    expect(loot.pump(w)).toBe(1);
    const items = w.fieldItems.filter((q) => q.alive);
    expect(items.length).toBe(1);
    const s = items[0].seed!;
    expect(s.base).toBe(worn.base);
    expect(s.maker).toBe(worn.maker);
    expect(rarityRank(s.rarity)).toBeGreaterThanOrEqual(rarityRank('rare'));
    // walk over it (after the finisher)
    run(w, 90);
    expect(items[0].alive).toBe(true);
    p.x = items[0].x; p.y = items[0].y;
    run(w, 2);
    expect(items[0].alive).toBe(false);
    expect(w.takeFound().map((x) => x.base)).toEqual([worn.base]);
  });

  it('field swap mid-fight: a dropped weapon equipped through meta.equip + buildKit + setKit', () => {
    let save = fresh();
    const w = mkWorld({ kit: kitOf(save) });
    const p = w.player;
    const loot = new FieldLoot(lootCtx('scrapyard', 1, 1), save.pity, new Rng(3));
    // a gunner wearing scatter is torn: its gun drops
    const e = w.spawnEnemy('gunner', p.x + 20, p.y, { spawnT: 0 })!;
    const other = w.spawnEnemy('slasher', p.x - 60, p.y, { spawnT: 0 })!; // the fight goes on
    addPosture(w, e, e.postureMax, null);
    startFinisher(w, e);
    tear(w, e);
    loot.pump(w);
    run(w, 90);
    w.sweepItems();
    const found = w.takeFound();
    expect(found.length).toBe(1);
    expect(found[0].slot).toBe('ranged');
    // state before the swap
    p.structure = p.structureMax * 0.5;
    p.charge = 42;
    p.abCd[0] = 3; p.abCd[2] = 2;
    const r = pickupItem(save, found[0]);
    save = equip(r.save, r.uid);
    const kit = kitOf(save);
    expect(kit.gun?.base).toBe(found[0].base);
    w.setKit(kit);
    expect(p.kit).toBe(kit);
    expect(p.structure / p.structureMax).toBeCloseTo(0.5, 1);
    expect(p.charge).toBe(42);
    expect(p.abCd[0]).toBe(3); // melee abilities unchanged: cooldown kept
    expect(p.abCd[2]).toBe(found[0].abilities?.[0] === 'burst_volley' ? 2 : 0);
    // the new gun fires
    const shots = w.dmgBy[1];
    other.x = p.x - 60; other.y = p.y; other.atkCd = 9; // in the line of fire
    run(w, 60, { fire: true, fireP: true, point: true, px: p.x - 60, py: p.y });
    expect(w.dmgBy[1]).toBeGreaterThan(shots);
  });
});

describe('wire: room result brings the finds into the save', () => {
  it('ArenaRun with a loot layer: items left on the floor at the win go into the stash', () => {
    const save = fresh();
    const w = mkWorld({ kit: kitOf(save) });
    const run0 = new ArenaRun(w, { waves: [], par: 60 }, new FieldLoot(lootCtx('scrapyard', 1, 1), save.pity, new Rng(4)));
    run0.loot!.roll(w, { kind: 'cache', legend: true }, w.player.x + 80, w.player.y);
    expect(w.fieldItems.filter((q) => q.alive).length).toBeGreaterThan(0);
    run0.update(STEP);
    const r = run0.result(true);
    expect(r.items!.length).toBeGreaterThan(0);
    expect(r.items!.some((i) => i.rarity === 'legendary')).toBe(true);
    const out = applyRun(save, r, 10);
    expect(out.stash.length).toBe(save.stash.length + r.items!.length);
    expect(out.flags.firstLegend).toBe(1);
  });
});

describe('wire: per-room drop counter (design 1.7)', () => {
  it('a reload with the saved counter reproduces the same finds', () => {
    const roll = (from: number, n: number): string[] => {
      const w = mkWorld();
      const fl = new FieldLoot(lootCtx('scrapyard', 1, 1), {}, { runSeed: 77, room: 2, drops: from });
      const out: string[] = [];
      for (let i = 0; i < n; i++) out.push(JSON.stringify(fl.roll(w, { kind: 'cache', legend: false }, w.player.x + 200, w.player.y).items));
      expect(fl.drops).toBe(from + n);
      return out;
    };
    const all = roll(0, 4);
    expect(roll(2, 2)).toEqual(all.slice(2));
  });
});

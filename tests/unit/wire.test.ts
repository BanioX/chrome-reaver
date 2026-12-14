import { describe, expect, it } from 'vitest';
import { mkWorld, run } from './helpers';
import { kitOf, starterKit } from '../../src/core/starter';
import { fresh } from '../../src/core/save';
import { equip, pickupItem } from '../../src/core/meta';
import { TRIGGERS, type ItemSeed } from '../../src/core/types';
import { ABILITY_FLAGS, enemyRef } from '../../src/core/types';
import { perfectDodge } from '../../src/core/combat/dodge';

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

import { describe, it, expect } from 'vitest';
import {
  ABILITY_FLAGS, ACTIONS, TRIGGERS, homeSlot, type EquipSlot, type Item, type ModDef, type SlotId,
} from '../../src/core/types';
import { buildKit, emptyKitCtx } from '../../src/core/kit';
import { compileMod, describeModStrict, scaled } from '../../src/core/mods';
import { compareItems, kitPower } from '../../src/core/power';
import { itemFactor } from '../../src/core/items';
import { ALL_MODS } from '../../src/data/modlist';
import { findLegend } from '../../src/data/legends';
import { STAT_DEFS, statDef } from '../../src/data/stats';
import { CHARGE_MAX, STAT_CAPS, WEAPON_BASE, power } from '../../src/data/balance';
import { kitOf as saveKit, withHands } from '../../src/core/starter';
import { fresh } from '../../src/core/save';

let uid = 100;
const mk = (base: string, slot: SlotId, o: Partial<Item> = {}): Item =>
  ({ uid: uid++, base, slot, maker: 'ferrox', rarity: 'normal', gs: 1, quality: 50, props: [], ...o });

/** Starter build of a new save (design 2.8) */
function starter(): Partial<Record<SlotId, Item>> {
  return {
    melee: mk('blade', 'melee', { abilities: ['whirl_cut', 'storm_thrust'] }),
    ranged: mk('pulse', 'ranged', { maker: 'nivex', abilities: ['burst_volley', 'stasis_mine'] }),
    core: mk('reactor_mk1', 'core'),
  };
}
/** Context from items by kind (melee -> right hand, ranged -> left hand, R1) */
const ctxOf = (items: Partial<Record<SlotId, Item>>) => {
  const eq: Partial<Record<EquipSlot, Item>> = {};
  for (const [k, it] of Object.entries(items)) eq[homeSlot(k as SlotId)] = it;
  return { ...emptyKitCtx('shade'), items: eq };
};

describe('modifier engine', () => {
  it('scaled() resolves numbers, tier lists and rank growth', () => {
    expect(scaled(3, 4)).toBe(3);
    expect(scaled([1, 2, 3, 4, 5], 1)).toBe(1);
    expect(scaled([1, 2, 3, 4, 5], 5)).toBe(5);
    expect(scaled([1, 2], 5)).toBe(2);
    expect(scaled({ base: [10, 20], perRank: 2 }, 2, 3)).toBe(26);
  });

  it('compiles every action with its layout', () => {
    const acts: ModDef['effects'] = [
      { on: 'kill', do: { a: 'beam', dmg: 1, range: 100, type: 'energy' } },
      { on: 'kill', do: { a: 'blast', dmg: [1, 2, 3, 4, 5], r: 40, type: 'explosive', delay: 0.2 } },
      { on: 'kill', do: { a: 'bolt', dmg: 1, type: 'electric', jumps: 3 } },
      { on: 'kill', do: { a: 'shots', dmg: 1, count: 4, spread: 0.3, type: 'kinetic' } },
      { on: 'kill', do: { a: 'mine', dmg: 1, r: 30, type: 'explosive', life: 5 } },
      { on: 'kill', do: { a: 'status', id: 'frost', t: 2 } },
      { on: 'kill', do: { a: 'mark', dur: 3, bonus: 0.1, from: 'melee' } },
      { on: 'kill', do: { a: 'heal', pct: 0.05 } },
      { on: 'kill', do: { a: 'shield', pct: 0.1 } },
      { on: 'kill', do: { a: 'charge', n: 10 } },
      { on: 'kill', do: { a: 'cdCut', s: 1, tag: 'whirl' } },
      { on: 'kill', do: { a: 'pull', r: 80, force: 200 } },
      { on: 'kill', do: { a: 'summon', id: 'sentry_drone', dur: 6 } },
      { on: 'kill', do: { a: 'buff', buff: 'haste', dur: 4 } },
      { on: 'kill', do: { a: 'free', what: 'dash' } },
    ];
    const m: ModDef = { id: 'test', kind: 'legend', slot: 'melee', tags: [], effects: acts };
    const c = compileMod(m, 3, 0, 10).effects;
    expect(c.map((e) => ACTIONS[e.act])).toEqual([...ACTIONS]);
    expect(c[0].n0).toBe(10);           // dmg x dmgRef
    expect(c[1].n0).toBe(30);           // tier 3
    expect(c[1].n2).toBeCloseTo(0.2);   // delay
    expect(c[2].n1).toBe(3);
    expect(c[5].n1).toBe(1);            // default chance
    expect(c[12].n1).toBe(1);           // default count
    expect(c[12].ref).toBe('sentry_drone');
    expect(c[13].ref).toBe('haste');
    expect(c[10].k).toBe(1);            // TAGS.whirl
    expect(c.every((e) => e.on === TRIGGERS.indexOf('kill'))).toBe(true);
  });

  it('describeMod renders every ModDef at tier 1 and 5 in both languages without missing keys', () => {
    for (const m of ALL_MODS) for (const tier of [1, 5]) for (const lang of ['de', 'en'] as const) {
      const { text, missing } = describeModStrict(m, tier, lang);
      expect(missing, `${m.id} ${lang}`).toEqual([]);
      expect(text, `${m.id} ${lang}`).not.toMatch(/\{[a-zA-Z]+\}/);
      expect(text.length).toBeGreaterThan(5);
    }
    const de = describeModStrict(findLegend('beam_ender')!, 1, 'de').text;
    const en = describeModStrict(findLegend('beam_ender')!, 5, 'en').text;
    expect(de).not.toBe(en);
  });
});

describe('buildKit', () => {
  it('an empty prototype is legal and fights with two fists (R2)', () => {
    const k = buildKit(emptyKitCtx('shade'));
    expect(k.melee?.base).toBe('fist');
    expect(k.hands.map((h) => h.fist)).toEqual([true, true]);
    expect(k.gun).toBeNull();
    expect(k.abilities.map((a) => a?.id)).toEqual(['rocket_jab', 'ground_pound', 'shock_palm', 'fist_flurry']);
    expect(k.abilities.map((a) => a?.hand)).toEqual([0, 0, 1, 1]);
    expect(k.effects.length).toBe(TRIGGERS.length);
    expect(k.look.parts.head).toBeNull();
    expect(k.stats.perfectChargeMul).toBe(2);
  });

  it('builds the starter build of design 2.8', () => {
    const k = buildKit(ctxOf(starter()));
    expect(k.frame).toBe('shade');
    expect(k.species).toBe('android');
    expect(k.melee!.base).toBe('blade');
    expect(k.melee!.moves.chain.length).toBe(5);
    expect(k.melee!.dmg).toBeCloseTo(WEAPON_BASE.blade.dmg);
    expect(k.gun!.base).toBe('pulse');
    expect(k.abilities.map((a) => a?.id)).toEqual(['whirl_cut', 'storm_thrust', 'burst_volley', 'stasis_mine']);
    expect(k.abilities.map((a) => a?.slot)).toEqual([0, 1, 2, 3]);
    expect(k.abilities[0]!.cost).toBe(0);
    expect(k.abilities[2]!.cost).toBeGreaterThanOrEqual(25);
    expect(k.stats.chargeMax).toBe(CHARGE_MAX);
    expect(k.stats.repair).toBeGreaterThan(0);
    expect(k.ult).toBeNull();
    expect(k.effects[TRIGGERS.indexOf('perfect')].length).toBe(1);
    expect(k.look.handR).toMatchObject({ model: 'blade', poseClass: '1h', mount: 'hand' });
    expect(k.look.handL).toMatchObject({ model: 'pulse', maker: 'nivex' });
    expect(k.items.handR).toBeGreaterThan(0);
  });

  it('stacks add and mul stats and applies caps once', () => {
    const crit = (roll: number) => [{ id: 'p_crit_chance', roll }];
    const items = {
      melee: mk('blade', 'melee', { rarity: 'reinforced', props: crit(1) }),
      ranged: mk('pulse', 'ranged', { props: crit(1) }),
      head: mk('nivex_head', 'head', { maker: 'nivex', props: crit(1) }),
    };
    const k = buildKit(ctxOf(items));
    expect(k.stats.critChance).toBeLessThanOrEqual(STAT_CAPS.critChance);
    // add stack: base + sum
    const one = buildKit(ctxOf({ head: mk('nivex_head', 'head', { maker: 'nivex' }) }));
    const none = buildKit(emptyKitCtx('shade'));
    expect(one.stats.shield - none.stats.shield).toBeCloseTo(10);
    // cap: lots of cdr never exceeds the cap
    const cdr = { id: 'p_cdr', roll: 1 };
    const many = buildKit(ctxOf({
      head: mk('nivex_head', 'head', { maker: 'nivex', props: [cdr] }), back: mk('nivex_back', 'back', { maker: 'nivex', props: [cdr] }),
      core: mk('reactor_mk1', 'core', { props: [cdr] }),
    }));
    expect(many.stats.cdr).toBeLessThanOrEqual(statDef('cdr').cap!);
    for (const d of STAT_DEFS) expect(Number.isFinite(k.stats[d.id]), d.id).toBe(true);
  });

  it('weapon damage scales with gs and rank (+2 % per rank)', () => {
    const a = buildKit(ctxOf({ melee: mk('blade', 'melee', { gs: 5 }) }));
    expect(a.melee!.dmg).toBeCloseTo(WEAPON_BASE.blade.dmg * power(5));
    const r = buildKit({ ...ctxOf({ melee: mk('blade', 'melee', { gs: 5 }) }), rank: { melee: 10 } });
    expect(r.melee!.dmg / a.melee!.dmg).toBeCloseTo(1.2);
  });

  it('ability damage is relative to the weapon hit at gs and quality', () => {
    const it = mk('blade', 'melee', { gs: 7, quality: 80, abilities: ['storm_thrust'] });
    const k = buildKit(ctxOf({ melee: it }));
    expect(k.abilities[0]!.dmg).toBeCloseTo(2.4 * WEAPON_BASE.blade.dmg * itemFactor(it));
    expect(k.abilities[0]!.pierce).toBe(99);
  });

  it('the sample legend "whirl abilities pull and explode" changes exactly the whirl abilities', () => {
    const base = starter();
    const plain = buildKit(ctxOf(base));
    const withLeg = buildKit(ctxOf({ ...base, ranged: { ...base.ranged!, rarity: 'legendary', legend: { id: 'whirl_vortex', tier: 5 } } }));
    const pullEnd = 1 << ABILITY_FLAGS.indexOf('pullEnd'), explode = 1 << ABILITY_FLAGS.indexOf('explodeEnd');
    const [w0, w1] = [plain.abilities[0]!, withLeg.abilities[0]!];
    expect(w1.pull).toBeCloseTo(w0.pull + 140);
    expect(w1.dmg).toBeCloseTo(w0.dmg * 1.25);
    expect(w1.flags & pullEnd).toBeTruthy();
    expect(w1.flags & explode).toBeTruthy();
    for (const i of [1, 2, 3]) expect(withLeg.abilities[i]).toEqual(plain.abilities[i]);
    expect(withLeg.mods.map((m) => m.id)).toContain('whirl_vortex');
  });

  it('legend effects are indexed per trigger with absolute damage', () => {
    const it = mk('blade', 'melee', { rarity: 'legendary', legend: { id: 'beam_ender', tier: 1 } });
    const k = buildKit(ctxOf({ melee: it }));
    const e = k.effects[TRIGGERS.indexOf('chainEnd')];
    expect(e.length).toBe(1);
    expect(e[0].n0).toBeCloseTo(1.5 * WEAPON_BASE.blade.dmg);
  });

  it('signature abilities are fixed and the passive applies', () => {
    const k = buildKit(ctxOf({ melee: mk('shredder_fist', 'melee', { rarity: 'signature', abilities: ['whirl_cut'] }) }));
    expect(k.abilities.slice(0, 2).map((a) => a?.id)).toEqual(['maelstrom', 'scrap_shot']);
    expect(k.abilities[0]!.flags & (1 << ABILITY_FLAGS.indexOf('doubleScrap'))).toBeTruthy();
    expect(k.abilities[1]!.cost).toBe(0);
    expect(k.look.handR).toMatchObject({ poseClass: 'fist', mount: 'forearm' });
  });

  it('body parts show up in the look', () => {
    const k = buildKit(ctxOf({ torso: mk('ferrox_torso', 'torso', { rarity: 'rare' }) }));
    expect(k.look.parts.torso).toEqual({ model: 'ferrox_torso', maker: 'ferrox', rarity: 'rare' });
    expect(k.look.parts.legs).toBeNull();
  });

  it('unknown or mis-slotted items are skipped', () => {
    const k = buildKit({ ...emptyKitCtx('shade'), items: { head: mk('pulse', 'ranged'), torso: mk('nope', 'torso') } });
    expect(k.items.head).toBeUndefined();
    expect(k.items.torso).toBeUndefined();
    expect(k.look.parts.head).toBeNull();
    expect(k.hands[0].fist).toBe(true);
  });
});

describe('kitPower', () => {
  it('is positive for the starter build and for bare fists (R2), fists below the blade', () => {
    const p = kitPower(buildKit(ctxOf(starter())));
    expect(p.dps).toBeGreaterThan(0);
    expect(p.ehp).toBeGreaterThan(0);
    const bare = kitPower(buildKit(emptyKitCtx('shade'))).dps;
    expect(bare).toBeGreaterThan(0);
    // like with like (Teil 2.3: two melee hands alternate): two fists stay just below two blades
    const blades = kitPower(saveKit(withHands(fresh(), ['blade', 'blade']))).dps;
    expect(bare).toBeLessThan(blades);
    expect(bare).toBeGreaterThan(blades * 0.85);
  });

  it('a strictly better item never lowers the score', () => {
    const ctx = ctxOf(starter());
    const slots: [SlotId, string, string][] = [['melee', 'blade', 'p_melee_dmg'], ['ranged', 'pulse', 'p_ranged_dmg'], ['torso', 'ferrox_torso', 'p_structure'], ['legs', 'nivex_legs', 'p_shield']];
    for (const [slot, base, prop] of slots) {
      const maker = base.startsWith('nivex') ? 'nivex' : 'ferrox';
      const cur = ctx.items[homeSlot(slot)];
      const abilities = cur?.abilities;
      let prev = -Infinity;
      for (const step of [0, 1, 2, 3]) {
        const it = mk(base, slot, { maker, abilities, gs: 1 + step * 3, quality: 20 + step * 20, props: [{ id: prop, roll: step / 3 }] });
        const s = kitPower(buildKit({ ...ctx, items: { ...ctx.items, [homeSlot(slot)]: it } })).score;
        expect(s, `${slot} step ${step}`).toBeGreaterThanOrEqual(prev);
        prev = s;
      }
    }
  });

  it('compareItems reports stat deltas and the score delta', () => {
    const ctx = ctxOf(starter());
    const c = compareItems(ctx, mk('ferrox_torso', 'torso'));
    expect(c.slot).toBe('torso');
    expect(c.deltas.find((d) => d.stat === 'armor')!.to).toBeGreaterThan(c.deltas.find((d) => d.stat === 'armor')!.from);
    expect(c.scoreDelta).toBeGreaterThan(0);
    expect(c.scoreDelta).toBeCloseTo(c.to.score - c.from.score);
  });
});

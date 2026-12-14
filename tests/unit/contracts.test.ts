import { describe, it, expect } from 'vitest';
import {
  ACTION_LAYOUT, ACTIONS, ACTOR_NONE, ACTOR_PLAYER, CONTROL_IDS, DMG_TYPES, FROMS, LAYERS, LAYER_MUL, RARITIES, SLOT_IDS, STATUS_IDS, TAGS,
  TRIGGERS, actorGen, actorIdx, actorKind, enemyRef, envRef, hasTag, isEnemy, isEnv, isPlayer, isSummon, layerMul, newHit, resetHit,
  summonRef, tagBit, tagMask, tagsMeet, tagsOf, ACTOR_KIND_ENEMY, ABILITY_KINDS, type Kit,
} from '../../src/core/types';
import { LAYER_TABLE, MELEE_ABILITY_CD, RANGED_ABILITY_COST, RANGED_ABILITY_CD, enemyHp, power, qualityRoll, REF_DPS, TTK } from '../../src/data/balance';
import { STAT_DEFS, STAT_IDS, capStat, fmtStat, statDef } from '../../src/data/stats';
import { ABILITY_IDS } from '../../src/data/abilities';
import { COMBOS } from '../../src/data/combos';
import { scaled } from '../../src/core/mods';
import { emptyKitCtx } from '../../src/core/kit';
import { has, setLang, t } from '../../src/i18n';
import { testKit } from './fixtures/kit';

describe('ActorRef', () => {
  it('encodes and decodes kind, idx and gen', () => {
    const r = enemyRef(319, 70000);
    expect(isEnemy(r)).toBe(true);
    expect(actorKind(r)).toBe(ACTOR_KIND_ENEMY);
    expect(actorIdx(r)).toBe(319);
    expect(actorGen(r)).toBe(70000 & 0xffff);
    expect(r).toBeGreaterThan(0);
    expect(enemyRef(5, 1)).not.toBe(enemyRef(5, 2));
    expect(isSummon(summonRef(3, 9)) && actorIdx(summonRef(3, 9)) === 3).toBe(true);
    expect(isPlayer(ACTOR_PLAYER) && !isEnemy(ACTOR_PLAYER)).toBe(true);
    expect(isEnv(envRef(2)) && actorIdx(envRef(2)) === 2).toBe(true);
    expect(actorKind(ACTOR_NONE)).toBe(-1);
    expect(isEnemy(ACTOR_NONE) || isPlayer(ACTOR_NONE) || isEnv(ACTOR_NONE)).toBe(false);
  });
});

describe('index tables', () => {
  it('layer multipliers match the balance table', () => {
    expect(LAYER_MUL.length).toBe(DMG_TYPES.length * LAYERS.length);
    DMG_TYPES.forEach((d, ti) => LAYERS.forEach((_, li) => expect(layerMul(ti, li)).toBeCloseTo(LAYER_TABLE[d][li])));
    expect(layerMul(DMG_TYPES.indexOf('energy'), 0)).toBeCloseTo(1.5);
    expect(layerMul(DMG_TYPES.indexOf('kinetic'), 1)).toBeCloseTo(1.5);
    expect(layerMul(DMG_TYPES.indexOf('thermal'), 2)).toBeCloseTo(1.5);
  });
  it('tag masks', () => {
    const m = tagMask(['whirl', 'trap']);
    expect(hasTag(m, TAGS.indexOf('whirl'))).toBe(true);
    expect(hasTag(m, TAGS.indexOf('beam'))).toBe(false);
    expect(tagsMeet(m, tagBit('trap'))).toBe(true);
    expect(tagsOf(m)).toEqual(['whirl', 'trap']);
  });
  it('seven states, control effects apart', () => {
    expect(STATUS_IDS.length).toBe(7);
    expect(CONTROL_IDS.filter((c) => (STATUS_IDS as readonly string[]).includes(c))).toEqual([]);
    for (const c of COMBOS) expect(c.a).not.toBe(c.b);
    expect(COMBOS.length).toBe(6);
  });
  it('Hit reset restores defaults', () => {
    const h = newHit();
    h.amount = 5; h.flags = 3; h.proc = 1; h.status = 2; h.move = 'x';
    expect(resetHit(h)).toEqual(newHit());
  });
  it('ability ids unique', () => {
    expect(new Set(ABILITY_IDS).size).toBe(ABILITY_IDS.length);
  });
});

describe('balance and stats', () => {
  it('power and enemy HP frame', () => {
    expect(power(1)).toBe(1);
    expect(enemyHp('normal', 1)).toBeCloseTo(REF_DPS * TTK.normal);
    expect(enemyHp('boss', 10)).toBeGreaterThan(enemyHp('boss', 9));
  });
  it('quality roll stays in 0..100 and is skewed', () => {
    let sum = 0;
    for (let i = 0; i <= 1000; i++) { const q = qualityRoll(i / 1000, 'rare'); expect(q).toBeGreaterThanOrEqual(0); expect(q).toBeLessThanOrEqual(100); sum += q; }
    expect(sum / 1001).toBeLessThan(50);
  });
  it('stat defs are unique, capped and formatted', () => {
    expect(new Set(STAT_IDS).size).toBe(STAT_IDS.length);
    expect(capStat(statDef('critChance'), 2)).toBe(0.6);
    expect(capStat(statDef('res_energy'), 2)).toBe(0.75);
    expect(capStat(statDef('cdr'), 0.9)).toBe(0.5);
    for (const d of STAT_DEFS) expect(typeof fmtStat(d, d.base)).toBe('string');
  });
  it('scaled numbers', () => {
    expect(scaled(3, 5)).toBe(3);
    expect(scaled([1, 2, 3, 4, 5], 1)).toBe(1);
    expect(scaled([1, 2, 3, 4, 5], 5)).toBe(5);
    expect(scaled([1, 2], 5)).toBe(2);
    expect(scaled({ base: [10, 20, 30], perRank: 0.5 }, 2, 4)).toBe(22);
  });
});

describe('texts of the contracts', () => {
  it('every id has a German and English name', () => {
    const need = [
      ...DMG_TYPES.map((x) => 'dt.' + x), ...LAYERS.map((x) => 'layer.' + x), ...STATUS_IDS.map((x) => 'state.' + x),
      ...TAGS.map((x) => 'tag.' + x), ...RARITIES.map((x) => 'rar.' + x), ...SLOT_IDS.map((x) => 'slot.' + x),
      ...STAT_IDS.map((x) => 'stat.' + x), ...ACTIONS.map((x) => 'mod.a.' + x), ...TRIGGERS.map((x) => 'mod.on.' + x),
      ...COMBOS.map((c) => 'combo.' + c.id),
    ];
    expect(need.filter((k) => !has(k))).toEqual([]);
  });
  it('action templates use only placeholders of their layout', () => {
    const bad: string[] = [];
    for (const lang of ['de', 'en'] as const) {
      setLang(lang);
      for (const a of ACTIONS) {
        const l = ACTION_LAYOUT[a];
        const allowed = new Set([...l.n, ...(l.k ? [l.k] : []), ...(l.ref ? [l.ref] : [])]);
        for (const m of t('mod.a.' + a).matchAll(/\{(\w+)\}/g)) if (!allowed.has(m[1])) bad.push(`${lang} ${a}: ${m[1]}`);
      }
    }
    setLang('de');
    expect(bad).toEqual([]);
    expect(FROMS.length).toBe(8);
  });
});

describe('test kit fixture', () => {
  const kit: Kit = testKit();
  it('is complete and consistent', () => {
    expect(kit.frame).toBe('shade');
    expect(kit.effects.length).toBe(TRIGGERS.length);
    for (const id of STAT_IDS) expect(Number.isFinite(kit.stats[id])).toBe(true);
    for (const d of STAT_DEFS) expect(capStat(d, kit.stats[d.id])).toBe(kit.stats[d.id]);
    expect(kit.melee?.base).toBe('blade');
    expect(kit.gun?.base).toBe('pulse');
    expect(kit.abilities.length).toBe(4);
  });
  it('abilities obey the frame (slots, sources, costs, cooldowns)', () => {
    kit.abilities.forEach((a, i) => {
      expect(a).not.toBeNull();
      if (!a) return;
      expect(a.slot).toBe(i);
      expect(a.idx).toBeGreaterThanOrEqual(0);
      expect(a.kind).toBeGreaterThanOrEqual(0);
      expect(a.kind).toBeLessThan(ABILITY_KINDS.length);
      expect(a.tags).not.toBe(0);
      if (a.src === 0) {
        expect(a.cost).toBe(0);
        expect(a.cd).toBeGreaterThanOrEqual(MELEE_ABILITY_CD[0]);
        expect(a.cd).toBeLessThanOrEqual(MELEE_ABILITY_CD[1]);
        expect(a.gain).toBeGreaterThan(0);
      } else {
        expect(a.cost).toBeGreaterThanOrEqual(RANGED_ABILITY_COST[0]);
        expect(a.cost).toBeLessThanOrEqual(RANGED_ABILITY_COST[1]);
        expect(a.cd).toBeGreaterThanOrEqual(RANGED_ABILITY_CD[0]);
        expect(a.cd).toBeLessThanOrEqual(RANGED_ABILITY_CD[1]);
      }
    });
  });
  it('overrides apply', () => {
    const k = testKit({ stats: { critChance: 0.5 }, gun: null });
    expect(k.stats.critChance).toBe(0.5);
    expect(k.stats.structure).toBe(kit.stats.structure);
    expect(k.gun).toBeNull();
    expect(emptyKitCtx('shade').items).toEqual({});
  });
});

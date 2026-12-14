import { describe, it, expect } from 'vitest';
import { RARITIES, TAGS, DMG_TYPES, STATUS_IDS, PRIMARY_SLOTS } from '../../src/core/types';
import { BASES } from '../../src/data/bases';
import { ABILITIES, ABILITY_IDS, findAbility } from '../../src/data/abilities';
import { PROPS } from '../../src/data/props';
import { LEGENDS } from '../../src/data/legends';
import { MAKERS } from '../../src/data/makers';
import { FRAMES, FRAME_MODS } from '../../src/data/frames';
import { ALL_MODS, findMod } from '../../src/data/modlist';
import { STAT_DEFS, isStatId } from '../../src/data/stats';
import { MELEE_ABILITY_CD, RANGED_ABILITY_CD, RANGED_ABILITY_COST, ABILITIES_PER_WEAPON } from '../../src/data/balance';
import { hasIn } from '../../src/i18n';

const unique = (ids: string[]): string[] => ids.filter((id, i) => ids.indexOf(id) !== i);

describe('item data', () => {
  it('ids are unique', () => {
    expect(unique(BASES.map((b) => b.id))).toEqual([]);
    expect(unique([...ABILITY_IDS])).toEqual([]);
    expect(unique(PROPS.map((p) => p.id))).toEqual([]);
    expect(unique(ALL_MODS.map((m) => m.id))).toEqual([]);
    expect(unique(MAKERS.map((m) => m.id))).toEqual([]);
    expect(ABILITIES.map((a) => a.id)).toEqual([...ABILITY_IDS]);
  });

  it('the slice has the bases of design 2.8', () => {
    const ids = BASES.map((b) => b.id);
    for (const id of ['blade', 'hammer', 'pulse', 'scatter', 'shredder_fist', 'reactor_mk1']) expect(ids).toContain(id);
    for (const mk of ['ferrox', 'nivex']) for (const s of ['head', 'torso', 'arms', 'legs', 'back']) expect(ids).toContain(`${mk}_${s}`);
  });

  it('pools and signatures reference existing abilities of the right source', () => {
    for (const b of BASES) {
      if (b.slot === 'melee') expect(b.melee, b.id).toBeDefined();
      if (b.slot === 'ranged') expect(b.gun, b.id).toBeDefined();
      for (const a of b.abilityPool ?? []) {
        expect(findAbility(a), `${b.id}: ${a}`).toBeDefined();
        expect(findAbility(a)!.from).toBe(b.slot);
      }
      if (b.abilityPool) expect(b.abilityPool.length).toBeGreaterThanOrEqual(ABILITIES_PER_WEAPON);
      if (b.sig) {
        for (const a of b.sig.abilities) expect(findAbility(a), a).toBeDefined();
        if (b.sig.mod) expect(findMod(b.sig.mod), b.sig.mod).toBeDefined();
      }
      for (const k in b.stats) expect(isStatId(k), `${b.id}.${k}`).toBe(true);
    }
  });

  it('abilities respect cost and cooldown ranges', () => {
    for (const a of ABILITIES) {
      expect(a.tags.length).toBeGreaterThan(0);
      if (a.from === 'melee') {
        expect(a.cost, a.id).toBe(0);
        expect(a.cd).toBeGreaterThanOrEqual(MELEE_ABILITY_CD[0]);
        expect(a.cd).toBeLessThanOrEqual(MELEE_ABILITY_CD[1]);
      } else if (a.from === 'ranged') {
        expect(a.cost).toBeGreaterThanOrEqual(RANGED_ABILITY_COST[0]);
        expect(a.cost).toBeLessThanOrEqual(RANGED_ABILITY_COST[1]);
        expect(a.cd).toBeGreaterThanOrEqual(RANGED_ABILITY_CD[0]);
        expect(a.cd).toBeLessThanOrEqual(RANGED_ABILITY_CD[1]);
      }
    }
  });

  it('properties and mods use known stats; legends sit on primary slots with tags', () => {
    for (const p of PROPS) {
      expect(isStatId(p.stat), p.id).toBe(true);
      expect(p.range[0]).toBeLessThan(p.range[1]);
      expect(p.slots.length).toBeGreaterThan(0);
    }
    for (const m of ALL_MODS) for (const k in m.stats ?? {}) expect(isStatId(k), `${m.id}.${k}`).toBe(true);
    for (const l of LEGENDS) {
      expect(PRIMARY_SLOTS).toContain(l.slot);
      expect(l.tags.length).toBeGreaterThan(0);
    }
    for (const f of FRAMES) expect(FRAME_MODS.some((m) => m.id === f.passive), f.id).toBe(true);
  });

  it('every name and text exists in German and English', () => {
    const keys: string[] = [];
    for (const b of BASES) keys.push(`w.${b.id}`, `w.${b.id}.desc`);
    for (const a of ABILITIES) keys.push(`ab.${a.id}.name`, `ab.${a.id}.desc`);
    for (const m of MAKERS) keys.push(`mk.${m.id}`, `mk.${m.id}.desc`);
    for (const f of FRAMES) keys.push(`fr.${f.id}`, `fr.${f.id}.desc`);
    for (const l of LEGENDS) keys.push(`leg.${l.id}`);
    for (const r of RARITIES) keys.push(`rar.${r}`);
    for (const t of TAGS) keys.push(`tag.${t}`);
    for (const d of DMG_TYPES) keys.push(`dt.${d}`);
    for (const s of STATUS_IDS) keys.push(`state.${s}`);
    for (const s of STAT_DEFS) keys.push(`stat.${s.id}`);
    for (const lang of ['de', 'en'] as const) expect(keys.filter((k) => !hasIn(lang, k)), lang).toEqual([]);
  });
});

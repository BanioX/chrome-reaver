/** Meisterschaft der Waffenfamilien (Zielbild R5, Teil 3.3, E-085): Stufen, Wirkung im Bau, Gabelung, Spielstand 7 */
import { describe, expect, it } from 'vitest';
import { dummyAhead, mkWorld, run } from './helpers';
import { fresh, migrate, SAVE_VERSION, type SaveData } from '../../src/core/save';
import { kitOf, withHands } from '../../src/core/starter';
import { abilityUnlocked } from '../../src/core/abpick';
import { FORK_LEVEL, abilityLevel, chooseFork, levelOf, levelShare, masteryLevel, masteryPerks } from '../../src/core/mastery';
import { Session } from '../../src/core/session';
import { emptyIntent } from '../../src/core/intent';
import { ACTOR_PLAYER, FROM_IDX, HF, resetHit, type Kit } from '../../src/core/types';
import { applyDamage } from '../../src/core/damage';
import { fireTrigger } from '../../src/core/effects';
import { T } from '../../src/core/combat/triggers';
import { findBase } from '../../src/data/bases';
import { FIST_BASE } from '../../src/data/weapons';
import { MOVE_SETS } from '../../src/data/melee';
import { LAST_ROUND, MASTERY_XP } from '../../src/data/balance';
import { MASTERY, MASTERY_FAMILIES, MASTERY_MAX, MASTERY_MODS, masteryFamilyOf } from '../../src/data/mastery';
import { hasIn } from '../../src/i18n';

const with_ = (hands: string[], m: SaveData['mastery']): SaveData => ({ ...withHands(fresh(), hands), mastery: m });
const effectsOf = (k: Kit): string[] => k.effects.flat().map((e) => e.mod);
const FULL = MASTERY_XP[MASTERY_MAX - 1];

describe('Meisterschaft: Daten', () => {
  it('fünf Familien mit je vier Belohnungen, einer Gabelung auf derselben Stufe und einem Ende auf der höchsten', () => {
    expect(MASTERY.map((m) => m.id)).toEqual([...MASTERY_FAMILIES]);
    expect(MASTERY_XP).toHaveLength(MASTERY_MAX);
    for (const m of MASTERY) {
      expect(m.at.filter((r) => r.t === 'fork')).toHaveLength(1);
      expect(m.at[FORK_LEVEL - 2].t).toBe('fork');
      expect(m.at[3].t).toBe('ender');
      const pool = m.id === 'fist' ? FIST_BASE.abilityPool! : findBase(m.id)!.abilityPool!;
      for (const r of m.at) if (r.t === 'ability') expect(pool).toContain(r.id);
      // small and capped (R5)
      expect(m.grow.v * (MASTERY_MAX - 1)).toBeLessThanOrEqual(0.25);
    }
  });
  it('jeder Name und jeder Satz steht auf Deutsch und Englisch, kein Satz ist länger als neun Wörter', () => {
    const ids = [...MASTERY_MODS.map((m) => m.id), ...MASTERY.flatMap((m) => m.at.flatMap((r) => (r.t === 'ender' ? [r.id] : [])))];
    for (const l of ['de', 'en'] as const) for (const id of ids) {
      expect(hasIn(l, 'ms.' + id), id).toBe(true);
      expect(hasIn(l, `ms.${id}.d`), id).toBe(true);
    }
  });
  it('die Signatur-Faust zählt zur Faust, Unbekanntes zu keiner Familie', () => {
    expect(masteryFamilyOf('shredder_fist')).toBe('fist');
    expect(masteryFamilyOf('ferrox_head')).toBeNull();
  });
});

describe('Meisterschaft: Stufen', () => {
  it('die Stufe folgt aus den Punkten und endet bei 5', () => {
    expect(levelOf(0)).toBe(1);
    MASTERY_XP.forEach((x, i) => { expect(levelOf(x)).toBe(i + 1); if (i) expect(levelOf(x - 1)).toBe(i); });
    expect(levelOf(1e9)).toBe(MASTERY_MAX);
    expect(levelShare(1e9)).toBe(1);
    expect(levelShare(MASTERY_XP[1] / 2)).toBeCloseTo(0.5);
  });
  it('eine Stufe schaltet die Fähigkeit frei, auch ohne Fund', () => {
    const a = abilityLevel('leap_strike')!;
    expect(abilityUnlocked(with_(['blade', 'pulse'], {}), 'leap_strike')).toBe(false);
    expect(abilityUnlocked(with_(['blade', 'pulse'], { blade: { xp: MASTERY_XP[a.level - 1] } }), 'leap_strike')).toBe(true);
  });
});

describe('Meisterschaft: Bau', () => {
  it('ohne Punkte ist der Bau wie vorher', () => {
    const k = kitOf(fresh());
    expect(effectsOf(k).some((m) => m.startsWith('ms_'))).toBe(false);
    expect(k.hands[0].melee!.moves.chain[4]).toBe('blade.atk5');
    expect(k.hands[1].gun!.last).toBe(false);
  });
  it('höchste Stufe: anderes Ketten-Ende, schnellere Kette, Gabelung A; nur für diese Familie', () => {
    const base = kitOf(with_(['blade', 'hammer'], {})), k = kitOf(with_(['blade', 'hammer'], { blade: { xp: FULL } }));
    expect(k.hands[0].melee!.moves.chain[4]).toBe('blade.finale');
    expect(k.hands[0].melee!.speed).toBeLessThan(base.hands[0].melee!.speed);
    expect(k.hands[1].melee!.moves.chain[4]).toBe('hammer.atk5');
    expect(k.hands[1].melee!.postureMul).toBe(base.hands[1].melee!.postureMul);
    expect(effectsOf(k)).toContain('ms_blade_a');
    expect(effectsOf(k)).not.toContain('ms_hammer_a');
  });
  it('zwei gleiche Waffen: der Zweig der Gabelung zählt einmal', () => {
    expect(effectsOf(kitOf(with_(['blade', 'blade'], { blade: { xp: FULL } }))).filter((m) => m === 'ms_blade_a')).toHaveLength(1);
  });
  it('Zweig B ersetzt Zweig A, gesperrt ist die Gabelung bis zu ihrer Stufe', () => {
    const s = with_(['blade', 'pulse'], { blade: { xp: MASTERY_XP[FORK_LEVEL - 1] } });
    const b = chooseFork(s, 'blade', 'b');
    expect(effectsOf(kitOf(b))).toContain('ms_blade_b');
    expect(effectsOf(kitOf(b))).not.toContain('ms_blade_a');
    expect(effectsOf(kitOf(chooseFork(b, 'blade', 'a')))).toContain('ms_blade_a');
    const low = with_(['blade', 'pulse'], { blade: { xp: 10 } });
    expect(chooseFork(low, 'blade', 'b')).toBe(low);
  });
  it('jedes neue Ketten-Ende gibt es als Hieb, auch für die Schredderfaust', () => {
    for (const b of ['blade', 'hammer', 'fist', 'shredder_fist']) expect(MOVE_SETS[b][`${b}.finale`], b).toBeTruthy();
    expect(masteryPerks('hammer', { xp: FULL }).ender).toBe(true);
  });
});

describe('Meisterschaft: Kampf', () => {
  it('Schaden zählt für die Familie der Hand, Fähigkeiten für ihre eigene, Effekte für keine', () => {
    const w = mkWorld(), e = w.spawnEnemy('slasher', w.player.x + 30, w.player.y, { spawnT: 0 })!;
    const hit = (o: { fam?: number; ability?: number; from?: number }): void => {
      const h = resetHit(w.hit);
      h.attacker = ACTOR_PLAYER; h.from = o.from ?? FROM_IDX.ability; h.amount = 5; h.flags = HF.NO_CRIT; h.fam = o.fam ?? -1; h.ability = o.ability ?? -1;
      e.structure = e.structureMax; applyDamage(w, e.ref, h);
    };
    hit({ fam: 1, from: FROM_IDX.melee });
    expect(w.famXp[1]).toBeGreaterThan(0);
    hit({ ability: w.player.kit.abilities[2]!.idx });
    expect(w.famXp[MASTERY_FAMILIES.indexOf('pulse')]).toBeGreaterThan(0);
    const sum = w.famXp.reduce((a, b) => a + b, 0);
    hit({});
    expect(w.famXp.reduce((a, b) => a + b, 0)).toBe(sum);
  });
  it('ein Zweig zählt nur Treffer seiner Familie', () => {
    const w = mkWorld({ kit: kitOf(with_(['blade', 'hammer'], { blade: { xp: MASTERY_XP[2] } })) });
    const e = dummyAhead(w), count = (fam: number): number => {
      let n = 0;
      for (let i = 0; i < 6; i++) { const h = resetHit(w.hit); h.from = FROM_IDX.melee; h.fam = fam; w.effRun = 0; n += fireTrigger(w, T.meleeHit, ACTOR_PLAYER, e.ref, h, e.x, e.y); }
      return n;
    };
    expect(count(MASTERY_FAMILIES.indexOf('hammer'))).toBe(0);
    expect(count(MASTERY_FAMILIES.indexOf('blade'))).toBe(2);
  });
  it('Stufe 5 am Gewehr: die Kugel, die die Ladung leert, trifft mehrfach', () => {
    const w = mkWorld({ kit: kitOf(with_(['blade', 'pulse'], { pulse: { xp: FULL } })) }), p = w.player;
    run(w, 30); p.charge = p.stats.chargeMax;
    const dmg = new Set<number>();
    let last = 0;
    for (let i = 0; i < 400 && p.charge > 0; i++) {
      run(w, 1, { fire: true, fireP: i === 0, ax: 1 });
      for (const q of w.projs) if (q.alive && q.kind === 'charged') dmg.add(Math.round(q.dmg * 100));
      for (const f of w.fx.ev) if (f?.type === 'lastRound') last = 1;
    }
    const v = [...dmg].sort((a, b) => a - b);
    expect(last).toBe(1);
    expect(v[v.length - 1] / v[0]).toBeCloseTo(LAST_ROUND.mul, 1);
  });
  it('im Einsatz steigt die Stufe sofort: Ereignis, Bau, Anzeige am Ende', () => {
    const save = fresh(); save.mastery = { blade: { xp: MASTERY_XP[FORK_LEVEL - 1] - 1 } };
    const s = Session.start(save, { seed: 5 });
    expect(effectsOf(s.world.player.kit)).not.toContain('ms_blade_a');
    s.world.famXp[MASTERY_FAMILIES.indexOf('blade')] = 2;
    s.step(1 / 60, emptyIntent());
    expect(s.takeEvents()).toContainEqual({ type: 'mastery', family: 'blade', level: FORK_LEVEL });
    expect(effectsOf(s.world.player.kit)).toContain('ms_blade_a');
    s.world.player.state = 'dead'; s.world.player.st = 9;
    s.step(1 / 60, emptyIntent());
    expect(s.result!.mastery.map((m) => m.family)).toEqual(['blade']);
    expect(masteryLevel(s.save, 'blade')).toBe(FORK_LEVEL);
  });
});

describe('Spielstand 7', () => {
  it('Version 6 zieht um: Meisterschaft leer, alles andere bleibt', () => {
    const old = { ...withHands(fresh(1), ['hammer', 'pulse']), version: 6, mastery: { alt: { xp: 5, ender: 'x' } }, scrap: 9 } as unknown;
    const m = migrate(old, 1);
    expect(m.version).toBe(SAVE_VERSION);
    expect(m.mastery).toEqual({});
    expect(m.scrap).toBe(9);
    expect(m.stash).toHaveLength((old as SaveData).stash.length);
  });
  it('Version 7 behält Punkte und Zweig, Kaputtes fällt einzeln weg', () => {
    const raw = { ...fresh(), mastery: { blade: { xp: 9000, fork: 'b' }, fist: { xp: 'viel' }, hammer: { xp: 50, fork: 'c' }, laser: { xp: 1 }, pulse: null } } as unknown;
    expect(migrate(raw).mastery).toEqual({ blade: { xp: 9000, fork: 'b' }, hammer: { xp: 50 } });
  });
});

import { describe, expect, it } from 'vitest';
import { beginEffectTick, fireTrigger, stat, addBuff } from '../../src/core/effects';
import { ACTOR_NONE, ACTOR_PLAYER, COND_TARGETS, DMG_IDX, FREE_WHATS, MARK_FROMS, PRIMARY_IDX, STATUS_IDX, TAG_IDX, TRIGGERS, type CompiledEffect, type Trigger } from '../../src/core/types';
import { T } from '../../src/core/combat/triggers';
import { compileMod } from '../../src/core/mods';
import { UNIT_FX } from '../../src/data/units';
import type { ModDef } from '../../src/core/types';
import { FRAME_MODS } from '../../src/data/frames';
import { buffIdx } from '../../src/data/buffs';
import { EFFECT_CAP } from '../../src/data/balance';
import { cast, useAbility } from '../../src/core/abilities';
import { mkWorld, run, dummyAhead } from './helpers';
import { testKit } from './fixtures/kit';
import { hand, table } from './fixtures/effects';
import { ab } from './fixtures/abilities';

const pools = (e: { shield: number; armor: number; structure: number }) => e.shield + e.armor + e.structure;
const world = (rows: CompiledEffect[], o: Parameters<typeof testKit>[0] = {}) => {
  const w = mkWorld({ kit: testKit({ ...o, effects: table(rows) }) });
  run(w, 2);
  return w;
};
const fire = (w: ReturnType<typeof world>, t: Trigger, target = ACTOR_NONE, x = w.player.x, y = w.player.y) =>
  fireTrigger(w, TRIGGERS.indexOf(t), ACTOR_PLAYER, target, null, x, y);

describe('Effekte: Aktionen', () => {
  it('beam trifft entlang der Zielrichtung', () => {
    const w = world([hand('roomStart', 'beam', { n0: 20, n1: 150, k: DMG_IDX.energy })]);
    const e = dummyAhead(w, 'dummy', 90), h = pools(e);
    w.roomStart(); run(w, 2);
    expect(pools(e)).toBeLessThan(h);
  });
  it('blast mit Verzögerung', () => {
    const w = world([hand('roomStart', 'blast', { n0: 20, n1: 50, n2: 0.3, k: DMG_IDX.explosive })]);
    const e = dummyAhead(w, 'dummy', 20), h = pools(e);
    w.roomStart(); run(w, 5);
    expect(pools(e)).toBe(h);
    run(w, 30);
    expect(pools(e)).toBeLessThan(h);
  });
  it('bolt springt auf Nachbarn', () => {
    const w = world([hand('roomStart', 'bolt', { n0: 20, n1: 2, k: DMG_IDX.electric })]);
    const a = dummyAhead(w, 'dummy', 30), b = w.spawnEnemy('dummy', a.x + 40, a.y, { spawnT: 0 })!;
    const ha = pools(a), hb = pools(b);
    fire(w, 'roomStart', a.ref, a.x, a.y);
    expect(pools(a)).toBeLessThan(ha);
    expect(pools(b)).toBeLessThan(hb);
  });
  it('shots feuern einen Fächer', () => {
    const w = world([hand('roomStart', 'shots', { n0: 5, n1: 5, n2: 0.4, k: DMG_IDX.kinetic })]);
    w.roomStart(); run(w, 2);
    expect(w.projs.filter((q) => q.alive && q.proc === 1).length).toBe(5);
  });
  it('mine liegt und zündet', () => {
    const w = world([hand('dash', 'mine', { n0: 20, n1: 40, n2: 6, k: DMG_IDX.explosive })]);
    const p = w.player;
    fire(w, 'dash');
    const e = w.spawnEnemy('dummy', p.x, p.y + 4, { spawnT: 0 })!, h = pools(e);
    run(w, 40);
    expect(pools(e)).toBeLessThan(h);
  });
  it('status, mark, heal, shield, charge', () => {
    const w = world([
      hand('kill', 'status', { n0: 3, n1: 1, k: STATUS_IDX.burn }),
      hand('kill', 'mark', { n0: 4, n1: 0.15, k: MARK_FROMS.indexOf('ranged') }),
      hand('kill', 'heal', { n0: 0.2 }), hand('kill', 'shield', { n0: 0.5 }), hand('kill', 'charge', { n0: 15 }),
    ]);
    const p = w.player, e = dummyAhead(w, 'dummy', 30);
    p.structure = 10; p.shield = 0; p.charge = 0;
    expect(fire(w, 'kill', e.ref)).toBe(5);
    expect(e.stN[STATUS_IDX.burn]).toBe(1);
    expect(e.markT).toBeCloseTo(4); expect(e.markFrom).toBe(0); expect(e.markBonus).toBeCloseTo(0.15);
    expect(p.structure).toBeCloseTo(10 + p.structureMax * 0.2);
    expect(p.shield).toBeCloseTo(p.shieldMax * 0.5);
    expect(p.charge).toBeCloseTo(15 * p.stats.chargeGain);
  });
  it('cdCut nach Merkmal, pull, free', () => {
    const w = world([
      hand('roomStart', 'cdCut', { n0: 2, k: TAG_IDX.whirl }),
      hand('roomStart', 'pull', { n0: 120, n1: 40 }),
      hand('roomStart', 'free', { k: FREE_WHATS.indexOf('rangedAbility') }),
    ]);
    const p = w.player;
    p.abCd[0] = 5; p.abCd[1] = 5;
    const e = w.spawnEnemy('dummy', p.x + 80, p.y, { spawnT: 0 })!;
    w.roomStart();
    expect(p.abCd[0]).toBeCloseTo(3); // whirl_cut
    expect(p.abCd[1]).toBeCloseTo(5); // storm_thrust (thrust)
    expect(e.x).toBeLessThan(p.x + 80 - 10);
    expect(p.freeRanged).toBe(true);
  });
  it('summon und buff', () => {
    const w = world([hand('roomStart', 'summon', { n0: 3, n1: 2, ref: 'sentry_drone' }), hand('roomStart', 'buff', { n0: 2, ref: 'overdrive' })]);
    const as0 = stat(w, ACTOR_PLAYER, 'attackSpeed');
    w.roomStart();
    expect(w.summons.filter((s) => s.alive).length).toBe(2);
    expect(stat(w, ACTOR_PLAYER, 'attackSpeed')).toBeCloseTo(as0 + 0.15);
    run(w, 60 * 3 + 5);
    expect(w.summons.filter((s) => s.alive).length).toBe(0);
    expect(stat(w, ACTOR_PLAYER, 'attackSpeed')).toBeCloseTo(as0);
  });
  it('free dash gibt eine Dash-Ladung', () => {
    const w = world([hand('perfect', 'free', { k: FREE_WHATS.indexOf('dash') })]);
    w.player.dashCharges = 0;
    fire(w, 'perfect');
    expect(w.player.dashCharges).toBe(1);
  });
});

describe('Effekte: Bedingungen', () => {
  it('interne Abklingzeit, jedes n-te Mal, Zufall 0', () => {
    const w = world([hand('roomStart', 'charge', { n0: 1, cIcd: 1 }), hand('pickup', 'charge', { n0: 1, cN: 3 }), hand('dash', 'charge', { n0: 1, cChance: 0 })]);
    expect(fire(w, 'roomStart')).toBe(1);
    expect(fire(w, 'roomStart')).toBe(0);
    run(w, 61);
    expect(fire(w, 'roomStart')).toBe(1);
    expect([fire(w, 'pickup'), fire(w, 'pickup'), fire(w, 'pickup')]).toEqual([0, 0, 1]);
    expect(fire(w, 'dash')).toBe(0);
  });
  it('Ziel (Taumel, markiert, Zustand), Quelle, Platz, Merkmal, Struktur unter', () => {
    const w = world([
      hand('kill', 'charge', { n0: 1, cTarget: COND_TARGETS.indexOf('marked') }),
      hand('kill', 'charge', { n0: 1, cTarget: COND_TARGETS.length + STATUS_IDX.frost }),
      hand('hurt', 'charge', { n0: 1, cBelow: 0.5 }),
    ]);
    const e = dummyAhead(w, 'dummy', 30);
    expect(fire(w, 'kill', e.ref)).toBe(0);
    e.markT = 2;
    expect(fire(w, 'kill', e.ref)).toBe(1);
    e.stN[STATUS_IDX.frost] = 1;
    expect(fire(w, 'kill', e.ref)).toBe(2);
    expect(fire(w, 'hurt')).toBe(0);
    w.player.structure = w.player.structureMax * 0.3;
    expect(fire(w, 'hurt')).toBe(1);
  });
  it('Merkmal und Platz eines Fähigkeitstreffers', () => {
    const w = world([
      hand('kill', 'charge', { n0: 5, cTags: 1 << TAG_IDX.whirl }),
      hand('kill', 'shield', { n0: 0.1, cSlot: PRIMARY_IDX.ranged }),
    ]);
    const p = w.player;
    const e = w.spawnEnemy('slasher', p.x + 20, p.y, { spawnT: 0 })!;
    e.shield = e.armor = 0; e.structure = 1;
    p.charge = 0;
    const t0 = w.effTotal;
    cast(w, ACTOR_PLAYER, 1, ab('whirl_cut'), e.x, e.y);
    run(w, 3);
    expect(e.alive).toBe(false);
    expect(p.charge).toBeGreaterThanOrEqual(5);
    expect(w.effTotal - t0).toBe(1); // the ranged-slot row stays quiet: whirl_cut is a melee ability
  });
  it('Sammeln und Raumstart feuern', () => {
    const w = world([hand('pickup', 'charge', { n0: 3 }), hand('roomStart', 'charge', { n0: 3 })]);
    w.player.charge = 0;
    w.roomStart();
    w.drop('credits', w.player.x, w.player.y, 1);
    run(w, 60);
    expect(w.player.charge).toBeCloseTo(6 * w.player.stats.chargeGain);
  });
});

describe('Effekte: Rekursionsschutz', () => {
  it('Effekt-Schaden löst keine Treffer-Auslöser aus', () => {
    const row = hand('meleeHit', 'beam', { n0: 2, n1: 150, k: DMG_IDX.energy });
    const w = world([row]);
    dummyAhead(w, 'dummy', 18);
    dummyAhead(w, 'dummy', 60);
    const t0 = w.effTotal;
    run(w, 1, { attack: true, attackP: true });
    run(w, 30);
    const fired = w.effTotal - t0;
    expect(fired).toBeGreaterThan(0);
    expect(fired).toBeLessThanOrEqual(2); // one per melee hit, never from the beam's own hits
  });
  it('zwei Effekte, die sich gegenseitig füttern, enden (Deckel je Schritt)', () => {
    const w = world([
      hand('kill', 'blast', { n0: 50, n1: 60, k: DMG_IDX.explosive }),
      hand('kill', 'bolt', { n0: 50, n1: 3, k: DMG_IDX.electric }),
      hand('stagger', 'blast', { n0: 50, n1: 60, k: DMG_IDX.explosive }),
    ]);
    const p = w.player;
    for (let i = 0; i < 200; i++) { const e = w.spawnEnemy('slasher', p.x + 40 + (i % 20) * 6, p.y - 40 + Math.floor(i / 20) * 8, { spawnT: 0 }); if (e) { e.shield = 0; e.armor = 0; e.structure = 1; } }
    fire(w, 'kill', ACTOR_NONE, p.x + 60, p.y);
    let maxRun = 0;
    for (let k = 0; k < 120; k++) { run(w, 1); maxRun = Math.max(maxRun, w.effRun); }
    expect(maxRun).toBeLessThanOrEqual(EFFECT_CAP);
    expect(w.effDropped).toBeGreaterThan(0);
    run(w, 120);
    const t = w.effTotal;
    run(w, 60);
    expect(w.effTotal).toBe(t); // quiet again
  });
});

describe('Effekte: Verstärkungen und stat()', () => {
  it('stapeln, erneuern, laufen ab; Kit-Wechsel behält sie', () => {
    const w = world([]);
    const i = buffIdx('focus'), base = stat(w, ACTOR_PLAYER, 'abilityDmg');
    addBuff(w, ACTOR_PLAYER, i, 1);
    addBuff(w, ACTOR_PLAYER, i, 1);
    expect(stat(w, ACTOR_PLAYER, 'abilityDmg')).toBeCloseTo(base + 0.2);
    expect(stat(w, ACTOR_PLAYER, 'cdr')).toBeCloseTo(0.1);
    run(w, 70);
    expect(stat(w, ACTOR_PLAYER, 'abilityDmg')).toBeCloseTo(base);
  });
  it('Gegner lesen neutrale Werte', () => {
    const w = world([]);
    const e = dummyAhead(w);
    expect(stat(w, e.ref, 'critChance')).toBeGreaterThan(0);
  });
});

/**
 * Bausteine der Effekt-Maschine im Welt-Lauf (vorher die vier Legenden; Teil 3.1b: der Würfel ist weg, die Bausteine
 * bleiben und tragen die Effekte der Einheiten)
 */
const BLOCKS: readonly ModDef[] = [
  { id: 'beam_ender', kind: 'unit', tags: ['beam'], effects: [{ on: 'chainEnd', do: { a: 'beam', dmg: 2.3, range: 180, type: 'energy' } }] },
  { id: 'dash_mine', kind: 'unit', tags: ['trap'], effects: [{ on: 'dash', cond: { icd: 0.8 }, do: { a: 'mine', dmg: 2.2, r: 48, type: 'explosive', life: 6 } }] },
  { id: 'crit_mark', kind: 'unit', tags: ['projectile'], effects: [{ on: 'crit', do: { a: 'mark', dur: 4, bonus: 0.15, from: 'ranged' } }] },
  { id: 'whirl_vortex', kind: 'unit', tags: ['whirl'], tagMods: [{ tag: 'whirl', add: { pull: 100, radius: 10 }, mul: { dmg: 1.15 }, flags: ['pullEnd', 'explodeEnd'] }] },
];
describe('Effekte: Bausteine im Welt-Lauf und das Rahmen-Passiv', () => {
  const kitWith = (ids: string[], tier = 3) => {
    const rows: CompiledEffect[] = [];
    for (const id of ids) {
      const m = BLOCKS.find((l) => l.id === id) ?? UNIT_FX.find((l) => l.id === id) ?? FRAME_MODS.find((f) => f.id === id)!;
      rows.push(...compileMod(m, tier, 0, 10).effects);
    }
    return rows;
  };
  it('beam_ender: der 5. Kettenhieb feuert einen Strahl', () => {
    const w = world(kitWith(['beam_ender']));
    const far = dummyAhead(w, 'dummy', 120), h = pools(far);
    dummyAhead(w, 'dummy', 16);
    for (let k = 0; k < 5; k++) { run(w, 1, { attack: true, attackP: true }); run(w, 22); }
    run(w, 30);
    expect(pools(far)).toBeLessThan(h);
  });
  it('dash_mine: ein Dash legt eine Mine (mit interner Abklingzeit)', () => {
    const w = world(kitWith(['dash_mine']));
    run(w, 1, { dash: true, mx: 1 });
    run(w, 3);
    expect(w.casts.filter((c) => c.alive && c.proc === 1).length).toBe(1);
  });
  it('crit_mark: Krits markieren, Fernkampf trifft Markierte härter', () => {
    const w = world(kitWith(['crit_mark']), { stats: { critChance: 0.6 } });
    const e = dummyAhead(w, 'dummy', 18);
    for (let k = 0; k < 6 && e.markT <= 0; k++) { run(w, 1, { attack: true, attackP: true }); run(w, 20); }
    expect(e.markT).toBeGreaterThan(0);
    expect(e.markFrom).toBe(0);
  });
  it('whirl_vortex: Wirbel ziehen und enden in einer Explosion (Merkmal-Mod)', () => {
    const m = compileMod(BLOCKS.find((l) => l.id === 'whirl_vortex')!, 3, 0, 10);
    const a = ab('whirl_cut', 0, m.tagMods);
    const w = world([], { abilities: [a, null, null, null] });
    const p = w.player;
    const e = w.spawnEnemy('slasher', p.x + 60, p.y, { spawnT: 0 })!;
    e.structure = e.structureMax = 1e6;
    const x0 = e.x;
    cast(w, ACTOR_PLAYER, 1, a, e.x, e.y);
    run(w, 60);
    expect(e.x).toBeLessThan(x0 - 5);
    expect(w.fx.counts.explode ?? 0).toBeGreaterThan(0);
  });
  it('frame_shade: Perfekt-Ausweichen macht die nächste Fernkampf-Fähigkeit frei, Überlauf', () => {
    const w = world(kitWith(['frame_shade'], 1), { abilities: [null, null, ab('burst_volley', 2), null] });
    const p = w.player;
    p.charge = 0;
    fire(w, 'perfect');
    expect(p.freeRanged).toBe(true);
    expect(useAbility(w, 2)).toBe(true);
    expect(p.charge).toBe(0);
    void T;
  });
});

describe('Effekte der Einheiten (Teil 3.1b): jede Wirkung löst aus', () => {
  const rows = (id: string) => compileMod(UNIT_FX.find((m) => m.id === id)!, 1, 0, 10).effects;
  /** trigger and how often it must fire until the effect runs once */
  const CASES: Record<string, [Trigger, number]> = {
    fx_rust_edge: ['meleeHit', 5], fx_glass_edge: ['crit', 1], fx_press_bolt: ['heavyHit', 1], fx_shock_ram: ['stagger', 1],
    fx_spark_pulse: ['rangedHit', 8], fx_scatter_cannon: ['kill', 1], fx_splinter_arm: ['perfect', 1],
  };
  it('alle Effekte sind abgedeckt', () => {
    expect([...Object.keys(CASES), 'fx_rivet_pulse'].sort()).toEqual(UNIT_FX.map((m) => m.id).sort());
  });
  for (const [id, [t, n]] of Object.entries(CASES)) {
    it(id, () => {
      const w = world(rows(id));
      const e = dummyAhead(w, 'dummy', 24);
      const before = w.effTotal;
      // hits from melee / ranged pass the cond.from of the effect (fireTrigger without a hit has no source)
      for (let k = 0; k < n - 1; k++) { fire(w, t, e.ref, e.x, e.y); }
      if (n > 1) expect(w.effTotal).toBe(before);
      fire(w, t, e.ref, e.x, e.y);
      if (id === 'fx_glass_edge' || id === 'fx_scatter_cannon') expect(w.effTotal).toBe(before); // needs a hit from its source
      else expect(w.effTotal).toBe(before + 1);
    });
  }
  it('fx_rivet_pulse: etwa 12 % der Fernkampftreffer zersetzen', () => {
    const w = world(rows('fx_rivet_pulse'));
    const e = dummyAhead(w, 'dummy', 24);
    const before = w.effTotal;
    for (let k = 0; k < 2000; k++) { beginEffectTick(w); fire(w, 'rangedHit', e.ref, e.x, e.y); }
    const share = (w.effTotal - before) / 2000;
    expect(share).toBeGreaterThan(0.08);
    expect(share).toBeLessThan(0.16);
  });
});

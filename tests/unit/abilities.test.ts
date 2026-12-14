import { describe, expect, it } from 'vitest';
import { cast, enemyCast, useAbility, abilityCd } from '../../src/core/abilities';
import { ACTOR_PLAYER, ABILITY_KINDS, FROM_IDX, isSummon, TRIGGERS, type CompiledEffect } from '../../src/core/types';
import { mkWorld, run, dummyAhead } from './helpers';
import { testKit } from './fixtures/kit';
import { ab, ALL_IDS } from './fixtures/abilities';
import { hand } from './fixtures/effects';
import { ABILITIES } from '../../src/data/abilities';
import { CHARGE_GAIN } from '../../src/data/balance';

const pools = (e: { shield: number; armor: number; structure: number }) => e.shield + e.armor + e.structure;

describe('Fähigkeiten: Ausführer', () => {
  for (const id of ALL_IDS) {
    it(`${id} trifft einen Gegner`, () => {
      const w = mkWorld();
      run(w, 2);
      const e = dummyAhead(w, 'dummy', 30);
      const before = pools(e);
      const a = ab(id);
      expect(cast(w, ACTOR_PLAYER, 1, a, e.x, e.y)).toBe(true);
      run(w, 90);
      expect(pools(e), id).toBeLessThan(before);
      const src = a.kind === ABILITY_KINDS.indexOf('summon') ? FROM_IDX.summon : FROM_IDX.ability;
      expect(w.dmgBy[src], id).toBeGreaterThan(0);
    });
  }

  it('jede Fähigkeit ist eigen: Art, Merkmal, Schadensart und Sperre unterscheiden sich', () => {
    const sig = new Set(ABILITIES.map((a) => `${a.kind}|${a.tags.join(',')}|${a.dmgType}|${a.lock}`));
    expect(sig.size).toBe(ABILITIES.length);
  });

  it('Sprung mit Folgestufe: die Explosion trifft am Landepunkt', () => {
    const w = mkWorld();
    run(w, 2);
    const p = w.player;
    const far = w.spawnEnemy('dummy', p.x + 110, p.y + 30, { spawnT: 0 })!;
    const before = pools(far);
    cast(w, ACTOR_PLAYER, 1, ab('leap_strike'), p.x + 110, p.y);
    run(w, 60);
    expect(Math.abs(p.x - (far.x))).toBeLessThan(30);
    expect(pools(far)).toBeLessThan(before);
  });

  it('Stoss bewegt die Spielerfigur und durchschlägt mehrere Gegner', () => {
    const w = mkWorld();
    run(w, 2);
    const p = w.player, x0 = p.x;
    const a = w.spawnEnemy('dummy', p.x + 30, p.y, { spawnT: 0 })!, b = w.spawnEnemy('dummy', p.x + 60, p.y, { spawnT: 0 })!;
    const ha = pools(a), hb = pools(b);
    cast(w, ACTOR_PLAYER, 1, ab('storm_thrust'), p.x + 100, p.y);
    run(w, 40);
    expect(p.x).toBeGreaterThan(x0 + 50);
    expect(pools(a)).toBeLessThan(ha);
    expect(pools(b)).toBeLessThan(hb);
  });

  it('Rückstoss-Sprung springt zurück und lässt brennenden Boden', () => {
    const w = mkWorld();
    run(w, 2);
    const p = w.player, x0 = p.x;
    p.aim = 0;
    const e = w.spawnEnemy('dummy', p.x + 8, p.y, { spawnT: 0 })!;
    const h = pools(e);
    cast(w, ACTOR_PLAYER, 1, ab('recoil_jump'), p.x + 100, p.y);
    run(w, 90);
    expect(p.x).toBeLessThan(x0 - 40);
    expect(pools(e)).toBeLessThan(h);
  });

  it('Kosten, Abklingzeit und Sperre', () => {
    const w = mkWorld({ kit: testKit({ abilities: [ab('whirl_cut', 0), ab('storm_thrust', 1), ab('burst_volley', 2), ab('stasis_mine', 3)] }) });
    run(w, 2);
    const p = w.player;
    p.charge = 0;
    expect(useAbility(w, 2)).toBe(false); // costs charge
    p.charge = 100;
    expect(useAbility(w, 2)).toBe(true);
    expect(p.charge).toBe(100 - 30);
    expect(p.abCd[2]).toBeCloseTo(abilityCd(w, p.kit.abilities[2]!), 5);
    expect(p.state).toBe('skill');
    run(w, 30);
    expect(p.state).toBe('move');
    expect(useAbility(w, 2)).toBe(false); // cooldown
    // melee abilities cost nothing and give charge per target
    p.charge = 0;
    dummyAhead(w, 'dummy', 20);
    expect(useAbility(w, 0)).toBe(true);
    run(w, 40);
    expect(p.charge).toBeGreaterThan(0);
    expect(p.charge).toBeLessThanOrEqual(12 * p.stats.chargeGain + 1e-6);
  });

  it('melee ability charge counts per target, not per tick (whirl on one target = one gain)', () => {
    for (const id of ['whirl_cut', 'hammer_whirl']) {
      const w = mkWorld({ kit: testKit({ abilities: [ab(id, 0), null, null, null] }) });
      run(w, 2);
      const p = w.player;
      dummyAhead(w, 'dummy', 20);
      p.charge = 0;
      expect(useAbility(w, 0)).toBe(true);
      run(w, 90);
      expect(p.charge, id).toBeGreaterThan(0);
      expect(p.charge, id).toBeLessThanOrEqual(CHARGE_GAIN.abilityPerTarget * p.stats.chargeGain + 1e-6);
    }
  });
  it('cdr verkürzt die Abklingzeit, eine freie Fernkampf-Fähigkeit kostet nichts', () => {
    const w = mkWorld({ kit: testKit({ stats: { cdr: 0.2 }, abilities: [null, null, ab('burst_volley', 2), null] }) });
    run(w, 2);
    const p = w.player;
    p.charge = 0; p.freeRanged = true;
    expect(useAbility(w, 2)).toBe(true);
    expect(p.freeRanged).toBe(false);
    expect(p.abCd[2]).toBeCloseTo(4 * 0.8, 5);
  });

  it('Kanal-Strahl endet beim Loslassen', () => {
    const w = mkWorld({ kit: testKit({ abilities: [null, null, ab('overload_beam', 2), null] }) });
    run(w, 2);
    w.player.charge = 100;
    run(w, 1, { ab3: true, abHeld: 4 });
    expect(w.castPool.n).toBe(1);
    run(w, 10, { abHeld: 4 });
    expect(w.casts.some((c) => c.alive)).toBe(true);
    run(w, 3);
    expect(w.casts.some((c) => c.alive)).toBe(false);
  });

  it('Beschwörung: gepoolt mit ActorRef, summonExpire feuert', () => {
    const fx: CompiledEffect = hand('summonExpire', 'charge', { n0: 7 });
    const effects = TRIGGERS.map(() => [] as CompiledEffect[]);
    effects[fx.on].push(fx);
    const w = mkWorld({ kit: testKit({ effects }) });
    run(w, 2);
    dummyAhead(w, 'dummy', 80);
    const a = ab('sentry_drone', 2);
    cast(w, ACTOR_PLAYER, 1, a, w.player.x + 80, w.player.y);
    run(w, 2);
    const s = w.summons.find((x) => x.alive)!;
    expect(isSummon(s.ref)).toBe(true);
    w.player.charge = 0;
    run(w, Math.ceil(a.dur * 60) + 10);
    expect(s.alive).toBe(false);
    expect(w.player.charge).toBeGreaterThan(0);
  });

  it('Falle zündet erst, wenn ein Gegner hineinläuft, und friert ein', () => {
    const w = mkWorld();
    run(w, 2);
    const p = w.player;
    cast(w, ACTOR_PLAYER, 1, ab('stasis_mine'), p.x + 26, p.y);
    run(w, 40);
    const c = w.casts.find((x) => x.alive)!;
    expect(c.armed).toBe(true);
    const e = w.spawnEnemy('dummy', c.x, c.y, { spawnT: 0 })!;
    run(w, 3);
    expect(c.alive).toBe(false);
    expect(e.stN[2] + (e.slow > 0 ? 1 : 0)).toBeGreaterThan(0);
  });

  it('ein Gegner wirkt denselben Wirbel und trifft die Spielerfigur', () => {
    const w = mkWorld();
    run(w, 2);
    const p = w.player;
    const e = w.spawnEnemy('slasher', p.x + 20, p.y, { spawnT: 0 })!;
    const before = pools(p);
    expect(cast(w, e.ref, 0, ab('whirl_cut', -1), p.x, p.y)).toBe(true);
    run(w, 40);
    expect(pools(p)).toBeLessThan(before);
    expect(w.lastHitMove).toBe('whirl_cut');
  });

  it('Gegner kündigen ihre Fähigkeit an und wirken sie danach', () => {
    const w = mkWorld();
    run(w, 2);
    const p = w.player;
    const e = w.spawnEnemy('slasher', p.x + 20, p.y, { spawnT: 0 })!;
    expect(enemyCast(w, e.ref, ab('maelstrom', -1), p.x, p.y)).toBe(true);
    expect(w.areas.some((a) => a.alive && a.kind === 'telegraph')).toBe(true);
    const before = pools(p);
    run(w, 90);
    expect(pools(p)).toBeLessThan(before);
  });
});

describe('Bot', () => {
  it('nutzt Fähigkeiten und Ladeschüsse', async () => {
    const { Bot } = await import('../../src/core/bot');
    const w = mkWorld();
    const bot = new Bot(0.8, 5);
    const p = w.player;
    p.structure = p.structureMax = 1e6;
    for (let k = 0; k < 8; k++) { const e = w.spawnEnemy('slasher', p.x + 60 + k * 12, p.y + (k % 3) * 14 - 14, { spawnT: 0 }); if (e) e.structure = e.structureMax = 400; }
    for (let k = 0; k < 60 * 30; k++) {
      w.step(1 / 60, bot.think(w, 1 / 60));
      if (w.alive < 3) for (let j = 0; j < 4; j++) w.spawnEnemy('slasher', p.x + 90 + j * 10, p.y + j * 12 - 18, { spawnT: 0 });
    }
    expect(p.abilityCasts).toBeGreaterThan(2);
    expect(p.chargedShots).toBeGreaterThan(0);
  });
});

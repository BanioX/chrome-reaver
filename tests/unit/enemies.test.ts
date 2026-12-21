/** Stage C1a: the six enemy kinds, telegraphs, counter play, tokens, elites, tears, determinism (design 2, 5.1, 5.2) */
import { describe, expect, it } from 'vitest';
import { mkWorld, run, STEP } from './helpers';
import { emptyIntent } from '../../src/core/intent';
import { parryable } from '../../src/core/combat/counter';
import { addPosture } from '../../src/core/combat/posture';
import { startFinisher, tear } from '../../src/core/combat/finisher';
import { applyDamage } from '../../src/core/damage';
import { dropSourceOf } from '../../src/core/fieldloot';
import { windupOf } from '../../src/core/ai';
import { BLAST_ALL } from '../../src/core/affixes';
import { worldHash, type World } from '../../src/core/world';
import type { Enemy } from '../../src/core/entities';
import { ACTOR_PLAYER, FROM_IDX, resetHit } from '../../src/core/types';
import { COMBAT_ENEMIES, ENEMY_ATTACKS, ENEMY_IDS, PARTS, variantsOf } from '../../src/data/enemies';
import { HUMANOIDS } from '../../src/art/cast/enemies';
import { AFFIX_DEFS, AFFIX_IDS, eliteNameKeys } from '../../src/data/elites';
import { ATTACK_TOKENS, AFFIX, ENEMY_FIRE_RATE_MUL, KAMIKAZE, TELEGRAPH_MIN, WEAPON_BASE } from '../../src/data/balance';
import { figureScale } from '../../src/data/figures';
import { has } from '../../src/i18n';

const pools = (a: { shield: number; armor: number; structure: number }): number => a.shield + a.armor + a.structure;
function spawnAt(w: World, id: string, dx: number, dy = 0, o: { elite?: boolean; affixes?: ('shielded' | 'exploding' | 'accelerated')[] } = {}): Enemy {
  const p = w.player;
  return w.spawnEnemy(id, p.x + dx, p.y + dy, { spawnT: 0, ...o })!;
}
function useVariant(e: Enemy, i: number): void {
  const v = variantsOf(e.def.id, e.elite)[i];
  e.variant = v.id; e.gear = v.gear; e.attacks = v.attacks;
}
/** melee hit helper: the player hits `e` from point (x, y) */
function hitFrom(w: World, e: Enemy, x: number, y: number, from = FROM_IDX.melee) {
  const h = resetHit(w.hit);
  h.attacker = ACTOR_PLAYER; h.team = 1; h.from = from; h.type = 2; h.amount = 10; h.posture = 5; h.x = x; h.y = y; h.dir = Math.atan2(e.y - y, e.x - x);
  return applyDamage(w, e.ref, h);
}

describe('enemy kinds (design 5.1)', () => {
  it('six kinds; variants, makers and tear order follow the cast manifest', () => {
    expect(ENEMY_IDS).toEqual(['slasher', 'gunner', 'ram_drone', 'shield_guard', 'kamikaze', 'repair_drone']);
    const weapons = (id: string) => variantsOf(id, false).map((v) => `${v.gear[0]?.maker} ${v.gear[0]?.base}`);
    expect(weapons('slasher')).toEqual(['ferrox blade', 'ferrox hammer', 'nivex blade', 'nivex hammer', 'ferrox blade']);
    expect(weapons('gunner')).toEqual(['ferrox pulse', 'ferrox scatter', 'nivex pulse', 'nivex scatter']);
    expect(weapons('shield_guard')).toEqual(['ferrox blade', 'nivex blade']);
    expect(variantsOf('kamikaze', false).map((v) => v.gear[0].base)).toEqual(['ferrox_legs', 'nivex_legs']);
    expect(variantsOf('ram_drone', false)).toHaveLength(1);
    const tearSlots = (id: string) => (COMBAT_ENEMIES.find((e) => e.id === id)!.parts ?? []).map((p) => PARTS[p].wears ?? null);
    expect(tearSlots('slasher')).toEqual(['melee', 'torso', 'head']);
    expect(tearSlots('gunner')).toEqual(['ranged', 'back', 'head']);
    expect(tearSlots('shield_guard')).toEqual(['melee', 'arms', 'head']);
    expect(tearSlots('kamikaze')).toEqual([null]);
    // every body part is in the maker of its variant, every elite variant is at least rare
    for (const id of ENEMY_IDS) for (const v of variantsOf(id, true)) for (const g of v.gear) expect(g.rarity).toBe('rare');
    for (const id of ENEMY_IDS) for (const v of variantsOf(id, false)) for (const g of v.gear.slice(1, COMBAT_ENEMIES.find((e) => e.id === id)!.wears.length)) expect(g.base.startsWith(g.maker + '_')).toBe(true);
    for (const id of ENEMY_IDS) { expect(has(`e.${id}.name`)).toBe(true); expect(has(`e.${id}.desc`)).toBe(true); }
  });

  it('attacks derive from the worn weapon family; guns fire at 0.35 of the player rate', () => {
    for (const v of variantsOf('slasher', false)) expect(v.attacks[0].id).toBe(v.gear[0].base);
    for (const v of variantsOf('gunner', false)) expect(v.attacks[0].id).toBe(v.gear[0].base);
    const pulse = ENEMY_ATTACKS.pulse[0];
    expect(pulse.n).toBe(3);
    expect(pulse.gap!).toBeCloseTo(1 / (WEAPON_BASE.pulse.rate * ENEMY_FIRE_RATE_MUL), 5);
    expect(ENEMY_ATTACKS.scatter[0].kind).toBe('cone');
    expect(ENEMY_ATTACKS.blade[0].n).toBe(2);
    expect(ENEMY_ATTACKS.hammer[0].r).toBeGreaterThan(ENEMY_ATTACKS.blade[0].range);
    for (const k of Object.keys(ENEMY_ATTACKS)) for (const a of ENEMY_ATTACKS[k]) expect(a.windup).toBeGreaterThanOrEqual(TELEGRAPH_MIN);
  });

  it('every attack telegraphs before it can damage (windup >= TELEGRAPH_MIN first)', () => {
    const cases: [string, number, number][] = [];
    for (const id of ENEMY_IDS) if (id !== 'repair_drone') variantsOf(id, false).forEach((_, i) => cases.push([id, i, id === 'gunner' ? 110 : id === 'ram_drone' ? 110 : 24]));
    for (const [id, vi, dist] of cases) {
      const w = mkWorld();
      const p = w.player;
      p.structureMax = p.structure = 1e7;
      const e = spawnAt(w, id, dist);
      useVariant(e, vi);
      let windStart = -1, first = -1, last = pools(p);
      for (let k = 0; k < 60 * 10 && first < 0; k++) {
        w.step(STEP, emptyIntent());
        if (windStart < 0 && e.state === 'windup') windStart = w.time;
        const now = pools(p);
        if (now < last - 1e-6) first = w.time;
        last = now;
        p.x = p.x; // the player stands still
      }
      expect(first, `${id} ${vi} hits`).toBeGreaterThan(0);
      expect(windStart, `${id} ${vi} winds up`).toBeGreaterThanOrEqual(0);
      expect(first - windStart, `${id} ${vi}`).toBeGreaterThanOrEqual(TELEGRAPH_MIN - 1.5 * STEP);
    }
  });

  it('parry works on the slasher (blade and hammer) in the last 0.2 s of the windup', () => {
    for (const vi of [0, 1]) {
      const w = mkWorld(), p = w.player;
      run(w, 30);
      p.aim = 0; p.face = 0;
      const e = spawnAt(w, 'slasher', 16);
      useVariant(e, vi);
      e.structure = e.structureMax = 1e6; e.postureMax = e.postureBase = 1e6;
      const set = () => { e.state = 'windup'; e.atk = 0; e.wind = windupOf(e, e.attacks[0]); e.st = e.wind - 0.1; e.atkCd = 9; e.x = p.x + 16; e.y = p.y; };
      set();
      expect(parryable(w, e)).toBe(true);
      e.st = 0; expect(parryable(w, e)).toBe(false); // not early in the windup
      const i0 = { ...emptyIntent(), attack: true, attackP: true, point: true, px: p.x + 40, py: p.y };
      for (let i = 0; i < 40 && p.parries === 0; i++) { set(); w.step(STEP, { ...i0, attackP: i === 0 }); }
      expect(p.parries, `variant ${vi}`).toBe(1);
      expect(e.state).toBe('recover');
    }
  });

  it('shield guard: blocks from the front, not from behind; a reflected shot into the shield staggers it; torn shield arm = no block', () => {
    const w = mkWorld(), p = w.player;
    const e = spawnAt(w, 'shield_guard', 60);
    e.face = Math.PI; // faces the player
    expect(hitFrom(w, e, e.x - 20, e.y).blocked).toBe(1);
    expect(hitFrom(w, e, e.x + 20, e.y).blocked).toBe(0);
    expect(e.staggerT).toBe(0);
    hitFrom(w, e, e.x - 20, e.y, FROM_IDX.reflect);
    expect(e.staggerT).toBeGreaterThan(0);
    // posture damage from the front fills the meter even while blocked
    const g = spawnAt(w, 'shield_guard', 60, 40);
    g.face = Math.PI;
    for (let k = 0; k < 40 && g.staggerT === 0; k++) hitFrom(w, g, g.x - 20, g.y);
    expect(g.staggerT).toBeGreaterThan(0);
    const t = spawnAt(w, 'shield_guard', 60, -40, { elite: true });
    t.face = Math.PI;
    addPosture(w, t, t.postureMax, null); startFinisher(w, t); tear(w, t); // weapon arm
    addPosture(w, t, t.postureMax, null); startFinisher(w, t); tear(w, t); // shield arm
    expect(t.guard).toBe(false);
    expect(hitFrom(w, t, t.x - 20, t.y).blocked).toBe(0);
    void p;
  });

  it('ram drone: its line charge stuns it on a wall', () => {
    const w = mkWorld(), p = w.player;
    p.structure = p.structureMax = 1e7;
    const e = spawnAt(w, 'ram_drone', 0, 60);
    // charge left into the arena wall
    e.state = 'active'; e.atk = 0; e.face = Math.PI; e.c = 0; e.st = 0; e.x = 60;
    let stunned = false;
    for (let k = 0; k < 120 && !stunned; k++) { w.step(STEP, emptyIntent()); stunned = e.stun > 0; }
    expect(stunned).toBe(true);
    expect(e.state).toBe('recover');
  });

  it('kamikaze: beeps, explodes near the player, the blast hurts enemies; killed early it only hurts enemies', () => {
    const w = mkWorld(), p = w.player;
    p.structure = p.structureMax = 1e7;
    const k = spawnAt(w, 'kamikaze', 70);
    const s = spawnAt(w, 'slasher', 30, 14);
    s.atkCd = 99;
    const s0 = pools(s), p0 = pools(p);
    let beeps = 0;
    for (let i = 0; i < 60 * 6 && k.alive; i++) {
      w.step(STEP, emptyIntent());
      w.fx.drain((ev) => { if (ev.type === 'beep') beeps++; });
      s.atkCd = 99;
    }
    expect(k.alive).toBe(false);
    expect(beeps).toBeGreaterThan(2);
    expect(pools(p)).toBeLessThan(p0);
    expect(pools(s)).toBeLessThan(s0);
    // killed early: no damage to the player, enemies nearby are hit
    const w2 = mkWorld(), p2 = w2.player;
    const k2 = spawnAt(w2, 'kamikaze', 20);
    const o2 = spawnAt(w2, 'slasher', 30, 10);
    const q0 = pools(p2), o0 = pools(o2);
    w2.killEnemy(k2, 0);
    expect(pools(p2)).toBe(q0);
    expect(pools(o2)).toBeLessThan(o0 - KAMIKAZE.enemyDmg * 0.5);
  });

  it('repair drone heals a hurt ally through its beam and keeps away from the player', () => {
    const w = mkWorld(), p = w.player;
    const s = spawnAt(w, 'slasher', 160);
    s.structure = s.structureMax * 0.4; s.atkCd = 99;
    const r = spawnAt(w, 'repair_drone', 200, 30);
    const before = s.structure;
    let heals = 0;
    for (let i = 0; i < 60 * 3; i++) { s.atkCd = 99; s.x = p.x + 160; s.y = p.y; w.step(STEP, emptyIntent()); w.fx.drain((ev) => { if (ev.type === 'heal') heals++; }); }
    expect(s.structure).toBeGreaterThan(before);
    expect(heals).toBeGreaterThan(0);
    expect(Math.hypot(r.x - p.x, r.y - p.y)).toBeGreaterThan(80);
    expect(r.def.priority).toBe(true);
  });

  it('attack tokens: never more than ATTACK_TOKENS enemies attack the player at once', () => {
    const w = mkWorld(), p = w.player;
    p.structure = p.structureMax = 1e7;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; spawnAt(w, k % 3 ? 'slasher' : 'gunner', Math.cos(a) * 50, Math.sin(a) * 50); }
    let max = 0, seen = 0;
    for (let i = 0; i < 60 * 12; i++) {
      w.step(STEP, emptyIntent());
      let n = 0;
      for (const e of w.enemies) if (e.alive && (e.state === 'windup' || e.state === 'active')) n++;
      max = Math.max(max, n); seen += n;
    }
    expect(seen).toBeGreaterThan(0);
    expect(max).toBeLessThanOrEqual(ATTACK_TOKENS);
  });

  it('spawn grace: a fresh enemy does not attack at once', () => {
    const w = mkWorld(), p = w.player;
    const e = spawnAt(w, 'slasher', 14);
    for (let i = 0; i < 50; i++) { w.step(STEP, emptyIntent()); expect(e.state).not.toBe('windup'); }
    void p;
  });
});

describe('elites (design 5.2)', () => {
  it('scale, glow, a generated name from the word lists, parts bar of up to three parts', () => {
    const w = mkWorld();
    const e = spawnAt(w, 'slasher', 60, 0, { elite: true });
    expect(e.scale).toBe(figureScale('slasher', true));
    expect(e.scale).toBeGreaterThan(1);
    expect(e.glow).toBe(true);
    const [a, b] = eliteNameKeys(e.nameA, e.nameB);
    expect(has(a) && has(b)).toBe(true);
    expect(e.prof.parts?.length).toBe(3);
    expect(e.prof.ttk).toBe('elite');
    for (const id of AFFIX_IDS) { expect(AFFIX_DEFS[id].hooks).toBeTruthy(); expect(has(`affix.${id}`)).toBe(true); }
  });

  it('shielded: an extra shield pool that regenerates quickly', () => {
    const w = mkWorld();
    const plain = spawnAt(w, 'slasher', 200, 0, { elite: true });
    const e = spawnAt(w, 'slasher', 200, 40, { affixes: ['shielded'] });
    expect(e.shieldMax).toBeGreaterThan(plain.shieldMax);
    e.shield = 0; e.dmgT = 0; e.atkCd = 99;
    run(w, Math.ceil((AFFIX.shielded.delay + 1) * 60));
    expect(e.shield).toBeGreaterThan(0);
  });

  it('exploding: a telegraphed blast on death with a visible radius that hurts player and enemies', () => {
    const w = mkWorld(), p = w.player;
    p.structure = p.structureMax = 1e7;
    const e = spawnAt(w, 'slasher', 20, 0, { affixes: ['exploding'] });
    const o = spawnAt(w, 'slasher', 30, 12);
    o.atkCd = 99;
    w.killEnemy(e, 0);
    const area = w.areas.find((a) => a.alive && a.kind === 'blast' && (a.flags & BLAST_ALL));
    expect(area?.r).toBe(AFFIX.exploding.r);
    const p0 = pools(p), o0 = pools(o);
    run(w, 10);
    expect(pools(p)).toBe(p0); // not yet: the radius is shown first
    run(w, Math.ceil(AFFIX.exploding.t * 60) + 4, {});
    expect(pools(p)).toBeLessThan(p0);
    expect(pools(o)).toBeLessThan(o0);
  });

  it('accelerated: faster windups (never below TELEGRAPH_MIN) and movement', () => {
    const w = mkWorld();
    const n = spawnAt(w, 'slasher', 200);
    const e = spawnAt(w, 'slasher', 200, 40, { affixes: ['accelerated'] });
    useVariant(e, 1); useVariant(n, 1); // hammer
    expect(e.speed).toBeCloseTo(AFFIX.accelerated.speed, 5);
    expect(windupOf(e, e.attacks[0])).toBeLessThan(windupOf(n, n.attacks[0]));
    const b = spawnAt(w, 'slasher', 200, -40, { affixes: ['accelerated'] });
    useVariant(b, 0); // blade: short windup, clamped
    expect(windupOf(b, b.attacks[0])).toBeGreaterThanOrEqual(TELEGRAPH_MIN);
  });

  it('a tear on an elite gunner removes the gun and drops exactly that base and maker (at least rare)', () => {
    for (const vi of [0, 1, 2, 3]) {
      const w = mkWorld();
      const e = spawnAt(w, 'gunner', 30, 0, { elite: true });
      useVariant(e, vi);
      const worn = e.gear[0];
      addPosture(w, e, e.postureMax, null); startFinisher(w, e); tear(w, e);
      expect(e.alive).toBe(true);
      expect(e.disabled & 1).toBe(1); // the gun attack is gone
      const d = w.takeDrop(Infinity)!;
      const src = dropSourceOf(d)!;
      expect(src.kind).toBe('tear');
      if (src.kind === 'tear') {
        expect(src.gear.base).toBe(worn.base);
        expect(src.gear.maker).toBe(worn.maker);
        expect(src.gear.rarity).toBe('rare');
      }
      // without a gun it rushes in and punches
      w.player.structure = w.player.structureMax = 1e7;
      e.staggerT = 0; e.atkCd = 0;
      let melee = false;
      for (let i = 0; i < 60 * 5 && !melee; i++) { w.step(STEP, emptyIntent()); melee = e.state === 'windup' && Math.hypot(e.x - w.player.x, e.y - w.player.y) < 30; }
      expect(melee).toBe(true);
    }
  });

  it('two blades (Teil 2.3): a slasher outfit with a blade in each hand, a four-hit flurry; the tear takes both blades', () => {
    // data and cast manifest agree: variant 4 of the slasher is the pair (ferrox), the art bakes the left blade
    const v = variantsOf('slasher', false)[4];
    expect(v.gear.map((g) => g.base)).toEqual(['blade', 'ferrox_torso', 'ferrox_head', 'blade']);
    expect(HUMANOIDS.slasher.variants[4]).toMatchObject({ maker: 'ferrox', weapon: 'blade', dual: true });
    expect(v.attacks[0].id).toBe('blade');
    expect(v.attacks[0].n).toBe(4);
    for (const elite of [false, true]) {
      const w = mkWorld();
      const e = spawnAt(w, 'slasher', 20, 0, { elite });
      useVariant(e, 4);
      addPosture(w, e, e.postureMax, null); startFinisher(w, e); tear(w, e);
      expect(e.disabled & 1).toBe(1); // the flurry is gone with the weapon arm
      const a = dropSourceOf(w.takeDrop(Infinity)!)!, b = dropSourceOf(w.takeDrop(Infinity)!)!;
      expect([a.kind, b.kind]).toEqual(['tear', 'tear']);
      if (a.kind === 'tear' && b.kind === 'tear') { expect(a.gear.base).toBe('blade'); expect(b.gear.base).toBe('blade'); }
      if (elite) {
        // the elite death drops what is left: torso and head, never a third blade
        const left = dropSourceOf({ ...w.pushDrop('eliteDeath', e, -1, 'rare') })!;
        expect(left.kind === 'eliteDeath' && left.gear.map((g) => g.base)).toEqual(['ferrox_torso', 'ferrox_head']);
      }
    }
  });

  it('a normal kamikaze finisher tears its charge: only the normal kill drop, no blast', () => {
    const w = mkWorld(), p = w.player;
    const e = spawnAt(w, 'kamikaze', 20);
    const p0 = pools(p);
    addPosture(w, e, e.postureMax, null); startFinisher(w, e); tear(w, e);
    expect(e.alive).toBe(false);
    expect(w.takeDrop(Infinity)?.kind).toBe('enemy');
    expect(w.takeDrop(Infinity)).toBeNull();
    expect(pools(p)).toBe(p0);
  });
});

describe('determinism', () => {
  it('same seed and inputs: same world with all six kinds fighting', () => {
    const go = (): number => {
      const w = mkWorld(), p = w.player;
      p.structure = p.structureMax = 1e7;
      ENEMY_IDS.forEach((id, i) => spawnAt(w, id, 80 + i * 12, (i - 3) * 20, i === 1 ? { elite: true, affixes: ['accelerated'] } : {}));
      for (let i = 0; i < 60 * 15; i++) w.step(STEP, i % 40 === 0 ? { ...emptyIntent(), attack: true, attackP: true } : emptyIntent());
      return worldHash(w);
    };
    expect(go()).toBe(go());
  });
});

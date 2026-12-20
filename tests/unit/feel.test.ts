/**
 * Feel core of phase 2 (design 2.1 to 2.6, 10): charge, charged shots, perfect dodge, reflection, parry, posture,
 * stagger, finisher priority, tear drops, elite parts bar, chain versus shots, determinism.
 */
import { describe, expect, it } from 'vitest';
import { mkWorld, run, STEP } from './helpers';
import { emptyIntent } from '../../src/core/intent';
import { gainCharge, swingCharge, tickCharge, CS_MELEE } from '../../src/core/combat/charge';
import { fireShot } from '../../src/core/combat/gun';
import { perfectDodge } from '../../src/core/combat/dodge';
import { parryable, reflectArc } from '../../src/core/combat/counter';
import { addPosture, finishable } from '../../src/core/combat/posture';
import { startFinisher, tear } from '../../src/core/combat/finisher';
import { assistTarget } from '../../src/core/combat/aim';
import { enemyAt } from '../../src/core/actors';
import { worldHash, type World } from '../../src/core/world';
import { ACTOR_NONE, HF } from '../../src/core/types';
import {
  CHARGE_GAIN, CHARGE_OVERFLOW_DECAY, FINISHER_T, PERFECT_CHARGE_FILL, PERFECT_CHARGE_ICD, PERFECT_CHARGE_INSIDE_ICD,
  POSTURE_GROWTH, STAGGER_T, TEAR_DMG, SHADE_PERFECT_CHARGE_MUL,
} from '../../src/data/balance';

function ahead(w: World, id: string, dist = 22, o: { elite?: boolean } = {}) {
  const p = w.player;
  p.aim = 0; p.face = 0;
  const e = w.spawnEnemy(id, p.x + dist, p.y, { spawnT: 0, ...o })!;
  return e;
}
/** Steps with the given intent; the press edge only in the first step */
function press(w: World, n: number, held = true): void {
  for (let k = 0; k < n; k++) {
    const i = emptyIntent();
    i.attack = held; i.attackP = k === 0;
    i.point = true; i.px = w.player.x + 40; i.py = w.player.y;
    w.step(STEP, i);
  }
}

describe('Ladung', () => {
  it('Kettentreffer: erster Gegner chainFirst, weitere chainExtra, Deckel je Hieb', () => {
    const w = mkWorld(), p = w.player;
    p.charge = 0; p.swingGain = 0;
    swingCharge(w, 'attack', 1);
    expect(p.charge).toBeCloseTo(CHARGE_GAIN.chainFirst * p.stats.chargeGain);
    swingCharge(w, 'attack', 10);
    expect(p.charge).toBeCloseTo(CHARGE_GAIN.chainSwingMax * p.stats.chargeGain);
    p.swingGain = 0; p.charge = 0;
    swingCharge(w, 'heavy', 3);
    expect(p.charge).toBeCloseTo(CHARGE_GAIN.heavy * p.stats.chargeGain);
  });
  it('gainCharge schiebt nie ueber das Maximum', () => {
    const w = mkWorld(), p = w.player;
    p.charge = p.stats.chargeMax - 1;
    gainCharge(w, 50, CS_MELEE);
    expect(p.charge).toBe(p.stats.chargeMax);
    expect(gainCharge(w, 50, CS_MELEE)).toBe(0);
  });
  it('starke Kugel kostet Ladung, Schaden und Haltung nach den Daten der Waffe; bei 0 normaler Schuss', () => {
    const w = mkWorld(), p = w.player, g = p.kit.gun!;
    p.aim = 0;
    p.charge = p.stats.chargeMax;
    const cost = g.def.chargeCost * p.stats.chargeCost;
    expect(fireShot(w)).toBe(true);
    expect(p.charge).toBeCloseTo(p.stats.chargeMax - cost);
    const q = w.projs.find((x) => x.alive && x.kind === 'charged')!;
    expect(q).toBeTruthy();
    expect(q.dmg).toBeCloseTo(g.dmg * g.def.chargedMul);
    expect(q.posture).toBeCloseTo(g.posture * g.def.chargedPosture);
    expect(q.flags & HF.CHARGED).toBeTruthy();
    p.charge = 0;
    expect(fireShot(w)).toBe(false);
    const n = w.projs.filter((x) => x.alive && x.kind === 'shot');
    expect(n.length).toBeGreaterThan(0);
    expect(n[0].dmg).toBeCloseTo(g.dmg);
    expect(p.charge).toBe(0);
  });
  it('autoCharged aus: Schuesse kosten nie Ladung', () => {
    const w = mkWorld({ autoCharged: false }), p = w.player;
    p.charge = p.stats.chargeMax;
    expect(fireShot(w)).toBe(false);
    expect(p.charge).toBe(p.stats.chargeMax);
  });
});

describe('Perfekt-Ausweichen', () => {
  it('fuellt auf FILL x Maximum x perfectChargeMul, Ueberlauf zerfaellt, interne Abklingzeit', () => {
    const w = mkWorld(), p = w.player, max = p.stats.chargeMax;
    p.charge = 0;
    perfectDodge(w, ACTOR_NONE);
    expect(p.charge).toBeCloseTo(max * SHADE_PERFECT_CHARGE_MUL * PERFECT_CHARGE_FILL);
    expect(p.freeRanged).toBe(true);
    // overflow above max (e.g. from stacked gains) decays
    p.charge = max * SHADE_PERFECT_CHARGE_MUL;
    tickCharge(w, 1);
    expect(p.charge).toBeCloseTo(max * SHADE_PERFECT_CHARGE_MUL - CHARGE_OVERFLOW_DECAY);
    tickCharge(w, 100);
    expect(p.charge).toBe(max);
    // inside the ICD: only a flat gain
    p.charge = 0; p.perfectLock = 0; p.dashes++;
    perfectDodge(w, ACTOR_NONE);
    expect(p.perfects).toBe(2);
    expect(p.charge).toBeCloseTo(PERFECT_CHARGE_INSIDE_ICD * p.stats.chargeGain);
    // after the ICD: full again
    w.time += PERFECT_CHARGE_ICD + 0.1; p.charge = 0; p.perfectLock = 0; p.dashes++;
    perfectDodge(w, ACTOR_NONE);
    expect(p.charge).toBeCloseTo(max * SHADE_PERFECT_CHARGE_MUL * PERFECT_CHARGE_FILL);
  });
  it('nur angekuendigte Angriffe loesen es aus', () => {
    const w = mkWorld();
    run(w, 60);
    const p = w.player;
    run(w, 1, { dash: true, mx: 1 });
    expect(p.state).toBe('dash');
    w.hitPlayer(20, p.x + 10, p.y, -1, 'melee', 0);
    expect(p.perfects).toBe(0);
    w.hitPlayer(20, p.x + 10, p.y, -1, 'melee', HF.TELE);
    expect(p.perfects).toBe(1);
  });
});

describe('Konter', () => {
  it('Reflexion dreht Geschosse um und zielt auf den Schuetzen, solange idx und gen passen', () => {
    const w = mkWorld(), p = w.player;
    const g = w.spawnEnemy('gunner', p.x + 120, p.y, { spawnT: 0 })!;
    p.face = 0;
    const q = w.proj('bolt', p.x + 12, p.y, -160, 0, 6, 0, 2, 3)!;
    q.owner = g.ref;
    expect(reflectArc(w, 24, Math.PI / 3, false)).toBe(1);
    expect(q.team).toBe(1);
    expect(q.kind).toBe('reflect');
    expect(q.home).toBe(g.ref);
    expect(q.vx).toBeGreaterThan(0);
    expect(p.reflects).toBe(1);
    // the shooter is gone: no homing on a reused slot
    g.alive = false;
    const q2 = w.proj('bolt', p.x + 12, p.y, -160, 0, 6, 0, 2, 3)!;
    q2.owner = g.ref;
    expect(reflectArc(w, 24, Math.PI / 3, false)).toBe(1);
    expect(q2.home).toBe(ACTOR_NONE);
    // behind the player: not reflected
    const q3 = w.proj('bolt', p.x - 12, p.y, 160, 0, 6, 0, 2, 3)!;
    expect(reflectArc(w, 24, Math.PI / 3, false)).toBe(0);
    expect(q3.team).toBe(0);
  });
  it('Parade im letzten Teil der Nahkampf-Ausholphase bricht den Angriff ab und gibt dreifache Haltung', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    const e = ahead(w, 'slasher', 16);
    e.structure = e.structureMax = 1e6;
    e.postureMax = e.postureBase = 1e6;
    const windup = e.attacks[0].windup;
    let i = 0;
    const set = () => { e.state = 'windup'; e.wind = windup; e.st = windup - 0.1; e.bossAtk = 0; e.atk = 0; e.atkCd = 9; };
    set();
    expect(parryable(w, e)).toBe(true);
    const i0 = emptyIntent(); i0.attack = true; i0.attackP = true; i0.point = true; i0.px = p.x + 40; i0.py = p.y;
    for (; i < 40 && p.parries === 0; i++) {
      set();
      const it = { ...i0, attackP: i === 0 };
      w.step(STEP, it);
    }
    expect(p.parries).toBe(1);
    expect(e.state).toBe('recover');
    expect(e.posture).toBeGreaterThan(0);
  });
  it('unblockbare Angriffe lassen sich nicht parieren', () => {
    const w = mkWorld();
    const e = ahead(w, 'slasher', 16);
    const at = e.attacks[0] as { unblockable?: boolean };
    e.state = 'windup'; e.wind = e.attacks[0].windup; e.st = e.wind - 0.1;
    expect(parryable(w, e)).toBe(true);
    at.unblockable = true;
    try { expect(parryable(w, e)).toBe(false); } finally { delete at.unblockable; }
  });
});

describe('Haltung und Taumel', () => {
  it('volle Haltung laesst taumeln, das Maximum waechst, nur taumelnde sind abreissbar', () => {
    const w = mkWorld();
    const e = ahead(w, 'slasher', 40);
    const max0 = e.postureMax;
    expect(max0).toBeGreaterThan(0);
    expect(finishable(e)).toBe(false);
    expect(addPosture(w, e, max0 * 0.5, null)).toBe(0);
    expect(finishable(e)).toBe(false);
    expect(addPosture(w, e, max0, null)).toBe(1);
    expect(e.staggerT).toBe(STAGGER_T);
    expect(e.posture).toBe(0);
    expect(e.postureMax).toBeCloseTo(e.postureBase * (1 + POSTURE_GROWTH));
    expect(finishable(e)).toBe(true);
    // while staggered no further posture
    expect(addPosture(w, e, 1e6, null)).toBe(0);
  });
  it('Haltung baut sich ohne neuen Treffer wieder ab', () => {
    const w = mkWorld();
    const e = ahead(w, 'slasher', 120);
    addPosture(w, e, e.postureMax * 0.6, null);
    const v = e.posture;
    run(w, 60 * 4);
    expect(e.posture).toBeLessThan(v);
  });
});

describe('Abriss-Finisher', () => {
  it('Hauen ohne Taumel ergibt 0 Finisher (mash = 0 finishers)', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    const e = ahead(w, 'slasher', 18);
    e.postureMax = e.postureBase = 1e9;
    for (let k = 0; k < 60 * 12 && e.alive; k++) {
      const i = emptyIntent(); i.attack = k % 6 < 2; i.attackP = k % 6 === 0; i.point = true; i.px = e.x; i.py = e.y;
      w.step(STEP, i);
    }
    expect(e.alive).toBe(false);
    expect(p.finishers).toBe(0);
    expect(w.takeDrop(Infinity)?.kind).toBe('enemy');
  });
  it('ein taumelnder Gegner, der nicht das Ziel ist, stiehlt den Druck nicht', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    const back = w.spawnEnemy('slasher', p.x - 20, p.y, { spawnT: 0 })!;
    addPosture(w, back, back.postureMax, null);
    expect(finishable(back)).toBe(true);
    press(w, 2, false);
    expect(p.state).not.toBe('finisher');
    expect(p.finishers).toBe(0);
  });
  it('Finisher auf einen Gegner ohne Abriss (kill) gibt die normale Abschuss-Beute', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    const e = ahead(w, 'ram_drone', 20);
    addPosture(w, e, e.postureMax, null);
    press(w, 1, false);
    expect(p.state).toBe('finisher');
    run(w, Math.ceil(FINISHER_T / STEP) + 30);
    expect(e.alive).toBe(false);
    const d = w.takeDrop(Infinity);
    expect(d?.kind).toBe('enemy');
  });
  it('Finisher geht auch mit Zielhilfe 0 (assist slider off)', () => {
    const w = mkWorld({ assist: 0 }), p = w.player;
    run(w, 30);
    const e = ahead(w, 'slasher', 20);
    addPosture(w, e, e.postureMax, null);
    press(w, 1, false);
    expect(p.state).toBe('finisher');
  });
  it('Druck auf den taumelnden Zielgegner: Finisher, das getragene Teil faellt immer', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    const e = ahead(w, 'slasher', 20);
    expect(e.gear.length).toBeGreaterThan(0);
    const worn = e.gear[0];
    addPosture(w, e, e.postureMax, null);
    press(w, 1, false);
    expect(p.state).toBe('finisher');
    run(w, Math.ceil(FINISHER_T / STEP) + 30);
    expect(p.finishers).toBe(1);
    expect(e.alive).toBe(false);
    const d = w.takeDrop(Infinity)!;
    expect(d.kind).toBe('tear');
    expect(d.gear[d.gearIdx].base).toBe(worn.base);
    expect(d.gear[d.gearIdx].maker).toBe(worn.maker);
    expect(d.minRarity).toBe(worn.rarity);
    expect(w.takeDrop(Infinity)).toBeNull();
  });
  it('Elite: drei Teile, je TEAR_DMG der Struktur, mindestens selten, der dritte Abriss toetet', () => {
    const w = mkWorld();
    const e = ahead(w, 'gunner', 20, { elite: true });
    expect(e.elite).toBe(true);
    expect(e.prof.parts?.length).toBe(3);
    // structure only, so the tear damage is visible on it
    e.shield = 0; e.armor = 0;
    const s0 = e.structure;
    addPosture(w, e, e.postureMax, null);
    startFinisher(w, e);
    tear(w, e);
    expect(e.alive).toBe(true);
    expect(e.tears).toBe(1);
    expect(e.partMask & 1).toBe(1);
    expect(e.structure).toBeCloseTo(s0 - TEAR_DMG * e.structureMax, 0);
    expect(e.staggerT).toBe(0);
    expect(e.disabled).not.toBe(0); // weapon arm: shot attacks gone
    const d1 = w.takeDrop(Infinity)!;
    expect(d1.kind).toBe('tear');
    expect(['rare', 'legendary', 'signature', 'set', 'ancient']).toContain(d1.minRarity);
    expect(d1.gear[d1.gearIdx].base).toBe(e.gear[0].base);
    tear(w, e);
    expect(e.partMask & 2).toBe(2);
    expect(w.takeDrop(Infinity)?.gearIdx).toBe(1);
    tear(w, e);
    expect(e.alive).toBe(false);
    expect(e.partMask & 4).toBe(4);
    expect(w.takeDrop(Infinity)?.gearIdx).toBe(2);
    expect(w.takeDrop(Infinity)).toBeNull(); // the finisher kill adds no chance drop
  });
});

describe('Fernkampf-Kanal', () => {
  it('ein Schuss setzt die Kette nicht zurueck', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    const e = ahead(w, 'slasher', 18);
    e.structure = e.structureMax = 1e6; e.postureMax = e.postureBase = 1e9;
    press(w, 1, false);
    expect(p.state).toBe('attack');
    expect(p.chainIdx).toBe(0);
    const shots = p.shots;
    for (let k = 0; k < 8; k++) { const i = emptyIntent(); i.fire = true; i.point = true; i.px = e.x; i.py = e.y; w.step(STEP, i); }
    expect(p.shots).toBeGreaterThan(shots);
    expect(p.chainIdx).toBe(0);
    expect(p.state).toBe('attack');
    const combo = p.combo;
    expect(combo).toBeGreaterThan(0);
  });
  it('Zielhilfe ist eine reine Funktion des Kegels', () => {
    const w = mkWorld(), p = w.player;
    const e = w.spawnEnemy('slasher', p.x + 60, p.y + 10, { spawnT: 0 })!;
    w.step(STEP, emptyIntent());
    expect(enemyAt(w, assistTarget(w, p.x, p.y, 0, 0.4, 200))).toBe(e);
    expect(assistTarget(w, p.x, p.y, Math.PI, 0.4, 200)).toBe(ACTOR_NONE);
    expect(assistTarget(w, p.x, p.y, 0, 0.4, 30)).toBe(ACTOR_NONE);
  });
});

describe('Determinismus', () => {
  it('gleicher Seed und gleiche Eingaben ergeben denselben Hash', () => {
    const play = (): number => {
      const w = mkWorld({ seed: 7 });
      const p = w.player;
      for (let k = 0; k < 4; k++) w.spawnEnemy(k % 2 ? 'gunner' : 'slasher', p.x + 60 + k * 20, p.y + (k - 2) * 25, { spawnT: 0 });
      for (let k = 0; k < 60 * 8; k++) {
        const i = emptyIntent();
        i.mx = Math.sin(k * 0.05); i.my = Math.cos(k * 0.03);
        i.attack = k % 20 < 4; i.attackP = k % 20 === 0; i.fire = k % 50 > 30; i.dash = k % 97 === 0;
        i.point = true; i.px = p.x + 50; i.py = p.y;
        w.step(STEP, i);
      }
      return worldHash(w);
    };
    expect(play()).toBe(play());
  });
});

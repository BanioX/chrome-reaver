/** Düsenflug (E-078): Ausweichen halten = schweben und lenken, Schubstrahl je Düsenart, mit Aufschlag landen */
import { describe, expect, it } from 'vitest';
import { mkWorld, run, STEP } from './helpers';
import { emptyIntent, type Intent } from '../../src/core/intent';
import { TILE, T_FREE, T_LOW, T_WALL } from '../../src/core/level';
import { JET } from '../../src/data/balance';
import { JETS, JET_KINDS, jetKindOf, type JetKind } from '../../src/data/jets';
import { addPosture } from '../../src/core/combat/posture';
import { startFinisher, tear } from '../../src/core/combat/finisher';
import { STATUS_IDS } from '../../src/core/types';
import type { World } from '../../src/core/world';

/** Freies Feld 28 x 9 Kacheln, Figur am linken Rand mittig, keine Gegner */
function field(kind: JetKind = 'thermal'): World {
  const w = mkWorld(), p = w.player, lv = w.level;
  const cx = Math.floor(lv.cols / 2) - 14, cy = Math.floor(lv.rows / 2) - 4;
  lv.fillT(cx, cy, cx + 27, cy + 8, T_FREE);
  for (const e of w.enemies) e.alive = false;
  p.x = (cx + 1.5) * TILE; p.y = (cy + 4.5) * TILE; p.vx = p.vy = 0;
  p.jetKind = JET_KINDS.indexOf(kind);
  return w;
}
const col = (w: World, dx: number): number => Math.floor(w.player.x / TILE) + dx;
/** n Schritte; dash nur im ersten Schritt als Flanke */
function hold(w: World, n: number, mod: Partial<Intent> = {}): void {
  for (let k = 0; k < n; k++) w.step(STEP, { ...emptyIntent(), ...mod, dash: k === 0 && !!mod.dash, attackP: k === 0 && !!mod.attackP });
}
const frames = (s: number): number => Math.ceil(s / STEP);
/** abheben (ohne Dash-Ladung, damit der Start nicht wandert) */
function liftOff(w: World, mod: Partial<Intent> = {}): void {
  w.player.dashCharges = 0;
  hold(w, frames(JET.holdT + JET.rise) + 2, { dash: true, dashHeld: true, ...mod });
}
const flightS = JET.fuel / JET.drain;

describe('Düsenflug', () => {
  it('Tippen weicht aus, ohne abzuheben', () => {
    const w = field();
    hold(w, 6, { dash: true, dashHeld: true, mx: 1 });
    expect(w.player.state).toBe('dash');
    hold(w, 60);
    expect(w.player.jets).toBe(0);
    expect(w.player.z).toBe(0);
    expect(w.player.jet).toBe(JET.fuel);
  });

  it('Halten hebt ab und schwebt, solange gehalten; Loslassen landet', () => {
    const w = field(), p = w.player;
    hold(w, frames(JET.holdT) + 2, { dash: true, dashHeld: true, mx: 1 });
    expect(p.state).toBe('jet');
    hold(w, frames(JET.rise) + 2, { dashHeld: true });
    expect(p.z).toBe(JET.h);
    hold(w, 60, { dashHeld: true });
    expect(p.state).toBe('jet');
    expect(p.z).toBe(JET.h);
    expect(p.jet).toBeLessThan(JET.fuel - JET.drain * 0.9);
    hold(w, 30);
    expect(p.state).toBe('move');
    expect(p.z).toBe(0);
    expect(p.jets).toBe(1);
  });

  it('der Balken trägt rund 2 bis 3 s, dann sinkt Null von selbst', () => {
    const w = field(), p = w.player;
    liftOff(w);
    expect(flightS).toBeGreaterThanOrEqual(2); expect(flightS).toBeLessThanOrEqual(3);
    hold(w, frames(flightS - 0.6), { dashHeld: true });
    expect(p.state).toBe('jet');
    hold(w, frames(1), { dashHeld: true });
    expect(p.state).toBe('move');
    expect(p.jets).toBe(1); // one start per hold
  });

  it('frei lenken: der Stick dreht den Flug', () => {
    const w = field(), p = w.player;
    liftOff(w, { mx: 1 });
    const y0 = p.y;
    hold(w, 40, { dashHeld: true, my: 1 });
    expect(p.y - y0).toBeGreaterThan(30);
  });

  it('fliegt über eine Kistenreihe, eine Wand hält auf', () => {
    const a = field(), c = col(a, 3);
    a.level.fillT(c, 0, c, a.level.rows - 1, T_LOW);
    run(a, 90, { mx: 1 });
    expect(a.player.x).toBeLessThan(c * TILE);
    const b = field(), cb = col(b, 3);
    b.level.fillT(cb, 0, cb, b.level.rows - 1, T_LOW);
    liftOff(b, { mx: 1 });
    hold(b, 60, { dashHeld: true, mx: 1 });
    hold(b, 30);
    expect(b.player.state).toBe('move');
    expect(b.player.x).toBeGreaterThan((cb + 1) * TILE);
    const d = field(), cd = col(d, 3);
    d.level.fillT(cd, 0, cd, d.level.rows - 1, T_WALL);
    liftOff(d, { mx: 1 });
    hold(d, 60, { dashHeld: true, mx: 1 });
    expect(d.player.x).toBeLessThan(cd * TILE);
  });

  it('Hieb in der Luft: Null bleibt in der Höhe und fliegt weiter', () => {
    const w = field(), p = w.player;
    liftOff(w);
    hold(w, 3, { dashHeld: true, attackP: true });
    expect(p.state).toBe('airAttack');
    hold(w, 50, { dashHeld: true });
    expect(p.state).toBe('jet');
    expect(p.z).toBe(JET.h);
  });

  it('Feuerstrahl: Gegner unter Null brennen; Landung trifft', () => {
    const w = field('thermal'), p = w.player;
    liftOff(w);
    const e = w.spawnEnemy('dummy', p.x, p.y + 4, { spawnT: 0 })!;
    hold(w, 60, { dashHeld: true });
    expect(e.stN[STATUS_IDS.indexOf('burn')]).toBeGreaterThan(0);
    const hp0 = e.hp, post0 = e.posture;
    hold(w, 30);
    expect(p.state).toBe('move');
    expect(e.hp < hp0 || e.posture > post0).toBe(true);
  });

  it('Elektro: Blitzbögen schocken, höchstens 3 je Sekunde', () => {
    const w = field('electric'), p = w.player;
    liftOff(w);
    const e = w.spawnEnemy('dummy', p.x + 40, p.y, { spawnT: 0 })!;
    const a0 = p.jetArcs;
    hold(w, 60, { dashHeld: true });
    expect(e.stN[STATUS_IDS.indexOf('shock')]).toBeGreaterThan(0);
    expect(p.jetArcs - a0).toBeGreaterThan(0);
    expect(p.jetArcs - a0).toBeLessThanOrEqual(3);
    expect(JETS.electric.tick).toBeGreaterThanOrEqual(1 / 3);
  });

  it('Kinetisch: der Strahl stösst Gegner weg', () => {
    const w = field('kinetic'), p = w.player;
    liftOff(w);
    const e = w.spawnEnemy('dummy', p.x + 12, p.y, { spawnT: 0 })!;
    const d0 = Math.hypot(e.x - p.x, e.y - p.y);
    hold(w, 40, { dashHeld: true });
    expect(Math.hypot(e.x - p.x, e.y - p.y)).toBeGreaterThan(d0 + 10);
  });

  it('leerer Balken: kein Flug; er füllt sich von selbst, jeder Abriss füllt ihn ganz', () => {
    const w = field(), p = w.player;
    p.jet = 0;
    hold(w, frames(JET.holdT) + 4, { dash: true, dashHeld: true, mx: 1 });
    expect(p.jets).toBe(0);
    hold(w, 60);
    expect(p.jet).toBeGreaterThan(JET.regen * 0.9);
    p.jet = 0;
    const e = w.spawnEnemy('dummy', p.x + 20, p.y, { spawnT: 0 })!;
    addPosture(w, e, e.postureMax, null); startFinisher(w, e); tear(w, e);
    expect(p.jet).toBe(JET.fuel);
  });

  it('Leitsatz: wer einem Gegner den Rücken abreisst, bekommt seine Düsenart', () => {
    const w = field('thermal'), p = w.player;
    const e = w.spawnEnemy('gunner', p.x + 24, p.y, { spawnT: 0, elite: true })!;
    const back = e.gear.find((g) => g.base.endsWith('_back'))!;
    expect(back).toBeTruthy();
    for (let k = 0; k < 2; k++) { addPosture(w, e, e.postureMax, null); startFinisher(w, e); tear(w, e); } // weapon, back
    expect(JET_KINDS[p.jetKindTorn]).toBe(jetKindOf(back.maker));
  });

  it('Bauwert jetPower verlängert den Flug', () => {
    const air = (k: number): number => {
      const w = field(), p = w.player;
      p.stats.jetPower = k;
      liftOff(w);
      let n = 0;
      while (p.state === 'jet' && n < 600) { hold(w, 1, { dashHeld: true }); n++; }
      return n;
    };
    expect(air(1.5)).toBeGreaterThan(air(1) * 1.3);
  });
});

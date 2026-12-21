/** Düsensprung (E-078): Ausweichen halten = abheben, über Kisten fliegen, mit Wucht landen */
import { describe, expect, it } from 'vitest';
import { mkWorld, run, STEP } from './helpers';
import { emptyIntent, type Intent } from '../../src/core/intent';
import { TILE, T_FREE, T_LOW, T_WALL } from '../../src/core/level';
import { JET } from '../../src/data/balance';
import { addPosture } from '../../src/core/combat/posture';
import { startFinisher, tear } from '../../src/core/combat/finisher';
import type { World } from '../../src/core/world';

/** Freies Feld 28 x 7 Kacheln um die Spielerfigur, Figur am linken Rand mittig */
function field(): World {
  const w = mkWorld(), p = w.player, lv = w.level;
  const cx = Math.floor(lv.cols / 2) - 14, cy = Math.floor(lv.rows / 2) - 3;
  lv.fillT(cx, cy, cx + 27, cy + 6, T_FREE);
  for (const e of w.enemies) e.alive = false;
  p.x = (cx + 1.5) * TILE; p.y = (cy + 3.5) * TILE; p.vx = p.vy = 0;
  return w;
}
const col = (w: World, dx: number): number => Math.floor(w.player.x / TILE) + dx;
/** n Schritte; dash nur im ersten Schritt als Flanke, dashHeld durchgehend */
function hold(w: World, n: number, mod: Partial<Intent> = {}): void {
  for (let k = 0; k < n; k++) w.step(STEP, { ...emptyIntent(), ...mod, dash: k === 0 && !!mod.dash });
}
const frames = (s: number): number => Math.ceil(s / STEP);

describe('Düsensprung', () => {
  it('Tippen weicht aus, ohne abzuheben', () => {
    const w = field();
    hold(w, 6, { dash: true, dashHeld: true, mx: 1 });
    expect(w.player.state).toBe('dash');
    hold(w, 60, { mx: 0 });
    expect(w.player.jets).toBe(0);
    expect(w.player.z).toBe(0);
    expect(w.player.jet).toBe(JET.fuel);
  });

  it('Halten hebt ab: Zustand jet, Höhe über Bodenangriffen, Balken sinkt um die Kosten', () => {
    const w = field(), p = w.player;
    hold(w, frames(JET.holdT) + 2, { dash: true, dashHeld: true, mx: 1 });
    expect(p.state).toBe('jet');
    expect(p.jets).toBe(1);
    expect(p.jet).toBeLessThan(JET.fuel - JET.cost + 1);
    // mid-flight: higher than ground attacks reach (p.z < 16 / 20 in ai.ts, primitives.ts)
    hold(w, frames(JET.t / 2) - 2, { dashHeld: true, mx: 1 });
    expect(p.z).toBeGreaterThan(20);
    // one jump per hold
    hold(w, frames(JET.t), { dashHeld: true, mx: 1 });
    expect(p.jets).toBe(1);
  });

  it('ohne Dash-Ladung zündet Halten direkt', () => {
    const w = field(), p = w.player;
    p.dashCharges = 0;
    hold(w, frames(JET.holdT) + 2, { dash: true, dashHeld: true, mx: 1 });
    expect(p.state).toBe('jet');
  });

  it('fliegt über eine Kistenreihe, eine Wand hält auf', () => {
    // walking: the crate stops Null
    const a = field(), x0 = a.player.x, c = col(a, 3);
    a.level.fillT(c, 0, c, a.level.rows - 1, T_LOW);
    run(a, 90, { mx: 1 });
    expect(a.player.x).toBeLessThan(c * TILE);
    // jet: over the crate, landing behind it
    const b = field(), cb = col(b, 3);
    b.level.fillT(cb, 0, cb, b.level.rows - 1, T_LOW);
    hold(b, frames(JET.holdT + JET.t) + 10, { dash: true, dashHeld: true, mx: 1 });
    expect(b.player.state).toBe('move');
    expect(b.player.z).toBe(0);
    expect(b.player.x).toBeGreaterThan((cb + 1) * TILE);
    expect(b.player.x - x0).toBeGreaterThan(JET.dist * 0.8);
    // a high wall stays a wall
    const d = field(), cd = col(d, 3);
    d.level.fillT(cd, 0, cd, d.level.rows - 1, T_WALL);
    hold(d, frames(JET.holdT + JET.t) + 10, { dash: true, dashHeld: true, mx: 1 });
    expect(d.player.x).toBeLessThan(cd * TILE);
  });

  it('Landung: Wucht-Aufschlag lässt Gegner in der Nähe taumeln', () => {
    const w = field(), p = w.player;
    hold(w, frames(JET.holdT) + 1, { dash: true, dashHeld: true, mx: 1 });
    expect(p.state).toBe('jet');
    // put a target on the landing spot
    const lx = p.x + (JET.dist - (p.x - p.jetSx)), e = w.spawnEnemy('dummy', lx + 10, p.y, { spawnT: 0 })!;
    const post0 = e.posture, hp0 = e.hp;
    hold(w, frames(JET.t) + 2, { dashHeld: true, mx: 1 });
    expect(p.state).toBe('move');
    expect(e.posture > post0 || e.hp < hp0).toBe(true);
  });

  it('leerer Balken: kein Sprung; er füllt sich von selbst, jeder Abriss füllt ihn ganz', () => {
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

  it('Bauwert jetPower streckt die Weite', () => {
    const fly = (k: number): number => {
      const w = field(), p = w.player;
      p.stats.jetPower = k;
      p.dashCharges = 0;
      hold(w, frames(JET.holdT) + 1, { dash: true, dashHeld: true, mx: 1 });
      expect(p.state).toBe('jet');
      const x0 = p.x;
      for (let n = 0; n < 200 && p.state === 'jet'; n++) hold(w, 1, { dashHeld: true });
      return p.x - x0;
    };
    expect(fly(1.4)).toBeGreaterThan(fly(1) + JET.dist * 0.3);
  });
});

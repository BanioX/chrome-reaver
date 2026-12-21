/**
 * Teil 2.4 «Einfache Steuerung»: Zielen von Hand (Feuer in Blick- oder Zugrichtung, kleine Zielhilfe), Abriss-Wahl
 * (genau das gewählte Teil geht ab), Wegsuche über das Flow-Field (kürzester Weg um ein Hindernis), neue Einstellungen.
 */
import { describe, expect, it } from 'vitest';
import { mkWorld, run } from './helpers';
import { startFinisher, tearChoices } from '../../src/core/combat/finisher';
import { FlowField, FAR, exitGoals } from '../../src/core/nav';
import { Level, TILE, T_WALL } from '../../src/core/level';
import { generateRoom, setDoor, type ExitSpec } from '../../src/core/roomgen';
import { PARTS } from '../../src/data/enemies';
import { TEAR_PICK } from '../../src/data/balance';
import { ACTOR_PLAYER } from '../../src/core/types';
import type { World } from '../../src/core/world';

/** direction of the newest player shot (rad) */
function shotDir(w: World): number | null {
  let best = null as null | { a: number; life: number };
  for (const q of w.projs) if (q.alive && q.owner === ACTOR_PLAYER && (!best || q.life > best.life)) best = { a: Math.atan2(q.vy, q.vx), life: q.life };
  return best ? best.a : null;
}
const near = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe('Zielen von Hand (Teil 2.4)', () => {
  function setup(enemyAng: number | null, autoTarget = false): World {
    const w = mkWorld();
    run(w, 5);
    w.autoTarget = autoTarget;
    const p = w.player;
    p.aim = p.face = 0;
    if (enemyAng !== null) w.spawnEnemy('dummy', p.x + Math.cos(enemyAng) * 110, p.y + Math.sin(enemyAng) * 110, { spawnT: 0 });
    return w;
  }
  it('Feuer ohne Ziehen schiesst in Blickrichtung, auch wenn ein Gegner 30 Grad daneben steht', () => {
    const w = setup(0.52);
    run(w, 1, { fire: true, fireP: true });
    const a = shotDir(w);
    expect(a).not.toBeNull();
    expect(near(a!, 0)).toBeLessThan(0.12);
  });
  it('Feuer mit Ziehen schiesst in Zugrichtung (zweiter Stick)', () => {
    const w = setup(null);
    run(w, 1, { fire: true, fireP: true, ax: 0, ay: -1 });
    const a = shotDir(w);
    expect(near(a!, -Math.PI / 2)).toBeLessThan(0.12);
  });
  it('die kleine Zielhilfe zieht höchstens etwa 10 Grad', () => {
    const w = setup(0.12);
    run(w, 1, { fire: true, fireP: true });
    // pulled onto the enemy 7 degrees off
    expect(near(w.player.aim, 0.12)).toBeLessThan(0.02);
    const w2 = setup(0.3);
    run(w2, 1, { fire: true, fireP: true });
    // 17 degrees off: no pull
    expect(near(w2.player.aim, 0)).toBeLessThan(0.02);
  });
  it('mit Auto-Hilfsziel (Einstellung) rastet der Schuss weiter auf das Ziel ein', () => {
    const w = setup(0.3, true);
    run(w, 1, { fire: true, fireP: true });
    expect(near(w.player.aim, 0.3)).toBeLessThan(0.02);
  });
});

describe('Abriss-Wahl (Teil 2.4)', () => {
  function staggered(elite = false): { w: World; e: NonNullable<ReturnType<World['spawnEnemy']>> } {
    const w = mkWorld();
    run(w, 5);
    w.tearPick = true;
    const p = w.player;
    const e = w.spawnEnemy('slasher', p.x + 24, p.y, { spawnT: 0, elite })!;
    e.staggerT = 3; e.posture = e.postureMax; e.shield = 0; e.armor = 0;
    return { w, e };
  }
  /** drop requests of kind 'tear' after the finisher: the worn slot of each */
  function tornSlots(w: World, e: { prof: { wears: readonly { slot: string }[] } }): string[] {
    const out: string[] = [];
    for (let d = w.takeDrop(Infinity); d; d = w.takeDrop(Infinity)) if (d.kind === 'tear' && d.gearIdx >= 0) out.push(e.prof.wears[d.gearIdx]?.slot ?? '?');
    return out;
  }
  it('bietet die getragenen Teile an (höchstens drei), nicht bei Bossen', () => {
    const { e } = staggered();
    const out: number[] = [];
    expect(tearChoices(e, out).map((k) => e.prof.parts![k])).toEqual(['weapon_r', 'torso', 'head']);
    expect(out.length).toBeLessThanOrEqual(TEAR_PICK.max);
  });
  it('das gewählte Teil geht ab und kein anderes (normaler Gegner)', () => {
    const { w, e } = staggered();
    startFinisher(w, e);
    expect(w.player.pickOn).toBe(true);
    // the tear waits while the choice runs
    run(w, 30);
    expect(e.alive).toBe(true);
    expect(e.partMask).toBe(0);
    run(w, 1, { pick: 2 });
    run(w, 90);
    expect(e.partMask).toBe(PARTS.head.bit);
    expect(tornSlots(w, e)).toEqual(['head']);
  });
  it('Wahl per Stick und Taste: Markierung weiter, Druck reisst ab (Elite: genau dieses Teil, die anderen bleiben)', () => {
    const { w, e } = staggered(true);
    startFinisher(w, e);
    expect(w.player.pickParts.length).toBe(3);
    run(w, 1, { pickMove: 1 });
    expect(w.player.pickSel).toBe(1);
    run(w, 1, { attack: true, attackP: true });
    run(w, 120);
    expect(e.partMask).toBe(PARTS.torso.bit);
    expect(tornSlots(w, e)).toEqual(['torso']);
    expect(e.alive).toBe(true);
  });
  it('ohne Wahl nimmt das Spiel nach etwa 2 s das erste Teil', () => {
    const { w, e } = staggered();
    startFinisher(w, e);
    run(w, Math.round(TEAR_PICK.t * 60) - 6);
    expect(e.partMask).toBe(0);
    run(w, 60);
    expect(e.partMask).toBe(PARTS.weapon_r.bit);
  });
  it('ohne tearPick (Bot, Simulation) reisst der Finisher sofort das erste Teil ab', () => {
    const { w, e } = staggered();
    w.tearPick = false;
    startFinisher(w, e);
    expect(w.player.pickOn).toBe(false);
    run(w, 40);
    expect(e.partMask).toBe(PARTS.weapon_r.bit);
  });
});

describe('Wegsuche: Flow-Field (core/nav.ts)', () => {
  /** 20 x 12 free room with walls round it and a wall in the middle from the top down to row 8 */
  function room(): Level {
    const L = new Level(20, 12);
    L.fillT(0, 0, 19, 0, T_WALL); L.fillT(0, 11, 19, 11, T_WALL); L.fillT(0, 0, 0, 11, T_WALL); L.fillT(19, 0, 19, 11, T_WALL);
    L.fillT(10, 1, 10, 8, T_WALL);
    return L;
  }
  it('der Weg um ein Hindernis ist der kürzeste (BFS-Abstand) und führt unter der Wand durch', () => {
    const L = room(), f = new FlowField();
    const goal = 2 * L.cols + 15;
    f.build(L, [goal]);
    // from (4, 2) to (15, 2): around the wall end at row 9; 4-neighbour distance = 11 + 2 * 7
    expect(f.dist(4.5 * TILE, 2.5 * TILE)).toBe(11 + 14);
    const path = f.path(L, 4.5 * TILE, 2.5 * TILE);
    expect(path[path.length - 1]).toBe(goal);
    // the path passes below the wall end (row 9 or lower at column 10)
    const at10 = path.filter((c) => c % L.cols === 10).map((c) => (c / L.cols) | 0);
    expect(Math.min(...at10)).toBeGreaterThanOrEqual(9);
    // each step goes one tile and never into a wall
    for (let k = 1; k < path.length; k++) {
      const a = path[k - 1], b = path[k];
      expect(Math.abs((a % L.cols) - (b % L.cols))).toBeLessThanOrEqual(1);
      expect(L.tiles[b]).toBe(0);
    }
    // diagonal steps through 8 neighbours: shorter than the 4-neighbour distance
    expect(path.length - 1).toBeLessThan(25);
    // the first step goes down towards the gap, not straight at the goal through the wall
    const dir = [0, 0];
    expect(f.step(L, 4.5 * TILE, 2.5 * TILE, dir)).toBe(true);
    expect(dir[1]).toBeGreaterThan(0.5);
  });
  it('unerreichbar bleibt FAR; mehrere Ziele: das nächste gewinnt', () => {
    const L = room(), f = new FlowField();
    L.fillT(10, 9, 10, 10, T_WALL);
    f.build(L, [2 * L.cols + 15]);
    expect(f.dist(4.5 * TILE, 2.5 * TILE)).toBe(FAR);
    f.build(L, [2 * L.cols + 15, 2 * L.cols + 2]);
    expect(f.dist(4.5 * TILE, 2.5 * TILE)).toBe(2);
  });
  it('die Ziele des Wegweisers sind die Kacheln der offenen Ausgangstüren', () => {
    const exits: ExitSpec[] = [1, 2].map((node) => ({ node, kind: 'fight', reward: { kind: 'credits' } }));
    const r = generateRoom('fight', 'scrapyard', 7, exits);
    const out: number[] = [];
    expect(exitGoals(r, out)).toEqual([]);
    setDoor(r, r.doors[1], true);
    expect(exitGoals(r, out).length).toBe(3);
    const f = new FlowField();
    f.build(r.level, out);
    expect(f.dist(r.level.sx, r.level.sy)).toBeLessThan(FAR);
  });
});

/**
 * The flight of the torn part and the pair separation (E-047): the part lands where the view shows it (never north
 * behind the torn enemy, never into a wall or onto the player), and the player never stands inside the target.
 */
import { describe, expect, it } from 'vitest';
import { mkWorld, run } from './helpers';
import { separate, startFinisher, tear, tearFlight } from '../../src/core/combat/finisher';
import { TEAR_FLIGHT, TEAR_LAND } from '../../src/data/balance';
import type { World } from '../../src/core/world';

const out = [0, 0];
/** world with the player at (px, py) and a staggered enemy at (ex, ey) */
function pair(ex: number, ey: number, px: number, py: number, elite = false): { w: World; e: NonNullable<ReturnType<World['spawnEnemy']>> } {
  const w = mkWorld();
  run(w, 5);
  const e = w.spawnEnemy('slasher', ex, ey, { spawnT: 0, elite })!;
  w.player.x = px; w.player.y = py;
  e.staggerT = 2; e.posture = e.postureMax;
  return { w, e };
}
/** first free point going from (x, y) along (dx, dy) until a wall: distance to the wall */
function toWall(w: World, x: number, y: number, dx: number, dy: number): number {
  const o = [0, 0];
  for (let d = 0; d < 400; d++) if (w.level.collide(x + dx * d, y + dy * d, 4, o)) return d;
  return 400;
}
const free = (w: World, x: number, y: number): boolean => !w.level.collide(x, y, 4, [0, 0]);

describe('tear flight (E-047)', () => {
  const w0 = mkWorld();
  const sx = w0.level.sx, sy = w0.level.sy;
  it('a blow to the north is bent to the side it leans to, with a pull towards the camera', () => {
    const { w, e } = pair(sx + 10, sy - 30, sx, sy);
    tearFlight(w, e, out);
    expect(Math.sin(out[0])).toBeGreaterThan(0); // south of east
    expect(Math.cos(out[0])).toBeGreaterThan(0.8); // leaning east -> east
    expect(out[1]).toBe(TEAR_LAND.dist);
    const { w: w2, e: e2 } = pair(sx - 10, sy - 30, sx, sy);
    tearFlight(w2, e2, out);
    expect(Math.cos(out[0])).toBeLessThan(-0.8);
    expect(Math.sin(out[0])).toBeGreaterThan(0);
  });
  it('a blow straight north in the open goes east (tie), and is deterministic', () => {
    const { w, e } = pair(sx, sy - 30, sx, sy);
    tearFlight(w, e, out);
    const a = out[0], d = out[1];
    expect(Math.cos(a)).toBeGreaterThan(0.8);
    tearFlight(w, e, out);
    expect(out[0]).toBe(a); expect(out[1]).toBe(d);
  });
  it('blows that do not point north keep their direction', () => {
    for (const [dx, dy] of [[30, 0], [-30, 0], [20, 20], [-25, -3], [-20, 12]]) {
      const { w, e } = pair(sx + dx, sy + dy, sx, sy);
      tearFlight(w, e, out);
      expect(out[0]).toBeCloseTo(Math.atan2(dy, dx), 5);
    }
  });
  it('a blow towards the camera goes to the side as well (its arc would hang over the torn body)', () => {
    const { w, e } = pair(sx + 12, sy + 30, sx, sy);
    tearFlight(w, e, out);
    expect(out[0]).toBeCloseTo(TEAR_FLIGHT.southPull, 5);
    const { w: w2, e: e2 } = pair(sx - 12, sy + 30, sx, sy);
    tearFlight(w2, e2, out);
    expect(out[0]).toBeCloseTo(Math.PI - TEAR_FLIGHT.southPull, 5);
  });
  it('an enemy at the top wall with the player south of it: the part flies to the side, into free room', () => {
    const up = toWall(w0, sx, sy, 0, -1);
    const ey = sy - up + 8, { w, e } = pair(sx, ey, sx, ey + 24);
    tearFlight(w, e, out);
    expect(Math.sin(out[0])).toBeGreaterThan(TEAR_FLIGHT.north);
    expect(out[1]).toBeGreaterThanOrEqual(TEAR_FLIGHT.minFree);
    expect(free(w, e.x + Math.cos(out[0]) * out[1], e.y + Math.sin(out[0]) * out[1])).toBe(true);
  });
  it('a blocked side switches to the other side, then south, and never lands on the player', () => {
    // enemy close to the right wall, the blow goes east (into the wall); the other side is the player: south
    const right = toWall(w0, sx, sy, 1, 0);
    const ex = sx + right - 8, { w, e } = pair(ex, sy, ex - 20, sy);
    tearFlight(w, e, out);
    expect(out[1]).toBeGreaterThanOrEqual(TEAR_FLIGHT.minFree);
    expect(Math.sin(out[0])).toBeCloseTo(1, 5);
    const lx = e.x + Math.cos(out[0]) * out[1], ly = e.y + Math.sin(out[0]) * out[1];
    expect(Math.hypot(lx - w.player.x, ly - w.player.y)).toBeGreaterThan(w.player.r + TEAR_FLIGHT.player);
  });
  it('in a corner (top right) a northern blow ends in free room on the open side', () => {
    const right = toWall(w0, sx, sy, 1, 0), ex = sx + right - 8;
    const up = toWall(w0, ex, sy, 0, -1), ey = sy - up + 8;
    const { w, e } = pair(ex, ey, ex - 4, ey + 24);
    tearFlight(w, e, out);
    expect(Math.cos(out[0])).toBeLessThan(0); // west, the open side
    expect(out[1]).toBeGreaterThanOrEqual(TEAR_FLIGHT.minFree);
    expect(Math.sin(out[0])).toBeGreaterThan(TEAR_FLIGHT.north);
  });
  it('the tear sends the pickup and the fx exactly where the flight goes (elite and normal)', () => {
    for (const elite of [false, true]) {
      const { w, e } = pair(sx + 6, sy - 20, sx, sy, elite);
      e.shield = 0; e.armor = 0;
      tearFlight(w, e, out);
      const h = w.fx.head;
      tear(w, e);
      let ev = null;
      for (let k = h; k < w.fx.head; k++) { const q = w.fx.ev[k % w.fx.ev.length]; if (q.type === 'tearoff') ev = q; }
      expect(ev).not.toBeNull();
      expect(ev!.a).toBeCloseTo(out[0], 5);
      expect(ev!.y2).toBeCloseTo(out[1], 5);
      const d = w.takeDrop(Infinity)!;
      expect(d.x).toBeCloseTo(e.x + Math.cos(out[0]) * out[1], 3);
      expect(d.y).toBeCloseTo(e.y + Math.sin(out[0]) * out[1], 3);
    }
  });
  it('the finisher start announces the flight to the renderer (fx finisher x2 / y2)', () => {
    const { w, e } = pair(sx, sy - 20, sx, sy, true);
    const h = w.fx.head;
    startFinisher(w, e);
    tearFlight(w, e, out);
    let ev = null;
    for (let k = h; k < w.fx.head; k++) { const q = w.fx.ev[k % w.fx.ev.length]; if (q.type === 'finisher') ev = q; }
    expect(ev!.c).toBe(1);
    expect(ev!.x2).toBeCloseTo(out[0], 5);
    expect(ev!.y2).toBeCloseTo(out[1], 5);
  });
});

describe('the torn elite reels (E-047)', () => {
  const w0 = mkWorld();
  const sx = w0.level.sx, sy = w0.level.sy;
  it('an elite that survives the tear stands until its part has landed', () => {
    const { w, e } = pair(sx + 24, sy, sx, sy, true);
    startFinisher(w, e);
    tear(w, e);
    expect(e.alive).toBe(true);
    expect(e.flinch).toBeGreaterThanOrEqual(TEAR_LAND.delay.full);
    const x = e.x, y = e.y;
    // world time until just before the landing: the elite neither walks nor attacks
    run(w, Math.floor((TEAR_LAND.delay.full - 0.1) * 60));
    expect(Math.hypot(e.x - x, e.y - y)).toBeLessThan(1);
    expect(e.state === 'windup' || e.state === 'active').toBe(false);
  });
});

describe('pair separation (E-047, rule 4)', () => {
  const w0 = mkWorld();
  const sx = w0.level.sx, sy = w0.level.sy;
  it('the player slides back to both radii plus the gap at the finisher start', () => {
    const { w, e } = pair(sx + 3, sy, sx, sy, true);
    startFinisher(w, e);
    const p = w.player;
    expect(Math.hypot(p.x - e.x, p.y - e.y)).toBeGreaterThanOrEqual(p.r + e.r + TEAR_FLIGHT.gap - 1e-6);
    expect(p.y).toBeCloseTo(sy, 5); // along the line
    expect(p.state).toBe('finisher');
  });
  it('one above the other the pair keeps more room (the figures overlap by their height)', () => {
    const { w, e } = pair(sx, sy - 4, sx, sy, true);
    separate(w, e);
    const p = w.player;
    expect(p.y - e.y).toBeGreaterThanOrEqual(p.r + e.r + TEAR_FLIGHT.gap + TEAR_FLIGHT.vert - 1e-6);
    expect(p.x).toBe(sx);
  });
  it('a player far enough away does not move', () => {
    const { w, e } = pair(sx + 30, sy, sx, sy);
    separate(w, e);
    expect(w.player.x).toBe(sx);
  });
  it('a wall behind the player stops the slide (the player stays as far as it is free)', () => {
    const left = toWall(w0, sx, sy, -1, 0);
    const px = sx - left + w0.player.r + 1, { w, e } = pair(px + 4, sy, px, sy);
    separate(w, e);
    expect(w.player.x).toBeLessThanOrEqual(px);
    expect(free(w, w.player.x, w.player.y)).toBe(true);
    expect(w.level.collide(w.player.x, w.player.y, w.player.r, [0, 0])).toBe(false);
  });
});

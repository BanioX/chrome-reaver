import { describe, expect, it } from 'vitest';
import { World } from '../../src/core/world';
import { generateRoom, inDoorFrame, setDoor, type ExitSpec, type RoomLayout } from '../../src/core/roomgen';
import { damageProp, hitCoverArc } from '../../src/core/hazards';
import { TILE, T_DOOR, T_FREE, T_LOW, T_WALL } from '../../src/core/level';
import { starterKit } from '../../src/core/starter';
import { run } from './helpers';
import { COOLANT_TANK, COVER_HP, PRESS } from '../../src/data/balance';

const exits = (n: number): ExitSpec[] => Array.from({ length: n }, (_, i) => ({ node: i + 1, kind: 'fight', reward: { kind: 'credits' } }));
const worldIn = (room: RoomLayout): World => { const w = new World(room.level, { seed: 1, kit: starterKit() }); w.room = room; return w; };

describe('room generator (design 4.2)', () => {
  it('is seeded: same seed same room, other seed other room', () => {
    const a = generateRoom('fight', 'scrapyard', 11, exits(2)), b = generateRoom('fight', 'scrapyard', 11, exits(2));
    expect(Array.from(a.level.tiles)).toEqual(Array.from(b.level.tiles));
    expect(a.props).toEqual(b.props);
    const c = generateRoom('fight', 'scrapyard', 12, exits(2));
    expect(Array.from(c.level.tiles)).not.toEqual(Array.from(a.level.tiles));
  });

  it('has a wall ring, an entry and the exits on the far side, all closed', () => {
    for (let sd = 1; sd < 20; sd++) for (const n of [1, 2, 3]) {
      const r = generateRoom(sd % 3 ? 'fight' : 'elite', 'scrapyard', sd, exits(n));
      const lv = r.level;
      for (let x = 0; x < lv.cols; x++) { expect(lv.t(x, 0)).toBe(T_WALL); expect(lv.t(x, lv.rows - 1)).toBe(T_WALL); }
      for (let y = 0; y < lv.rows; y++) { expect(lv.t(0, y)).toBe(T_WALL); expect(lv.t(lv.cols - 1, y)).toBe(T_WALL); }
      const ex = r.doors.filter((d) => d.side === 'exit');
      expect(ex).toHaveLength(n);
      expect(r.doors[0].side).toBe('entry');
      for (const d of r.doors) expect(lv.t(d.cx, d.cy)).toBe(T_DOOR);
      for (const d of ex) expect(d.y).toBeLessThan(lv.sy);
      // the start and the lanes in front of the exits are free
      expect(lv.tileAt(lv.sx, lv.sy)).toBe(T_FREE);
      for (const d of ex) expect(lv.t(d.cx + 1, 3)).toBe(T_FREE);
      expect(r.pods.length).toBeGreaterThan(4);
      for (const p of r.props) expect(['crate', 'tank', 'pillar', 'conveyor', 'press']).toContain(p.kind);
    }
  });

  it('cache rooms have a container and no hazards', () => {
    const r = generateRoom('cache', 'scrapyard', 5, exits(2));
    expect(r.container).not.toBeNull();
    expect(r.props.some((p) => p.kind === 'press' || p.kind === 'conveyor')).toBe(false);
  });

  it('doors open into a frame the player can stand in', () => {
    const r = generateRoom('fight', 'scrapyard', 3, exits(2));
    const d = r.doors[1], v = r.level.version;
    setDoor(r, d, true);
    expect(r.level.t(d.cx, d.cy)).toBe(T_FREE);
    expect(r.level.t(d.cx, d.cy - 1)).toBe(T_WALL);
    expect(r.level.version).toBe(v + 1);
    expect(inDoorFrame(d, d.x, d.y)).toBe(true);
    expect(inDoorFrame(d, d.x, d.y + 3 * TILE)).toBe(false);
  });
});

describe('cover and hazards', () => {
  const findRoom = (pred: (r: RoomLayout) => boolean): RoomLayout => {
    for (let sd = 1; sd < 200; sd++) { const r = generateRoom('fight', 'scrapyard', sd, exits(2)); if (pred(r)) return r; }
    throw new Error('no room');
  };

  it('a crate breaks under swings, frees its tile and bumps level.version', () => {
    const r = findRoom((x) => x.props.some((p) => p.kind === 'crate'));
    const w = worldIn(r);
    const c = r.props.find((p) => p.kind === 'crate')!;
    expect(r.level.t(c.cx, c.cy)).toBe(T_LOW);
    const v = r.level.version;
    hitCoverArc(w, c.x - 12, c.y, 8, 0, 0.5, COVER_HP.crate / 2, 1);
    hitCoverArc(w, c.x - 12, c.y, 8, 0, 0.5, COVER_HP.crate / 2, 1); // same swing: no second hit
    expect(c.alive).toBe(true);
    hitCoverArc(w, c.x - 12, c.y, 8, 0, 0.5, COVER_HP.crate / 2, 2);
    expect(c.alive).toBe(false);
    expect(r.level.t(c.cx, c.cy)).toBe(T_FREE);
    expect(r.level.version).toBe(v + 1);
    expect(r.level.props.some((q) => q.id === c.id)).toBe(false);
  });

  it('a coolant tank explodes: hurts and freezes enemies and the player nearby', () => {
    const r = findRoom((x) => x.props.some((p) => p.kind === 'tank'));
    const w = worldIn(r);
    const t = r.props.find((p) => p.kind === 'tank')!;
    const e = w.spawnEnemy('slasher', t.x + 20, t.y, { spawnT: 0 })!;
    const hp0 = e.shield + e.armor + e.structure;
    w.player.x = t.x - 20; w.player.y = t.y;
    const p0 = w.player.shield + w.player.armor + w.player.structure;
    damageProp(w, t, 999);
    expect(t.alive).toBe(false);
    expect(e.shield + e.armor + e.structure).toBeLessThan(hp0);
    expect(w.player.shield + w.player.armor + w.player.structure).toBeLessThan(p0);
    expect(COOLANT_TANK.r).toBeGreaterThan(20);
  });

  it('presses telegraph and then crush enemies inside', () => {
    const r = findRoom((x) => x.props.some((p) => p.kind === 'press'));
    const w = worldIn(r);
    const pr = r.props.find((p) => p.kind === 'press')!;
    pr.t = 0;
    const e = w.spawnEnemy('slasher', pr.x, pr.y, { spawnT: 0 })!;
    e.speed = 0;
    w.player.x = 9999; w.player.y = 9999;
    const hp0 = e.shield + e.armor + e.structure;
    let tele = false;
    for (let k = 0; k < Math.ceil((PRESS.period + 0.1) * 60); k++) {
      e.x = pr.x; e.y = pr.y; e.atkCd = 9;
      run(w, 1);
      w.fx.drain((f) => { if (f.type === 'press' && f.v === 1) tele = true; });
    }
    expect(tele).toBe(true);
    expect(e.shield + e.armor + e.structure).toBeLessThan(hp0);
  });

  it('conveyors push the player along their direction', () => {
    const r = findRoom((x) => x.props.some((p) => p.kind === 'conveyor'));
    const w = worldIn(r);
    const c = r.props.find((p) => p.kind === 'conveyor')!;
    w.player.x = c.x; w.player.y = c.y;
    run(w, 30);
    expect(Math.sign(w.player.x - c.x)).toBe(c.dir);
  });
});

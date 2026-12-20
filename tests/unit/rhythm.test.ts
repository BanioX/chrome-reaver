/**
 * The charge cycle (E-048: "Nahkampf lädt, Fernkampf entlädt", the bar as a magazine) and the first mission curve
 * (E-049: alive cap, delayed adds in the elite room).
 */
import { describe, expect, it } from 'vitest';
import { mkWorld, run, STEP } from './helpers';
import { emptyIntent } from '../../src/core/intent';
import { fireShot, meleeStep, rangedStance } from '../../src/core/combat/gun';
import { strongCost } from '../../src/core/combat/charge';
import { kitOf } from '../../src/core/starter';
import { fresh } from '../../src/core/save';
import { equip, pickupItem } from '../../src/core/meta';
import { RoomRun } from '../../src/core/room';
import { TILE, T_FREE, T_WALL } from '../../src/core/level';
import { Session } from '../../src/core/session';
import type { World } from '../../src/core/world';
import type { Kit } from '../../src/core/types';
import { REF_DPS, ROOM_BUDGET, SHOULDER, STRONG_ROUND } from '../../src/data/balance';

/** the starter kit with a scatter arm instead of the pulse rifle */
function scatterKit(): Kit {
  const r = pickupItem(fresh(), { base: 'scatter', slot: 'ranged', maker: 'ferrox', rarity: 'normal', gs: 1, quality: 50, props: [] });
  return kitOf(equip(r.save, r.uid));
}
const count = (w: World, type: string): number => {
  let n = 0;
  for (let k = Math.max(0, w.fx.head - w.fx.ev.length); k < w.fx.head; k++) if (w.fx.ev[k % w.fx.ev.length].type === type) n++;
  return n;
};
/** hold fire in ranged stance with a full bar until it holds no strong round; returns seconds, rounds and damage */
function empty(w: World): { t: number; rounds: number; dmg: number } {
  const p = w.player, g = p.kit.gun!;
  run(w, 30);
  p.charge = p.stats.chargeMax;
  const cost = strongCost(w), before = p.chargedShots;
  let t = 0;
  for (; t < 10 && p.charge >= cost; t += STEP) run(w, 1, { fire: true, ax: 1 });
  const rounds = p.chargedShots - before;
  return { t, rounds, dmg: rounds * g.dmg * g.def.pellets * g.def.chargedMul };
}

describe('the bar is a magazine (E-048)', () => {
  it('strong rounds only leave the gun in ranged stance', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    p.aim = 0; p.charge = p.stats.chargeMax;
    p.state = 'attack';
    expect(rangedStance(p)).toBe(false);
    expect(fireShot(w)).toBe(false);
    expect(p.charge).toBe(p.stats.chargeMax);
    p.state = 'move'; p.meleeLock = SHOULDER.stance;
    expect(fireShot(w)).toBe(false);
    p.meleeLock = 0;
    expect(rangedStance(p)).toBe(true);
    expect(fireShot(w)).toBe(true);
    expect(p.charge).toBeCloseTo(p.stats.chargeMax - strongCost(w));
  });
  it('a held fire button empties a full bar in 2.5 to 3.5 s with both guns, and out-damages the chain', () => {
    for (const [id, kit] of [['pulse', undefined], ['scatter', scatterKit()]] as const) {
      const w = mkWorld(kit ? { kit } : {}), g = w.player.kit.gun!;
      expect(g.def.chargeCost).toBe(STRONG_ROUND[id].cost);
      const r = empty(w);
      // the magazine lasts rounds / rate seconds of held fire
      const last = r.rounds / (g.def.chargedRate * w.player.stats.fireRate);
      expect(last, id).toBeGreaterThanOrEqual(2.5);
      expect(last, id).toBeLessThanOrEqual(3.5);
      expect(r.t, id).toBeLessThanOrEqual(3.5);
      expect(r.dmg / last, id).toBeGreaterThanOrEqual(2.2 * REF_DPS);
    }
  });
  it('with an empty bar the gun falls back to its normal shot, weaker than melee', () => {
    const w = mkWorld(), p = w.player, g = p.kit.gun!;
    run(w, 30);
    p.charge = 0;
    expect(fireShot(w)).toBe(false);
    expect(g.dmg * g.def.pellets * g.def.rate).toBeLessThan(REF_DPS);
  });
  it('holding both buttons fires no strong round, and shots from the shoulder come at the reduced rate', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    p.structure = p.structureMax = 1e7;
    const e = w.spawnEnemy('dummy', p.x + 18, p.y, { spawnT: 0 })!;
    p.charge = p.stats.chargeMax;
    const shots = p.shots;
    for (let k = 0; k < 60 * 5; k++) {
      e.x = p.x + 18; e.y = p.y; e.vx = e.vy = 0;
      const i = emptyIntent();
      i.point = true; i.px = p.x + 40; i.py = p.y;
      i.attack = k % 2 === 0; i.attackP = k % 6 === 0; i.fire = true;
      w.step(STEP, i);
    }
    expect(p.chargedShots).toBe(0);
    expect(p.charge).toBe(p.stats.chargeMax);
    const g = p.kit.gun!.def;
    expect(p.shots - shots).toBeGreaterThan(0);
    expect(p.shots - shots).toBeLessThanOrEqual(Math.ceil(5 * g.rate * SHOULDER.rate) + 2);
  });
  it('the three cues fire once per cycle: GELADEN, ENTLADEN, LEER', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    for (let c = 1; c <= 2; c++) {
      p.charge = p.stats.chargeMax;
      run(w, 2);
      expect(p.loaded).toBe(true);
      for (let k = 0; k < 60 * 4; k++) run(w, 1, { fire: true, ax: 1 });
      run(w, 20);
      expect(p.loaded).toBe(false);
      expect([count(w, 'loaded'), count(w, 'switch'), count(w, 'dry')]).toEqual([c, c, c]);
    }
  });
  it('tapping fire between melee hits gives ENTLADEN once per fill, not on every tap', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    p.charge = p.stats.chargeMax;
    run(w, 2);
    for (let k = 0; k < 4; k++) {
      run(w, 1, { fire: true, ax: 1 });
      run(w, 2);
      run(w, 20, { attack: k % 2 === 0, attackP: true, ax: 1 });
      p.charge = p.stats.chargeMax;
      run(w, 30);
    }
    expect(p.chargedShots).toBeGreaterThanOrEqual(2);
    expect(count(w, 'switch')).toBe(1);
    expect(count(w, 'loaded')).toBe(1);
  });
  it('a discharge that starts under half a bar gives no ENTLADEN cue, a melee step ends the discharge', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    p.charge = p.stats.chargeMax * 0.4;
    run(w, 4, { fire: true, ax: 1 });
    expect(p.chargedShots).toBeGreaterThan(0);
    expect(count(w, 'switch')).toBe(0);
    expect(p.strongRun).toBe(true);
    run(w, 1, { attack: true, attackP: true, ax: 1 });
    expect(p.strongRun).toBe(false);
  });
});

describe('the forgiving trigger (E-048)', () => {
  /** one tick with fire and melee given as held buttons; presses (edges) only where asked */
  function tick(w: World, fire: boolean, attack: boolean, attackP = false): void {
    const i = emptyIntent();
    i.ax = 1; i.fire = fire; i.attack = attack; i.attackP = attackP;
    w.step(STEP, i);
  }
  /** a two-hit chain with fire pressed (and then held) at tick `fireAt`; returns strong rounds during and after */
  function chain(fireFrom: number, extraMeleeAt = -1): { during: number; after: number; w: World; pressInStep: boolean } {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    p.charge = p.stats.chargeMax;
    let during = 0, pressInStep = false;
    for (let k = 0; k < 40; k++) {
      if (k === fireFrom) pressInStep = meleeStep(p);
      const press = k === 0 || k === 18 || k === extraMeleeAt;
      tick(w, k >= fireFrom, k < 22 || k === extraMeleeAt, press);
      if (meleeStep(p)) during = p.chargedShots;
    }
    const at = p.chargedShots;
    for (let k = 0; k < 120; k++) tick(w, true, false);
    return { during, after: p.chargedShots - at, w, pressInStep };
  }
  it('fire pressed during the last swing and held: strong rounds start after the step without a new press', () => {
    const r = chain(20);
    expect(r.pressInStep).toBe(true);
    expect(r.during).toBe(0);
    expect(r.after).toBeGreaterThan(0);
  });
  it('fire held since before the chain, melee presses after it: no strong round ever', () => {
    const r = chain(-5);
    expect(r.during + r.after + r.w.player.chargedShots).toBe(0);
  });
  it('a melee press after the fire press cancels the trigger again', () => {
    const r = chain(10, 30);
    expect(r.w.player.trigger).toBe(false);
    expect(r.w.player.chargedShots).toBe(0);
  });
  it('the trigger keeps the world deterministic', () => {
    const a = chain(20), b = chain(20);
    expect([a.w.player.chargedShots, a.w.player.charge, a.w.fx.head]).toEqual([b.w.player.chargedShots, b.w.player.charge, b.w.fx.head]);
  });
});

describe('first mission curve (E-049)', () => {
  function roomOf(script: string): { s: Session; r: RoomRun } {
    const s = Session.start(fresh(1, 'normal'), { seed: 1 });
    const node = s.graph.nodes.find((n) => n.script === script)!;
    return { s, r: new RoomRun(s.world, s.layout, node) };
  }
  const alive = (w: World): number => w.enemies.filter((e) => e.alive).length;
  it('rooms 2, 3 and 5 never have more than aliveCap enemies alive or on their way', () => {
    for (const script of ['first_elite', 'first_light', 'first_late'] as const) {
      const { s, r } = roomOf(script), w = s.world;
      w.player.structure = w.player.structureMax = 1e9;
      const b = script === 'first_elite' ? ROOM_BUDGET.firstElite : script === 'first_light' ? ROOM_BUDGET.light : ROOM_BUDGET.late;
      const cap = b.aliveCap;
      // the wave plan follows the same budget (elite rooms: the elite wave first)
      expect(r.view().total, script).toBe(b.waves + (script === 'first_elite' ? 1 : 0));
      let peak = 0;
      for (let k = 0; k < 60 * 120 && r.phase === 'fight'; k++) {
        w.step(STEP, emptyIntent()); r.update(STEP);
        peak = Math.max(peak, alive(w) + r.pending);
        // every 3 s the oldest enemy falls, so the queue has to move
        if (k % 180 === 179) { const e = w.enemies.find((x) => x.alive && !x.elite); if (e) e.alive = false; }
      }
      expect(peak, script).toBeLessThanOrEqual(cap);
      expect(peak, script).toBe(cap);
    }
  });
  it('the adds of the elite room wait for the first tear of the elite, at most addsAfter s', () => {
    const b = ROOM_BUDGET.firstElite;
    // nobody touches the elite: the adds come after addsAfter s
    {
      const { s, r } = roomOf('first_elite'), w = s.world;
      w.player.structure = w.player.structureMax = 1e9;
      let landed = -1, adds = -1;
      for (let k = 0; k < 60 * 40 && adds < 0; k++) {
        w.step(STEP, emptyIntent()); r.update(STEP);
        if (landed < 0 && w.enemies.some((e) => e.alive && e.elite)) landed = r.time;
        if (r.view().wave >= 2) adds = r.time;
      }
      expect(landed).toBeGreaterThan(0);
      expect(adds - landed).toBeGreaterThanOrEqual(b.addsAfter - 0.05);
      expect(adds - landed).toBeLessThan(b.addsAfter + 0.5);
    }
    // the first tear opens the room for the adds at once
    {
      const { s, r } = roomOf('first_elite'), w = s.world;
      w.player.structure = w.player.structureMax = 1e9;
      let adds = -1, torn = -1;
      for (let k = 0; k < 60 * 40 && adds < 0; k++) {
        w.step(STEP, emptyIntent()); r.update(STEP);
        const el = w.enemies.find((e) => e.alive && e.elite);
        if (el && torn < 0 && r.time > 3) { el.tears = 1; torn = r.time; }
        if (r.view().wave >= 2) adds = r.time;
      }
      expect(torn).toBeGreaterThan(0);
      expect(adds - torn).toBeLessThan(2);
    }
  });
  it('every torn part of the first elite drops a repair pickup', () => {
    const { s, r } = roomOf('first_elite'), w = s.world;
    w.player.structure = w.player.structureMax = 1e9;
    let el = null as ReturnType<typeof w.enemies.find> | null;
    for (let k = 0; k < 60 * 10 && !el; k++) { w.step(STEP, emptyIntent()); r.update(STEP); el = w.enemies.find((e) => e.alive && e.elite) ?? null; }
    expect(el).toBeTruthy();
    const hp = (): number => w.pickups.filter((q) => q.alive && q.kind === 'hp' && q.v === ROOM_BUDGET.firstElite.repair).length;
    expect(hp()).toBe(0);
    el!.tears = 1; r.update(STEP);
    expect(hp()).toBe(1);
    el!.tears = 2; r.update(STEP); r.update(STEP);
    expect(hp()).toBe(2);
  });
  it('an item that would land inside a wall is moved to the nearest free spot (torn parts stay reachable)', () => {
    const w = mkWorld(), l = w.level;
    let wx = -1, wy = -1;
    for (let ty = 1; ty < l.h / TILE - 1 && wx < 0; ty++) for (let tx = 1; tx < l.w / TILE - 1; tx++) {
      const x = tx * TILE + 8, y = ty * TILE + 8;
      if (l.tileAt(x, y) === T_WALL && [[24, 0], [-24, 0], [0, 24], [0, -24]].some(([dx, dy]) => l.tileAt(x + dx, y + dy) === T_FREE)) { wx = x; wy = y; break; }
    }
    expect(wx).toBeGreaterThan(0);
    const q = w.dropItem(fresh(1, 'normal').stash[0] ?? ({ rarity: 'normal' } as never), wx, wy)!;
    expect(q).toBeTruthy();
    expect(l.tileAt(q.x, q.y)).toBe(T_FREE);
    expect(Math.hypot(q.x - wx, q.y - wy)).toBeLessThanOrEqual(64);
  });
});


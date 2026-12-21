import { describe, expect, it } from 'vitest';
import { Session, type SessionEvent } from '../../src/core/session';
import { fresh } from '../../src/core/save';
import { emptyIntent, type Intent } from '../../src/core/intent';
import { worldHash } from '../../src/core/world';
import { T_DOOR } from '../../src/core/level';
import { StagingQueue } from '../../src/core/staging';
import { rollItem, lootCtx } from '../../src/core/loot';
import { Rng } from '../../src/core/rng';
import { DOOR_ENTER_T, DROP_POD_T, ROOM_BUDGET, STAGING } from '../../src/data/balance';
import type { SaveDataV2 } from '../../src/core/types';

const STEP = 1 / 60;
const idle = emptyIntent();
const later = (): SaveDataV2 => { const s = fresh(1, 'normal'); s.flags.firstMission = 1; s.flags.firstLegend = 1; return s; };

/** step n ticks; kills every hostile enemy each tick when `kill` (deterministic) */
function steps(s: Session, n: number, kill = true, intent: Intent = idle): SessionEvent[] {
  const ev: SessionEvent[] = [];
  for (let i = 0; i < n && s.state === 'room'; i++) {
    if (kill) for (const e of s.world.enemies) if (e.alive && e.spawnT <= 0 && !e.boss) s.world.killEnemy(e, 0);
    s.step(STEP, intent);
    ev.push(...s.takeEvents());
  }
  return ev;
}
/** fight until the room is clear (or n ticks pass) */
function clearRoom(s: Session, n = 60 * 120): SessionEvent[] {
  const ev: SessionEvent[] = [];
  for (let i = 0; i < n && s.state === 'room' && s.room.phase !== 'clear'; i++) ev.push(...steps(s, 1));
  return ev;
}
/** stand in the frame of exit door i until the session changes the room */
function takeDoor(s: Session, i: number): SessionEvent[] {
  const d = s.layout.doors.filter((x) => x.side === 'exit')[i];
  const p = s.world.player;
  const ev: SessionEvent[] = [];
  for (let k = 0; k < 120 && s.state === 'room'; k++) {
    if (s.layout.doors.find((x) => x === d) === undefined) break;
    p.x = d.x; p.y = d.y + 4; p.vx = 0; p.vy = 0;
    const e = steps(s, 1, false);
    ev.push(...e);
    if (e.some((x) => x.type === 'door')) break;
  }
  return ev;
}

describe('session: mission flow', () => {
  it('doors stay locked while fighting and open on clear; standing in a frame takes the door', () => {
    const s = Session.start(fresh(1, 'normal'));
    expect(s.node.id).toBe(0);
    const ev0 = s.takeEvents();
    expect(ev0.some((e) => e.type === 'save')).toBe(true);
    const d = s.layout.doors.find((x) => x.side === 'exit')!;
    steps(s, 30, false);
    expect(s.layout.level.t(d.cx, d.cy)).toBe(T_DOOR);
    expect(s.interact()).toBe('none');
    const ev = clearRoom(s);
    expect(ev.some((e) => e.type === 'roomClear')).toBe(true);
    expect(s.room.phase).toBe('clear');
    expect(d.open).toBe(true);
    const evd = takeDoor(s, 0);
    expect(evd.some((e) => e.type === 'door')).toBe(true);
    expect(s.node.id).toBe(1);
    expect(DOOR_ENTER_T).toBeCloseTo(0.6);
  });

  it('first mission: room 2 is the elite gunner with the scatter arm as its first part', () => {
    const s = Session.start(fresh(1, 'normal'));
    clearRoom(s); takeDoor(s, 0);
    expect(s.node.kind).toBe('elite');
    steps(s, Math.ceil((DROP_POD_T + 0.5) / STEP), false);
    const el = s.world.enemies.find((e) => e.alive && e.elite)!;
    expect(el.def.id).toBe('gunner');
    expect(el.gear[0].base).toBe('scatter');
    expect(el.def.parts![0]).toBe('weapon_l');
    expect(s.layout.doors.filter((d) => d.side === 'exit')).toHaveLength(2);
  });

  it('first mission: the cache in room 4 gives 3 fixed units', () => {
    const s = Session.start(fresh(1, 'normal'));
    for (let r = 0; r < 3; r++) { clearRoom(s); takeDoor(s, 0); }
    expect(s.node.kind).toBe('cache');
    expect(s.room.phase).toBe('clear');
    const c = s.layout.container!;
    const p = s.world.player;
    p.x = c.x; p.y = c.y + 10;
    expect(s.interact()).toBe('container');
    const items = s.world.fieldItems.filter((q) => q.alive).map((q) => q.seed!);
    expect(items).toHaveLength(3);
    expect(items.every((i) => !!i.unit && !('rarity' in i))).toBe(true);
    expect(s.interact()).not.toBe('container');
  });

  it('room budget: a fight room has the waves of ROOM_BUDGET.fight, the next wave after nextAfter at the latest', () => {
    const s = Session.start(later(), { seed: 99 });
    expect(s.node.kind).toBe('fight');
    expect(s.room.waves).toHaveLength(ROOM_BUDGET.fight.waves);
    for (const wv of s.room.waves) { expect(wv.units.length).toBeGreaterThanOrEqual(ROOM_BUDGET.fight.perWave[0]); expect(wv.units.length).toBeLessThanOrEqual(ROOM_BUDGET.fight.perWave[1]); }
    steps(s, 1, false);
    expect(s.room.wave).toBe(0);
    expect(s.room.pending).toBe(s.room.waves[0].units.length);
    // without kills the second wave comes after nextAfter seconds at the latest
    steps(s, Math.ceil((ROOM_BUDGET.fight.nextAfter + 0.1) / STEP), false);
    expect(s.room.wave).toBe(1);
  });

  it('a reload at room entry gives the same finds', () => {
    const s = Session.start(later(), { seed: 7 });
    clearRoom(s); takeDoor(s, 0);
    const snap = structuredClone(s.save);
    const finds = (x: Session): string[] => { clearRoom(x); return x.world.fieldItems.filter((q) => q.alive).map((q) => JSON.stringify(q.seed)).sort(); };
    const a = finds(s);
    const r = Session.resume(snap)!;
    expect(r.node.id).toBe(s.node.id);
    const b = finds(r);
    expect(b).toEqual(a);
  });

  it('death ends the mission and keeps finds and credits', () => {
    const s = Session.start(later(), { seed: 3 });
    const ctx = lootCtx('scrapyard', 1, 1);
    s.world.dropItem(rollItem({ base: 'hammer', maker: 'ferrox' }, ctx, new Rng(5)), s.world.player.x + 200, s.world.player.y);
    s.world.creditsGot = 40;
    const stash0 = s.save.stash.length, cr0 = s.save.credits;
    const p = s.world.player;
    p.shield = 0; p.armor = 0; p.structure = 1;
    s.world.hitPlayer(9999, p.x + 1, p.y, { kind: 0, idx: -1, gen: 0 } as never, 'melee', 0, 2);
    const ev = steps(s, 400, false);
    expect(s.state).toBe('dead');
    expect(ev.some((e) => e.type === 'end' && !e.win)).toBe(true);
    expect(s.save.run).toBeNull();
    expect(s.save.stash.length).toBe(stash0 + 1);
    expect(s.save.credits).toBe(cr0 + 40);
    expect(s.save.stats.deaths).toBe(1);
    const again = s.again();
    expect(again.node.id).toBe(again.graph.start);
    expect(again.spec).toEqual(s.spec);
  });

  it('field swap: equip at once keeps charge and unchanged cooldowns, gives i-frames', () => {
    const s = Session.start(later(), { seed: 4 });
    const w = s.world, p = w.player;
    const ctx = lootCtx('scrapyard', 1, 1);
    const seed = rollItem({ base: 'scatter', maker: 'nivex' }, ctx, new Rng(9));
    w.dropItem(seed, p.x + 6, p.y);
    steps(s, 60, false);
    expect(s.offer).not.toBeNull();
    expect(s.offer!.seed).toBe(seed);
    const card = s.card('de')!;
    expect(card.find.item.base).toBe('scatter');
    expect(card.equipped?.item.base).toBe('pulse');
    p.charge = 55; p.abCd[0] = 3; p.abCd[2] = 3;
    const ab0 = p.kit.abilities[0]?.id;
    expect(s.interact()).toBe('equip');
    expect(p.charge).toBe(55);
    expect(p.kit.abilities[0]?.id).toBe(ab0);
    expect(p.abCd[0]).toBe(3);
    expect(p.iframes).toBeGreaterThan(w.real);
    expect(s.takeEvents().some((e) => e.type === 'equip')).toBe(true);
    const b = s.save.builds[s.save.activeBuild];
    expect(s.save.stash.find((i) => i.uid === b.equip.handL)!.base).toBe('scatter');
  });

  it('take an offer; a duplicate over the collection cap is marked «wird Schrott» (no salvage by hand, R7)', () => {
    const s = Session.start(later(), { seed: 4 });
    const w = s.world, p = w.player;
    const ctx = lootCtx('scrapyard', 1, 1);
    w.dropItem(rollItem({ base: 'blade', maker: 'ferrox' }, ctx, new Rng(1)), p.x + 6, p.y);
    steps(s, 60, false);
    expect(s.offer?.scrap).toBe(false);
    const n0 = s.save.stash.length;
    expect(s.take()).toBe(true);
    expect(s.save.stash.length).toBe(n0 + 1);
    w.dropItem(rollItem({ base: 'blade', maker: 'ferrox' }, ctx, new Rng(1)), p.x + 6, p.y);
    steps(s, 60, false);
    expect(s.offer?.scrap).toBe(false);
    expect(s.take()).toBe(true);
    w.dropItem(rollItem({ base: 'blade', maker: 'ferrox' }, ctx, new Rng(1)), p.x + 6, p.y);
    steps(s, 60, false);
    // the third Rostschneide goes over the cap of 2
    expect(s.offer?.scrap).toBe(true);
    expect(s.card('de')!.scrap).toBe(true);
    expect('salvage' in s).toBe(false);
  });

  it('is deterministic: same save and inputs give the same world', () => {
    const a = Session.start(later(), { seed: 21 }), b = Session.start(later(), { seed: 21 });
    steps(a, 600); steps(b, 600);
    expect(worldHash(a.world)).toBe(worldHash(b.world));
    expect(a.node.id).toBe(b.node.id);
  });
});

describe('staging queue (design 4.4)', () => {
  it('runs steps strictly one after another; only the signature is staged and freezes the enemies', () => {
    const s = Session.start(later(), { seed: 2 });
    const q = new StagingQueue(), w = s.world;
    q.push('finisher', 0, 0, null, 'slasher');
    q.push('tear', 0, 0, null, 'blade');
    q.pushDrop(0, 0, false, 'blade');
    q.pushDrop(0, 0, true, 'shredder_fist');
    expect(q.waiting.map((x) => x.kind)).toEqual(['finisher', 'tear', 'signature']);
    const order: number[] = [];
    let last = -1, frozeOnSig = false;
    for (let i = 0; i < 60 * 8; i++) {
      q.update(w, STEP);
      if (q.current && q.current.id !== last) {
        order.push(q.current.id); last = q.current.id;
        if (q.current.kind === 'signature') frozeOnSig = w.freezeT >= STAGING.sigFreeze - 1e-9;
      }
      w.freezeT = Math.max(0, w.freezeT - STEP);
    }
    expect(order).toEqual([1, 2, 3]);
    expect(frozeOnSig).toBe(true);
    expect(q.busy).toBe(false);
  });
});

describe('hints of the first mission', () => {
  it('show when relevant and are dismissed by doing the thing', () => {
    const s = Session.start(fresh(1, 'normal'));
    expect(s.hints.enabled).toBe(true);
    steps(s, Math.ceil(5 / STEP), false);
    expect(s.hints.active).toBe('hold');
    const p = s.world.player;
    p.state = 'heavy';
    s.hints.update(s.world, STEP);
    expect(s.hints.done.has('hold')).toBe(true);
    p.state = 'move';
    p.charge = 40;
    s.hints.update(s.world, STEP);
    // E-039: the charge hint comes the first time the charge is full, then stays relevant while charge is built
    expect(s.hints.active).toBeNull();
    p.charge = p.stats.chargeMax;
    s.hints.update(s.world, STEP);
    expect(s.hints.active).toBe('charge');
    p.charge = 40;
    s.hints.update(s.world, STEP);
    expect(s.hints.active).toBe('charge');
    p.chargedShots++;
    expect(s.hints.update(s.world, STEP)).toBe('charge');
    const e = s.world.enemies.find((x) => x.alive)!;
    e.x = p.x + 20; e.y = p.y; e.staggerT = 1;
    s.hints.update(s.world, STEP);
    expect(s.hints.active).toBe('tear');
    p.finishers++;
    expect(s.hints.update(s.world, STEP)).toBe('tear');
    expect(s.hints.active).toBeNull();
  });
  it('later missions show no hints; the elite room has 1 elite and the waves of ROOM_BUDGET.elite', () => {
    let s: Session | null = null;
    for (let sd = 1; sd < 50 && !s; sd++) { const x = Session.start(later(), { seed: sd }); if (x.graph.nodes.some((n) => n.kind === 'elite')) s = x; }
    const g = s!.graph, el = g.nodes.find((n) => n.kind === 'elite')!;
    expect(s!.hints.enabled).toBe(false);
    // walk the graph to the elite node
    const path: number[] = [];
    let cur = el.id;
    while (cur !== g.start) { path.unshift(cur); cur = g.nodes.find((n) => n.next.includes(cur))!.id; }
    for (const id of path) { clearRoom(s!); const exits = s!.layout.doors.filter((d) => d.side === 'exit'); takeDoor(s!, exits.findIndex((d) => d.node === id)); }
    expect(s!.node.kind).toBe('elite');
    expect(s!.room.waves[0].units).toHaveLength(1);
    expect(s!.room.waves[0].units[0].elite).toBe(true);
    expect(s!.room.waves).toHaveLength(1 + ROOM_BUDGET.elite.waves);
    for (const w of s!.room.waves.slice(1)) { expect(w.units.length).toBeGreaterThanOrEqual(ROOM_BUDGET.elite.perWave[0]); expect(w.units.length).toBeLessThanOrEqual(ROOM_BUDGET.elite.perWave[1]); }
  });
});

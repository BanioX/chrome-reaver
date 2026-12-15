/**
 * Room rules (design 4.2): the doors stay locked while the room fights; waves are announced by drop pods
 * (telegraphed landing circles, DROP_POD_T) or roll in through conveyor gates; ROOM_BUDGET sets waves and sizes
 * (next wave when at most `nextAtAlive` enemies are alive or after `nextAfter` s). A budget with `aliveCap` (first
 * mission, E-049) never has more enemies alive or on their way: the rest of a wave waits in a queue, and the next
 * wave waits for the queue. With `addsAfter` (elite room of the first mission) the waves after the elite wait for its
 * first tear (or its death), at most `addsAfter` s after it landed; with `repair` every torn part of an elite drops a
 * repair pickup. On clear: fx 'roomClear', exit doors
 * open, loose credits and scrap fly to the player, items stay. Entering a door = standing in its frame for
 * DOOR_ENTER_T or `enterDoor` (interact). Cache rooms: no fight, the container opens on interact (the session rolls
 * its items). Pure: no DOM. The pod pool is fixed (no allocations per tick).
 */
import type { World } from './world';
import { Rng } from './rng';
import { hash2 } from './loot';
import { inDoorFrame, setDoor, type Door, type RoomLayout } from './roomgen';
import { spawnBoss } from './boss';
import { ACTOR_NONE, HF, type AffixId, type MissionNode } from './types';
import { dist2 } from './math';
import { AFFIX_IDS } from '../data/elites';
import { bossById } from '../data/bosses';
import { zoneDef } from '../data/zones';
import { ELITE_KINDS, FIRST_ELITE, FIRST_FIGHT, WAVE_MIX } from '../data/missions';
import type { Enemy } from './entities';
import {
  BOSS_DELAY, DOOR_ENTER_T, DROP_POD, DROP_POD_T, GATE_SPACING, GATE_WAVE_CHANCE, FIRST_ELITE_TUNE, ROOM_BUDGET, WAVE_MIN_GAP,
} from '../data/balance';

/** One enemy of a wave plan */
export interface Unit { id: string; elite: boolean; affix: AffixId | null; variant: number | null }
/** One wave: its units and whether it rolls in through the conveyor gates */
export interface WavePlan { units: Unit[]; gate: boolean }
/** A drop pod (or gate slot) on its way: lands after `t` s */
export class Pod {
  alive = false;
  x = 0; y = 0;
  /** seconds until landing (pod) or until the enemy rolls out (gate) */
  t = 0;
  /** full telegraph time (for the fill of the landing circle) */
  t0 = 0;
  gate = false;
  unit: Unit | null = null;
}
const POD_POOL = 24;
const out = [0, 0];

/** Room state for the HUD and the session */
export type RoomPhase = 'fight' | 'clear';

export class RoomRun {
  phase: RoomPhase = 'fight';
  readonly waves: WavePlan[];
  /** index of the last started wave (-1 = none yet) */
  wave = -1;
  /** seconds since the last wave start */
  waveT = 0;
  time = 0;
  readonly pods: Pod[] = [];
  /** boss room: boss id, spawned, down */
  readonly bossId: string | null;
  bossSpawned = false;
  /** true in the step the room was cleared (the session reacts once, then resets it) */
  justCleared = false;
  /** the door the player went through (set once; the session changes the room) */
  exit: Door | null = null;
  private readonly rng: Rng;
  private spawnedAt = -1;
  /** units of started waves still waiting for room under the alive cap (unit, through a gate) */
  private readonly queue: { u: Unit; gate: boolean }[] = [];
  /** world-room time the first elite landed (-1 none yet) */
  private eliteAt = -1;
  /** tears of each elite seen so far (by enemy index; repair pickups of the first mission) */
  private tearsSeen = new Int8Array(0);

  constructor(readonly w: World, readonly layout: RoomLayout, readonly node: MissionNode) {
    this.rng = new Rng(hash2(node.seed, 0x600d) || 1);
    for (let i = 0; i < POD_POOL; i++) this.pods.push(new Pod());
    const zone = zoneDef(layout.zone);
    this.bossId = node.kind === 'boss' ? (zone.bosses.find((b) => bossById(b)) ?? null) : null;
    this.waves = this.plan();
    if (node.kind === 'cache') this.clear();
  }

  /** Wave plans of this room (seeded by the node) */
  private plan(): WavePlan[] {
    const rng = this.rng, node = this.node;
    const zone = zoneDef(this.layout.zone);
    const mix = Object.entries(WAVE_MIX).filter(([id]) => zone.enemies.includes(id)) as [string, number][];
    const unit = (id: string): Unit => ({ id, elite: false, affix: null, variant: null });
    const gate = (): boolean => this.layout.gates.length > 0 && rng.chance(GATE_WAVE_CHANCE);
    const wave = (n: number): WavePlan => ({ units: Array.from({ length: n }, () => unit(rng.weighted(mix))), gate: false });
    if (node.script === 'first_fight') return FIRST_FIGHT.map((g) => ({ units: g.flatMap(([id, n]) => Array.from({ length: n }, () => unit(id))), gate: false }));
    switch (node.kind) {
      case 'cache': return [];
      case 'boss': return this.bossId ? [] : [eliteWave(rng, zone.enemies), wave(4)];
      case 'elite': case 'guardian': {
        const b = node.script === 'first_elite' ? ROOM_BUDGET.firstElite : node.script === 'first_late' ? ROOM_BUDGET.lateElite : ROOM_BUDGET.elite;
        const first: WavePlan = node.script === 'first_elite'
          ? { units: [{ id: FIRST_ELITE.kind, elite: true, affix: FIRST_ELITE.affix, variant: FIRST_ELITE.variant }], gate: false }
          : eliteWave(rng, zone.enemies);
        const out = [first];
        for (let i = 0; i < b.waves; i++) { const wv = wave(rng.int(b.perWave[0], b.perWave[1])); wv.gate = gate(); out.push(wv); }
        return out;
      }
      default: {
        const b = node.script === 'first_light' ? ROOM_BUDGET.light : node.script === 'first_late' ? ROOM_BUDGET.late : ROOM_BUDGET.fight;
        const out: WavePlan[] = [];
        for (let i = 0; i < b.waves; i++) { const wv = wave(rng.int(b.perWave[0], b.perWave[1])); wv.gate = i > 0 && gate(); out.push(wv); }
        return out;
      }
    }
  }

  private budget(): { nextAtAlive: number; nextAfter: number; aliveCap?: number; addsAfter?: number; repair?: number } {
    if (this.node.script === 'first_fight') return ROOM_BUDGET.first;
    if (this.node.script === 'first_light') return ROOM_BUDGET.light;
    if (this.node.script === 'first_elite') return ROOM_BUDGET.firstElite;
    if (this.node.script === 'first_late') return this.node.kind === 'elite' ? ROOM_BUDGET.lateElite : ROOM_BUDGET.late;
    return this.node.kind === 'elite' || this.node.kind === 'guardian' ? ROOM_BUDGET.elite : ROOM_BUDGET.fight;
  }
  /** pods still on their way */
  get pending(): number { let n = 0; for (let i = 0; i < this.pods.length; i++) if (this.pods[i].alive) n++; return n; }
  /** total waves and the number of the running one (1-based) for the HUD */
  view(): { wave: number; total: number; phase: RoomPhase; boss: boolean } {
    return { wave: Math.max(0, this.wave + 1), total: this.waves.length, phase: this.phase, boss: this.bossSpawned };
  }

  /** Call after world.step with the same dt */
  update(dt: number): void {
    const w = this.w;
    this.time += dt;
    this.waveT += dt;
    this.updatePods(dt);
    if (this.phase === 'clear') { this.updateDoors(dt); return; }
    if (w.player.state === 'dead') return;
    if (this.bossId) {
      if (!this.bossSpawned && this.time >= BOSS_DELAY) {
        const c = w.level.markersOf('center')[0];
        this.bossSpawned = !!spawnBoss(w, this.bossId, c.x, c.y);
        this.spawnedAt = this.time;
      }
      if (this.bossSpawned && this.quiet() && !w.enemies.some((e) => e.alive)) this.clear();
      return;
    }
    const b = this.budget();
    if (b.repair) this.repairs(b.repair);
    if (this.queue.length) this.launch(b.aliveCap ?? Infinity);
    const more = this.wave + 1 < this.waves.length;
    if (more && this.queue.length === 0 && this.addsOpen(b.addsAfter) && (this.wave < 0 || (this.waveT >= WAVE_MIN_GAP && (this.aliveNow() + this.pending <= b.nextAtAlive || this.waveT >= b.nextAfter)))) {
      this.startWave(this.waves[++this.wave], b.aliveCap ?? Infinity);
      return;
    }
    if (!more && this.queue.length === 0 && this.pending === 0 && this.quiet() && this.aliveNow() === 0) this.clear();
  }
  /** delayed adds (E-049): after the elite wave, the next waves wait for the elite's first tear or `after` s */
  private addsOpen(after: number | undefined): boolean {
    if (after === undefined || this.wave < 0) return true;
    if (this.eliteAt < 0) return false;
    if (this.time - this.eliteAt >= after) return true;
    const es = this.w.enemies;
    for (let i = 0; i < es.length; i++) if (es[i].alive && es[i].elite && es[i].tears === 0) return false;
    return true;
  }
  /** first mission (E-049): every torn part of an elite drops a repair pickup of `v` structure where it stood */
  private repairs(v: number): void {
    const es = this.w.enemies;
    if (this.tearsSeen.length < es.length) { const t = new Int8Array(es.length); t.set(this.tearsSeen); this.tearsSeen = t; }
    for (let i = 0; i < es.length; i++) {
      const e = es[i];
      if (!e.elite) continue;
      if (e.tears > this.tearsSeen[i]) { for (let k = this.tearsSeen[i]; k < e.tears; k++) this.w.drop('hp', e.x, e.y, v); this.tearsSeen[i] = e.tears; }
      else if (e.tears < this.tearsSeen[i]) this.tearsSeen[i] = e.tears;
    }
  }
  /** units waiting in the queue land while fewer than `cap` enemies are alive or on their way */
  private launch(cap: number): void {
    let room = cap - this.aliveNow() - this.pending, i = 0;
    while (room > 0 && this.queue.length) { const q = this.queue.shift()!; this.drop(q.u, q.gate, i++); room--; }
  }
  private quiet(): boolean { return this.time - this.spawnedAt > 0.1; }
  private aliveNow(): number { let n = 0; const es = this.w.enemies; for (let i = 0; i < es.length; i++) if (es[i].alive) n++; return n; }

  private pod(): Pod | null { for (let i = 0; i < this.pods.length; i++) if (!this.pods[i].alive) return this.pods[i]; return null; }
  private startWave(wv: WavePlan, cap = Infinity): void {
    const w = this.w, p = w.player;
    this.waveT = 0;
    w.fx.emit('text', p.x, p.y, 0, this.wave + 1, 'wave');
    for (let i = 0; i < wv.units.length; i++) this.queue.push({ u: wv.units[i], gate: wv.gate });
    this.launch(cap);
  }
  /** one unit on its way: a drop pod on a landing point or a slot at a conveyor gate (k = its place in the batch) */
  private drop(u: Unit, gate: boolean, i: number): void {
    const w = this.w, L = this.layout, p = w.player;
    const q = this.pod();
    if (!q) return;
    q.alive = true; q.unit = u; q.gate = gate;
    if (gate) {
      const g = L.gates[i % L.gates.length];
      q.x = g.x; q.y = g.y; q.t = q.t0 = DROP_POD_T + Math.floor(i / L.gates.length) * GATE_SPACING;
      w.fx.emit('gate', g.x, g.y, g.a, q.t, u.id);
    } else {
      // a landing point not on top of the player, spread over the room
      let best = L.pods[0], bs = -1e9;
      for (let k = 0; k < 6; k++) {
        const c = L.pods[this.rng.int(0, L.pods.length - 1)];
        const d = Math.sqrt(dist2(c.x, c.y, p.x, p.y));
        const s = Math.min(d, 220) - (d < 70 ? 400 : 0) + this.rng.range(0, 60);
        if (s > bs) { bs = s; best = c; }
      }
      q.x = best.x + this.rng.range(-10, 10); q.y = best.y + this.rng.range(-10, 10);
      q.t = q.t0 = DROP_POD_T;
      w.fx.emit('pod', q.x, q.y, 0, q.t, u.id, u.elite ? 1 : 0, 0, DROP_POD.r);
    }
  }
  private updatePods(dt: number): void {
    const w = this.w, p = w.player;
    for (let i = 0; i < this.pods.length; i++) {
      const q = this.pods[i];
      if (!q.alive) continue;
      q.t -= dt;
      if (q.t > 0) continue;
      q.alive = false;
      const u = q.unit!;
      if (!w.level.freeNear(q.x, q.y, 30, out, () => this.rng.next())) { out[0] = q.x; out[1] = q.y; }
      const e = w.spawnEnemy(u.id, out[0], out[1], { affixes: u.affix ? [u.affix] : [], elite: u.elite, variant: u.variant ?? undefined, spawnT: 0.3 });
      if (e && u.elite && this.node.script === 'first_elite') tuneFirstElite(e);
      if (e && u.elite && this.eliteAt < 0) this.eliteAt = this.time;
      this.spawnedAt = this.time;
      if (!q.gate) {
        w.fx.emit('podLand', q.x, q.y, 0, DROP_POD.r, u.id);
        w.addShake(2);
        if (p.state !== 'dead' && dist2(q.x, q.y, p.x, p.y) < (DROP_POD.r + p.r) ** 2) w.hitPlayer(DROP_POD.dmg, q.x, q.y, ACTOR_NONE, 'pod', HF.TELE, 4);
      }
    }
  }

  /** Room cleared: event, doors open, loose currencies fly to the player (items stay) */
  private clear(): void {
    const w = this.w, p = w.player;
    this.phase = 'clear';
    this.justCleared = true;
    w.fx.emit('roomClear', p.x, p.y, 0, this.time, this.node.kind);
    for (const d of this.layout.doors) if (d.side === 'exit') { setDoor(this.layout, d, true); w.fx.emit('door', d.x, d.y, 0, 0, d.kind ?? '', 1, 0, 0, 0, d.id); }
    w.pullAll();
  }
  /** The exit door whose frame the player stands in (or null) */
  doorAt(): Door | null {
    const p = this.w.player;
    for (const d of this.layout.doors) if (d.open && inDoorFrame(d, p.x, p.y)) return d;
    return null;
  }
  private updateDoors(dt: number): void {
    if (this.exit) return;
    const at = this.doorAt();
    for (const d of this.layout.doors) {
      if (d !== at) { d.fill = 0; continue; }
      d.fill = Math.min(1, d.fill + dt / DOOR_ENTER_T);
      if (d.fill >= 1) this.exit = d;
    }
  }
  /** Interact at a door: enter at once (only when the room is clear and the player stands in an open frame) */
  enterDoor(): boolean {
    if (this.phase !== 'clear' || this.exit) return false;
    const d = this.doorAt();
    if (d) this.exit = d;
    return !!d;
  }
}

function eliteWave(rng: Rng, enemies: readonly string[]): WavePlan {
  const kinds = ELITE_KINDS.filter((k) => enemies.includes(k));
  return { units: [{ id: rng.pick(kinds.length ? kinds : ELITE_KINDS), elite: true, affix: rng.pick(AFFIX_IDS), variant: null }], gate: false };
}

/** The scripted elite of the first mission presses harder and breaks sooner (FIRST_ELITE_TUNE, E-041) */
export function tuneFirstElite(e: Enemy): void {
  e.cdMul *= FIRST_ELITE_TUNE.cd;
  e.postureBase *= FIRST_ELITE_TUNE.posture;
  e.postureMax = e.postureBase;
}

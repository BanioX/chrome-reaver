/**
 * Mission session (design 1.8, 4): ties the save, the mission graph and the world of the current room together.
 * Pure (no Phaser, no DOM): the game creates a Session, calls `step(dt, intent)` every fixed tick, draws
 * `world`, `layout`, `room`, `offer`, `staging`, `hints` and reads `takeEvents()`; it writes `save` to storage when a
 * 'save' event asks for it (room entry at once, after a pickup or equip debounced SAVE_DEBOUNCE_T) and calls
 * `persist()` synchronously on visibilitychange (hidden) and pagehide.
 *
 * Run rules: a mission starts at room 1 (`Session.start`), every room entry is a save point with the full run state
 * (the save's `run`): a reload (`Session.resume`) restarts that room with the same drop counter, so the same finds.
 * Doors lead to the next node; items left on the floor go into the bag when the player leaves. Death ends the mission:
 * all finds and credits stay. "Nochmal" (`again`) restarts the same mission spec at room 1. The boss room's clear wins.
 */
import { World, DIFFICULTIES } from './world';
import type { Intent } from './intent';
import { hash2, lootCtx, rollItem, dropRng } from './loot';
import { finishRoom, finishRun, pickup, saveRunState, startRun } from './meta';
import { kitOf } from './starter';
import { FieldLoot } from './fieldloot';
import { generateRoom, exitsOf, type RoomLayout } from './roomgen';
import { RoomRun } from './room';
import { StagingQueue } from './staging';
import { Hints, HINT_IDS, hintFlag, type HintId } from './hints';
import { compareCard, equipOffer, findOffer, takeOffer, type CompareCard, type Offer } from './fieldswap';
import { isFirstMission, missionGraph, missionSpecFor, nodeOf } from './mission';
import { finisherTarget } from './combat/finisher';
import type { FxEvent } from './fx';
import type { EquipSlot, Item, MissionGraph, MissionNode, MissionSpec, RoomKind, SaveDataV2 } from './types';
import { isSig } from './units';
import type { Lang } from '../i18n';
import { bookXp, masteryLevel } from './mastery';
import { MASTERY_FAMILIES, type MasteryFamily } from '../data/mastery';
import { CLEAR_REWARD, SAVE_DEBOUNCE_T } from '../data/balance';

export type SessionState = 'room' | 'won' | 'dead';
/** Events for the presentation (drained with takeEvents) */
export type SessionEvent =
  | { type: 'roomStart'; node: number; kind: RoomKind; step: number; total: number }
  | { type: 'roomClear'; node: number; kind: RoomKind; time: number }
  | { type: 'door'; from: number; to: number }
  | { type: 'container'; items: number }
  | { type: 'equip'; slot: string; base: string; unit: string }
  | { type: 'hintDone'; id: HintId }
  /** a weapon family reached a new mastery level (Teil 3.3) */
  | { type: 'mastery'; family: MasteryFamily; level: number }
  | { type: 'save'; reason: 'roomEntry' | 'pickup' | 'end' }
  | { type: 'end'; win: boolean }
  /** boss radio line: text key, speaker (KILN orange, Null cyan), delay s after now */
  | { type: 'radio'; key: string; who: 'kiln' | 'null'; at: number }
  /** music layer on top of the combat music */
  | { type: 'music'; layer: string; on: boolean };

/** Summary of a finished mission for the result screen (read-only, filled once at the end) */
export interface MissionResult {
  win: boolean; time: number;
  /** rooms entered and steps of the mission */
  rooms: number; total: number;
  kills: number; credits: number; scrap: number;
  /** items found in this mission (copies; the signature first, then in the order found) */
  finds: Item[];
  /** weapon families used in this mission: XP before and after */
  mastery: { family: MasteryFamily; from: number; to: number }[];
}

export interface SessionOpts {
  /** seed for a new (non-first) mission; default derived from the save */
  seed?: number;
}
/** Interact result: what the press did ('none' = left to the world: finisher) */
export type InteractUse = 'door' | 'container' | 'equip' | 'none';

const FINISH_REACH = 80;
const CONTAINER_REACH = 34;

export class Session {
  save: SaveDataV2;
  state: SessionState = 'room';
  readonly spec: MissionSpec;
  readonly graph: MissionGraph;
  node!: MissionNode;
  layout!: RoomLayout;
  world!: World;
  room!: RoomRun;
  loot!: FieldLoot;
  readonly staging = new StagingQueue();
  readonly hints: Hints;
  /** nearest item in reach with its comparison, or null */
  offer: Offer | null = null;
  /** game time of the whole mission (s) */
  time = 0;
  /** result of the mission once it ended (state 'won' or 'dead') */
  result: MissionResult | null = null;
  private events: SessionEvent[] = [];
  private saveT = -1;
  private readonly intent: Intent;
  private fxSeen = 0;

  private constructor(save: SaveDataV2, first: boolean) {
    this.save = save;
    const run = save.run!;
    this.spec = run.spec; this.graph = run.graph;
    const done = HINT_IDS.filter((h) => (save.flags[hintFlag(h)] ?? 0) > 0);
    this.hints = new Hints(first, done);
    this.intent = {} as Intent;
    this.enter(run.node, 'roomEntry');
  }

  /** Start a mission ("Einsatz starten"): the fixed first mission for a new save, else a seeded one */
  static start(save: SaveDataV2, o: SessionOpts = {}): Session {
    const first = isFirstMission(save);
    const spec = missionSpecFor(save, o.seed ?? hash2(save.nextUid, save.stats.runs + 1));
    return new Session(startRun(save, spec, missionGraph(spec, first)), first);
  }
  /** Continue the run stored in a save (after a reload) at the entry of its room; null without a run */
  static resume(save: SaveDataV2): Session | null {
    return save.run ? new Session(save, isFirstMission(save)) : null;
  }

  /** Drain the events since the last call */
  takeEvents(): SessionEvent[] { const e = this.events; this.events = []; return e; }

  // ------------------------------------------------------------------ rooms

  private enter(nodeId: number, reason: 'roomEntry'): void {
    const run = this.save.run!;
    const node = nodeOf(this.graph, nodeId);
    this.node = node;
    this.layout = generateRoom(node.kind, this.spec.zone, node.seed, exitsOf(node, this.graph.nodes));
    const ctx = lootCtx(this.spec.zone, node.layer, this.spec.threat);
    const w = new World(this.layout.level, {
      seed: hash2(node.seed, 0x77) || 1, kit: kitOf(this.save), hard: ctx.hard, threat: this.spec.threat,
      diff: DIFFICULTIES.find((d) => d.id === this.save.difficulty) ?? DIFFICULTIES[1],
    });
    w.room = this.layout;
    w.autoPickup = false;
    const p = w.player;
    p.structure = Math.max(1, p.structureMax * run.pools.structure); p.shield = p.shieldMax * run.pools.shield; p.armor = p.armorMax * run.pools.armor;
    p.charge = run.charge;
    w.onKill = (e) => this.kill(e.def.id, e.elite, !!e.boss);
    this.world = w;
    this.loot = new FieldLoot(ctx, this.save.sigMiss, { runSeed: this.spec.seed, room: node.id, drops: run.drops });
    this.loot.onDrop = (_src, drop, x, y) => { for (const it of drop.items) this.staging.pushDrop(x, y, isSig(it), it.base); };
    this.room = new RoomRun(w, this.layout, node);
    this.staging.clear();
    this.offer = null;
    this.fxSeen = w.fx.head;
    w.roomStart();
    const g = this.graph;
    this.events.push({ type: 'roomStart', node: node.id, kind: node.kind, step: node.layer + 1, total: g.nodes.reduce((m, n) => Math.max(m, n.layer), 0) + 1 });
    this.events.push({ type: 'save', reason });
    this.saveT = -1;
    if (this.room.justCleared) this.onClear();
  }

  /** Book the live values of the room into the save (currencies picked up, loot counter, signature misses) */
  private sync(): void {
    const w = this.world, s = this.save, r = s.run;
    s.credits += w.creditsGot; s.scrap += w.scrapGot;
    if (r) { r.credits += w.creditsGot; r.scrap += w.scrapGot; r.drops = this.loot.drops; r.time = this.time; }
    w.creditsGot = 0; w.scrapGot = 0;
    s.sigMiss = { ...this.loot.sigMiss };
  }
  /** Floor items and the bag of the world into the save */
  private sweep(): void {
    this.world.sweepItems();
    for (const it of this.world.takeFound()) this.save = pickup(this.save, it);
  }
  private poolsOf(): { pools: { structure: number; shield: number; armor: number }; charge: number } {
    const p = this.world.player;
    const ratio = (v: number, m: number): number => (m > 0 ? Math.max(0, Math.min(1, v / m)) : 1);
    return { pools: { structure: ratio(p.structure, p.structureMax), shield: ratio(p.shield, p.shieldMax), armor: ratio(p.armor, p.armorMax) }, charge: p.charge };
  }

  private kill(id: string, elite: boolean, boss = false): void {
    const s = this.save;
    s.kills[id] = (s.kills[id] ?? 0) + 1;
    if (boss) { s.kills[`boss:${id}`] = (s.kills[`boss:${id}`] ?? 0) + 1; s.stats.bosses++; }
    if (elite) s.kills[`elite:${id}`] = (s.kills[`elite:${id}`] ?? 0) + 1;
    s.stats.kills++;
    if (s.run) s.run.kills++;
  }

  /** Room cleared: event plus the reward of the door preview */
  private onClear(): void {
    this.room.justCleared = false;
    const n = this.node, w = this.world, p = w.player, s = this.save;
    this.events.push({ type: 'roomClear', node: n.id, kind: n.kind, time: this.room.time });
    const rw = n.reward;
    if (n.kind === 'fight' && rw.kind === 'items') {
      const ctx = lootCtx(this.spec.zone, n.layer, this.spec.threat);
      const it = rollItem({ slot: rw.slot }, ctx, dropRng(this.spec.seed, n.id, 9999));
      w.dropItem(it, p.x, p.y - 20);
      this.staging.pushDrop(p.x, p.y - 20, isSig(it), it.base);
    } else if (n.kind === 'fight' && (rw.kind === 'credits' || rw.kind === 'scrap')) {
      const v = CLEAR_REWARD[rw.kind];
      s[rw.kind] += v;
      if (s.run) s.run[rw.kind] += v;
      w.fx.emit('pickup', p.x, p.y, 0, v, rw.kind);
    }
    if (n.kind === 'boss' || n.next.length === 0) this.end(true);
  }

  // ------------------------------------------------------------------ step

  /** One fixed tick. `intent` is not changed (the session may hide an interact it used itself) */
  step(dt: number, intent: Intent): void {
    if (this.state !== 'room') return;
    const w = this.world;
    Object.assign(this.intent, intent);
    if (intent.interact && !finisherTarget(w, FINISH_REACH) && this.interact() !== 'none') this.intent.interact = false;
    this.staging.update(w, dt);
    w.step(dt, this.intent);
    this.time += dt;
    this.bookMastery();
    this.loot.pump(w);
    this.scanFx();
    this.room.update(dt * w.slow);
    if (this.room.phase === 'fight') {
      const done = this.hints.update(w, dt);
      if (done) { this.save.flags[hintFlag(done)] = 1; this.events.push({ type: 'hintDone', id: done }); }
    } else this.hints.active = null;
    this.offer = findOffer(w, this.save, this.offer);
    if (this.room.justCleared) this.onClear();
    if (this.state !== 'room') return;
    if (this.room.exit) { this.leave(this.room.exit.node); return; }
    const p = w.player;
    if (p.state === 'dead' && p.st > 1.6) { this.end(false); return; }
    if (this.saveT >= 0) { this.saveT -= dt; if (this.saveT < 0) { this.sync(); this.events.push({ type: 'save', reason: 'pickup' }); } }
  }
  /** Mastery (Teil 3.3): the damage of the tick as XP; a new level counts at once (kit rebuilt) and is celebrated */
  private bookMastery(): void {
    const w = this.world, up = bookXp(this.save, w.famXp);
    if (!up) return;
    w.setKit(kitOf(this.save));
    for (const f of up) {
      const level = masteryLevel(this.save, f);
      w.fx.emit('levelUp', w.player.x, w.player.y, 0, level, f);
      this.events.push({ type: 'mastery', family: f, level });
    }
    this.dirty();
  }
  /** Staging: finisher and tear events of the world go into the queue (read without draining the renderer's fx) */
  private scanFx(): void {
    const fx = this.world.fx;
    const from = Math.max(this.fxSeen, fx.head - fx.ev.length);
    for (let i = from; i < fx.head; i++) {
      const e: FxEvent = fx.ev[i % fx.ev.length];
      // full moment (elite, boss): finisher step, then the tear step; a normal enemy's snap is one short step (E-037)
      if (e.type === 'finisher') { if (e.c === 1) this.staging.push('finisher', e.x, e.y, null, e.k); }
      else if (e.type === 'tearoff') this.staging.push(e.c === 1 ? 'tear' : 'snap', e.x, e.y, null, e.k);
      else if (e.type === 'radio') this.events.push({ type: 'radio', key: e.k, who: e.c === 1 ? 'null' : 'kiln', at: e.v });
      else if (e.type === 'music') this.events.push({ type: 'music', layer: e.k, on: e.v > 0 });
    }
    this.fxSeen = fx.head;
  }

  /** Interact (door, container, offer equip); 'none' leaves it to the world (finisher) */
  interact(): InteractUse {
    if (this.state !== 'room') return 'none';
    if (this.room.enterDoor()) return 'door';
    if (this.containerNear()) { this.openContainer(); return 'container'; }
    if (this.offer) { this.equip(); return 'equip'; }
    return 'none';
  }
  /** the closed cache container is in reach of interact (the touch pad shows its button then, E-077) */
  containerNear(): boolean {
    const c = this.layout.container, p = this.world.player;
    return this.state === 'room' && !!c && !c.open && (c.x - p.x) ** 2 + (c.y - p.y) ** 2 < CONTAINER_REACH ** 2;
  }
  private openContainer(): void {
    const c = this.layout.container!, w = this.world;
    c.open = true;
    for (const q of this.layout.level.props) if (q.id === 900) q.v = 1;
    this.layout.level.version++;
    const d = this.loot.roll(w, { kind: 'cache' }, c.x, c.y + 14);
    w.fx.emit('container', c.x, c.y, 0, d.items.length);
    this.events.push({ type: 'container', items: d.items.length });
    this.dirty();
  }
  private dirty(): void { if (this.saveT < 0) this.saveT = SAVE_DEBOUNCE_T; }

  // ------------------------------------------------------------------ field swap

  /** Equip the offer at once (design 4.3); a weapon goes into `hand` when given (Teil 2.2), else its default hand */
  equip(hand?: EquipSlot): boolean {
    const o = this.offer;
    if (!o || this.state !== 'room') return false;
    this.save = equipOffer(this.world, this.save, o, hand);
    this.offer = null;
    this.events.push({ type: 'equip', slot: o.slot, base: o.seed.base, unit: o.seed.unit });
    this.dirty();
    return true;
  }
  /** Take the offer into the bag */
  take(): boolean {
    const o = this.offer;
    if (!o || this.state !== 'room') return false;
    this.save = takeOffer(this.world, this.save, o);
    this.offer = null; this.dirty();
    return true;
  }
  /** Data of the full compare card for the current offer (null without one) */
  card(lang: Lang): CompareCard | null { return this.offer ? compareCard(this.save, this.offer.seed, lang) : null; }

  // ------------------------------------------------------------------ transitions

  /** Test and debug: go straight to a node of the graph (e.g. the boss room) as if through a door */
  jump(node: number): void { if (this.state === 'room') this.leave(node); }

  private leave(next: number): void {
    const from = this.node.id;
    this.sweep();
    this.sync();
    this.save = saveRunState(this.save, this.poolsOf());
    this.save = finishRoom(this.save, next);
    this.events.push({ type: 'door', from, to: next });
    this.enter(next, 'roomEntry');
  }
  private end(win: boolean): void {
    this.sweep();
    this.sync();
    this.result = this.resultOf(win);
    this.save = finishRun(this.save, win);
    this.state = win ? 'won' : 'dead';
    this.offer = null;
    this.hints.active = null;
    this.events.push({ type: 'end', win }, { type: 'save', reason: 'end' });
  }
  private resultOf(win: boolean): MissionResult | null {
    const r = this.save.run;
    if (!r) return null;
    const bag = new Set(r.bag);
    let total = 0;
    for (const n of this.graph.nodes) total = Math.max(total, n.layer + 1);
    const finds = this.save.stash.filter((i) => bag.has(i.uid)).map((i) => ({ ...i }))
      .sort((a, b) => Number(isSig(b)) - Number(isSig(a)) || a.uid - b.uid);
    return { win, time: r.time, rooms: r.path.length, total, kills: r.kills, credits: r.credits, scrap: r.scrap, finds,
      mastery: MASTERY_FAMILIES.map((family) => ({ family, from: r.mxp?.[family] ?? 0, to: this.save.mastery[family]?.xp ?? 0 })).filter((m) => m.to > m.from + 1).sort((a, b) => (b.to - b.from) - (a.to - a.from)) };
  }
  /** "Nochmal": the same mission spec again at room 1 (after the end) */
  again(): Session {
    const s = startRun(this.save, this.spec, this.graph);
    const out = new Session(s, this.hints.enabled);
    return out;
  }
  /** The save to write now (visibilitychange / pagehide): live values booked, the run stays at its room */
  persist(): SaveDataV2 {
    if (this.state === 'room') { this.sync(); this.saveT = -1; }
    return this.save;
  }
}

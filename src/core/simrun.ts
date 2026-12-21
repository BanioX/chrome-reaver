/**
 * Headless simulation runs (design 9): a MissionBot plays whole missions through the Session (the same path as the
 * game), and a tracker collects the metrics of the slice. Pure and deterministic: same arguments, same result.
 * scripts/sim.ts formats the results into docs/BALANCE.md; tests use `campaign` directly.
 */
import { fresh } from './save';
import { withHands } from './starter';
import { Session } from './session';
import { Bot } from './bot';
import { MissionBot } from './botmission';
import { hash2 } from './loot';
import type { World } from './world';
import type { SaveDataV2 } from './types';
import { FROMS } from './types';
import type { BotProfileId, BotSkillId } from '../data/bot';

export const SIM_STEP = 1 / 60;
/** game time cap of one mission (s) */
export const SIM_MISSION_CAP = 1800;
export type KillClass = 'normal' | 'tough' | 'elite' | 'boss';

export interface MissionStats {
  seed: number; first: boolean; win: boolean; time: number;
  /** cleared rooms: kind, seconds */
  rooms: { kind: string; time: number; finishers: number }[];
  /** seconds from first damage to death per class */
  kills: Record<KillClass, number[]>;
  /** tears per elite at its death */
  eliteTears: number[];
  /** boss fight seconds (boss alive), -1 none */
  boss: number;
  /** tear-offs of the player (all enemy classes) and finds that entered the stash in this mission */
  tears: number; finds: number;
  /** kill time of the scripted elite of the first mission (s), -1 none */
  firstElite: number;
}
export interface CampaignStats {
  skill: BotSkillId; profile: BotProfileId; seed: number;
  missions: MissionStats[];
  /** damage: FROMS order plus charged shots and ranged abilities (both are parts of 'ranged' / 'ability') */
  dmgBy: number[]; dmgCharged: number; dmgRangedAb: number; dmgHeavyCharged: number;
  /** charge per source (melee, perfect, counter, finisher, ability) */
  chargeBy: number[];
  /** game time (s, over all missions) of reward events: item drops staged, tears, equips, containers */
  rewards: number[];
  firstTear: number; firstEquip: number; firstLegend: number; firstSig: number;
  dodges: number; parries: number; perfects: number; deaths: number; equips: number;
  /** dashes of the player (every dash, also those not meant as a dodge) */
  dashes: number;
  /** charge cycle (E-048): fight time (s, room fighting, player alive), of it with the bar at 95 % or more */
  fightT: number; fullT: number;
  /** seconds from one GELADEN to the next within the fighting of one room; cue counts (loaded, switch, dry) */
  cycles: number[]; cues: [number, number, number];
  /** Teil 2.3: hand swaps in the chain and charged heavies (sums) */
  handSwaps: number; heaviesCharged: number;
  /** total game time (s) */
  time: number;
}

/** Tracks one mission: enemy first-hit times, deaths, fx of the current world */
class Tracker {
  private hitAt = new Float64Array(0);
  private gen = new Int32Array(0);
  private alive = new Uint8Array(0);
  private fxSeen = 0;
  private world: World | null = null;
  private bossT = -1;
  private loadedAt = -1;
  constructor(private c: CampaignStats, private m: MissionStats, private base: number) {}

  /** book the totals of a world that is left (room change, end) */
  private flush(w: World): void {
    const c = this.c;
    for (let k = 0; k < FROMS.length; k++) c.dmgBy[k] += w.dmgBy[k];
    c.dmgCharged += w.dmgCharged; c.dmgRangedAb += w.dmgRangedAb; c.dmgHeavyCharged += w.dmgHeavyCharged;
    const p = w.player;
    for (let k = 0; k < c.chargeBy.length; k++) c.chargeBy[k] += p.chargeBy[k] ?? 0;
    c.perfects += p.perfects;
    c.dashes += p.dashes;
    c.handSwaps += p.handSwaps; c.heaviesCharged += p.heaviesCharged;
    this.m.tears += p.tears;
  }
  tick(s: Session): void {
    const w = s.world, now = this.base + s.time;
    if (w !== this.world) {
      if (this.world) this.flush(this.world);
      this.world = w; this.fxSeen = w.fx.head; this.loadedAt = -1;
      const n = w.enemies.length;
      this.hitAt = new Float64Array(n).fill(-1); this.gen = new Int32Array(n).fill(-1); this.alive = new Uint8Array(n);
    }
    for (const e of w.enemies) {
      const i = e.idx;
      if (e.alive && (this.gen[i] !== e.gen || !this.alive[i])) { this.gen[i] = e.gen; this.alive[i] = 1; this.hitAt[i] = -1; }
      if (!this.alive[i]) continue;
      if (e.alive) {
        if (this.hitAt[i] < 0 && e.dmgT === 0) this.hitAt[i] = w.time;
        if (e.boss && this.bossT < 0) this.bossT = s.time;
        continue;
      }
      this.alive[i] = 0;
      if (e.def.role === 'special') continue;
      const cls: KillClass = e.boss ? 'boss' : e.elite ? 'elite' : e.def.ttk === 'tough' ? 'tough' : 'normal';
      // the scripted elite of the first mission (E-041) also gets its own number
      if (this.hitAt[i] >= 0) {
        this.m.kills[cls].push(w.time - this.hitAt[i]);
        if (cls === 'elite' && s.room.node.script === 'first_elite') this.m.firstElite = w.time - this.hitAt[i];
      }
      if (e.elite) this.m.eliteTears.push(e.tears);
      if (e.boss && this.bossT >= 0) this.m.boss = s.time - this.bossT;
    }
    const fighting = s.room.phase === 'fight' && w.player.state !== 'dead';
    if (fighting) {
      this.c.fightT += SIM_STEP;
      if (w.player.charge >= w.player.stats.chargeMax * 0.95) this.c.fullT += SIM_STEP;
    } else this.loadedAt = -1;
    const fx = w.fx;
    for (let k = Math.max(this.fxSeen, fx.head - fx.ev.length); k < fx.head; k++) {
      const e = fx.ev[k % fx.ev.length];
      if (e.type === 'loaded') {
        this.c.cues[0]++;
        if (fighting && this.loadedAt >= 0) this.c.cycles.push(w.time - this.loadedAt);
        this.loadedAt = fighting ? w.time : -1;
      } else if (e.type === 'switch') this.c.cues[1]++;
      else if (e.type === 'dry') this.c.cues[2]++;
      if (e.type === 'stage' && e.k !== 'finisher') {
        this.c.rewards.push(now);
        if ((e.k === 'tear' || e.k === 'snap') && this.c.firstTear < 0) this.c.firstTear = now;
        if (e.k === 'legendary' && this.c.firstLegend < 0) this.c.firstLegend = now;
        if (e.k === 'signature' && this.c.firstSig < 0) this.c.firstSig = now;
      }
    }
    this.fxSeen = fx.head;
  }
  event(s: Session, type: string, kind?: string, time?: number): void {
    const now = this.base + s.time;
    if (type === 'roomClear') this.m.rooms.push({ kind: kind ?? '', time: time ?? 0, finishers: s.world.player.finishers });
    else if (type === 'equip') { this.c.rewards.push(now); if (this.c.firstEquip < 0) this.c.firstEquip = now; this.c.equips++; }
    else if (type === 'container') this.c.rewards.push(now);
  }
  end(): void { if (this.world) this.flush(this.world); this.world = null; }
}

/** One mission with the bot on `save`; returns the save after it */
function mission(c: CampaignStats, save: SaveDataV2, seed: number, mb: MissionBot): SaveDataV2 {
  const s = Session.start(save, { seed });
  const m: MissionStats = { seed, first: s.hints.enabled, win: false, time: 0, rooms: [], kills: { normal: [], tough: [], elite: [], boss: [] }, eliteTears: [], boss: -1, tears: 0, finds: 0, firstElite: -1 };
  const tr = new Tracker(c, m, c.time);
  while (s.state === 'room' && s.time < SIM_MISSION_CAP) {
    s.step(SIM_STEP, mb.think(s, SIM_STEP));
    tr.tick(s);
    for (const e of s.takeEvents()) {
      if (e.type === 'roomClear') tr.event(s, e.type, e.kind, e.time);
      else if (e.type === 'equip' || e.type === 'container') tr.event(s, e.type);
    }
  }
  tr.end();
  m.win = s.state === 'won'; m.time = s.time;
  m.finds = s.result?.finds.length ?? 0;
  if (!m.win) c.deaths++;
  c.time += s.time;
  c.missions.push(m);
  return s.state === 'room' ? s.persist() : s.save;
}

/**
 * A new save plays `missions` missions in a row (the fixed first one, then seeded ones). `hands` (weapon base ids,
 * right hand first, 'fist' = empty; Teil 2.3): the save starts with this build and keeps it (found weapons only as
 * upgrades of the same family in the same hand).
 */
export function campaign(skill: BotSkillId, profile: BotProfileId, seed: number, missions = 2, hands?: readonly string[]): CampaignStats {
  const c: CampaignStats = {
    skill, profile, seed, missions: [], dmgBy: FROMS.map(() => 0), dmgCharged: 0, dmgRangedAb: 0, dmgHeavyCharged: 0, chargeBy: [0, 0, 0, 0, 0, 0],
    rewards: [], firstTear: -1, firstEquip: -1, firstLegend: -1, firstSig: -1, dodges: 0, parries: 0, perfects: 0, deaths: 0, equips: 0, dashes: 0, time: 0,
    fightT: 0, fullT: 0, cycles: [], cues: [0, 0, 0], handSwaps: 0, heaviesCharged: 0,
  };
  let save = fresh(1, 'normal');
  if (hands) save = withHands(save, hands);
  const bot = new Bot(skill, hash2(seed, 0xb07) || 1, profile);
  const mb = new MissionBot(bot, hash2(seed, 0xd00) || 1, !!hands);
  for (let k = 0; k < missions; k++) save = mission(c, save, hash2(seed, k + 1) || 1, mb);
  c.dodges = bot.dodges; c.parries = bot.parries;
  return c;
}

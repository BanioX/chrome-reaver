/** Laufzeit-Objekte der Welt. Alle Gegner, Geschosse und Flächen liegen in festen Pools (keine Speicheranforderung im Spiel). */
import type { LegacyEnemyDef as EnemyDef, MeleeDef, AffixId, LegacyStatusId as StatusId, LegacyBossDef as BossDef, AttackStep } from './types';

export type PState =
  | 'move' | 'attack' | 'heavyCharge' | 'heavy' | 'launcher' | 'air' | 'airAttack' | 'slam' | 'dash' | 'skill' | 'hurt'
  | 'dead' | 'finisher' | 'victory';

export interface PlayerStats {
  maxHp: number; dmg: number; crit: number; critMul: number; speed: number;
  dashMax: number; dashCd: number; dashDist: number;
  armor: number; lifesteal: number; perfectWindow: number; overclockDur: number;
  afterimage: number; // 0 nichts, 1 explodiert, 2 betäubt, 3 kämpft
  finisherAt: number; comboKeep: number;
  statusPower: number; elementDmg: number; airDmg: number; heavyDmg: number; launcherDmg: number;
  credits: number; xpMul: number; shield: number; regen: number;
}
export const BASE_STATS: PlayerStats = {
  maxHp: 100, dmg: 1, crit: 0.05, critMul: 1.8, speed: 112, dashMax: 2, dashCd: 1.05, dashDist: 78,
  armor: 0, lifesteal: 0, perfectWindow: 0.16, overclockDur: 2.2, afterimage: 0,
  finisherAt: 0.22, comboKeep: 2.6, statusPower: 1, elementDmg: 1, airDmg: 1, heavyDmg: 1, launcherDmg: 1, credits: 1, xpMul: 1, shield: 0, regen: 0,
};


export class Player {
  x = 0; y = 0; z = 0; vz = 0; vx = 0; vy = 0;
  r = 5;
  face = 0;
  /** Zielrichtung (Maus/Stick) */
  aim = 0;
  hp = 100; maxHp = 100;
  shieldHp = 0;
  state: PState = 'move';
  st = 0;
  /** Aktueller Hieb (Daten) und Index in der Kette */
  step: AttackStep | null = null;
  chainIdx = -1;
  chainGrace = 0;
  hitIdx = 0;
  swing = 0;
  airHits = 0;
  /** Unverwundbar bis (Weltzeit) */
  iframes = 0;
  dashCharges = 2;
  dashRecharge = 0;
  dashT = 0;
  dashDx = 0; dashDy = 0;
  dashSx = 0; dashSy = 0;
  threat = 0;
  threatId = -1;
  overclock = 0;
  counter = 0;
  counterId = -1;
  /** Getragene Nahkampfwaffe */
  melee!: MeleeDef;
  combo = 0;
  comboT = 0;
  style = 0;
  rank = 0;
  lastMoves: string[] = [];
  heavyHold = 0;
  /** Laufende Fähigkeit (Darstellung) */
  skillAnim = '';
  /** Ziel der Fähigkeit/des Finishers */
  targetId = -1;
  hurtT = 0;
  /** Laufende Aufladung des schweren Hiebs 0..1 */
  charge = 0;
  stats: PlayerStats = { ...BASE_STATS };
  /** Statistik für Wertung und Erfolge */
  dmgTaken = 0; hitsTaken = 0; perfects = 0; finishers = 0; maxCombo = 0; kills = 0; launches = 0; airHitsTotal = 0;
  styleTotal = 0;
  dashes = 0; counters = 0;
}

export class Enemy {
  alive = false;
  idx = 0;
  def!: EnemyDef;
  x = 0; y = 0; z = 0; vz = 0; vx = 0; vy = 0;
  r = 6;
  face = 0;
  hp = 1; maxHp = 1;
  armor = 0;
  speed = 1;
  affixes: AffixId[] = [];
  elite = false;
  state = 'idle';
  st = 0;
  atk = 0;
  atkCd = 0;
  tx = 0; ty = 0;
  /** Taumeln (kann nicht handeln) */
  stagger = 0;
  /** Status-Effekte: verbleibende Zeit */
  stun = 0; shock = 0; slow = 0; marked = 0;
  overload = 0;
  shockTick = 0;
  /** Jonglieren in der Luft */
  juggle = 0;
  smashed = false;
  homeX = 0; homeY = 0; homeFace = 0;
  lastSwing = -1;
  flash = 0;
  spawnT = 0;
  /** Weltzeit des letzten Treffers (Finisher-Anzeige) */
  hitT = -9;
  /** Freie Zahlen für die KI */
  a = 0; b = 0; c = 0;
  phaseOut = 0;
  /** Boss-Daten */
  boss: BossDef | null = null;
  bossPhase = 0;
  bossAtk = 0;
  dmgDealtBy = 0;
  reset_(): void {
    this.z = this.vz = this.vx = this.vy = 0; this.stun = this.shock = this.slow = this.marked = 0; this.overload = 0;
    this.stagger = 0; this.juggle = 0; this.smashed = false; this.flash = 0; this.spawnT = 0;
    this.a = this.b = this.c = 0; this.phaseOut = 0; this.boss = null; this.bossPhase = 0; this.bossAtk = 0; this.affixes = []; this.elite = false;
    this.state = 'idle'; this.st = 0; this.atk = 0; this.atkCd = 0; this.lastSwing = -1; this.hitT = -9;
    this.dmgDealtBy = 0; this.shockTick = 0;
  }
  get statusList(): StatusId[] {
    const l: StatusId[] = [];
    if (this.stun > 0) l.push('stun'); if (this.shock > 0) l.push('shock'); if (this.overload > 0) l.push('overload');
    if (this.slow > 0) l.push('slow'); if (this.marked > 0) l.push('marked');
    return l;
  }
}

export type ProjKind = 'bolt' | 'laser' | 'wave' | 'bomb' | 'ring' | 'plasma' | 'orb';
export class Proj {
  alive = false;
  kind: ProjKind = 'bolt';
  x = 0; y = 0; vx = 0; vy = 0; z = 6;
  r = 3;
  dmg = 0;
  life = 0;
  t = 0;
  /** 0 Gegner-Geschoss, 1 Spieler */
  team = 0;
  pierce = 0;
  color = 0;
  /** Bereits getroffen (für durchschlagende Geschosse) */
  hitMask = 0;
  data = 0;
  owner = -1;
  tx = 0; ty = 0;
}

export type AreaKind =
  | 'tornado' | 'magnet' | 'bolt' | 'storm' | 'mine' | 'telegraph' | 'blast' | 'trail' | 'ring';
export class Area {
  alive = false;
  kind: AreaKind = 'blast';
  x = 0; y = 0; r = 10;
  vx = 0; vy = 0;
  t = 0;
  life = 1;
  dmg = 0;
  team = 1;
  tick = 0;
  pull = 0;
  /** Freie Zahlen / Merker */
  a = 0; b = 0;
  flags = 0;
  color = 0;
  owner = -1;
  /** Form der Warnanzeige: 0 Kreis, 1 Linie (a = Winkel, b = Länge), 2 Kegel */
  shape = 0;
}

/** Trugbild (vom Dash): lenkt ab, explodiert, betäubt oder kämpft */
export class Ghost {
  alive = false;
  x = 0; y = 0; face = 0;
  life = 0;
  max = 0;
  mode = 0;
  anim = 'dash';
  t = 0;
  hitCd = 0;
  /** Von einer Fähigkeit beschworen statt vom Dash */
  clone = false;
  dmg = 0;
}

export type PickupKind = 'credits' | 'scrap' | 'hp';
export class Pickup {
  alive = false;
  kind: PickupKind = 'credits';
  x = 0; y = 0; z = 0; vz = 0; vx = 0; vy = 0;
  v = 1;
  t = 0;
  /** vom Magnet erfasst: fliegt der Spielerfigur bis zum Einsammeln nach */
  pull = false;
}

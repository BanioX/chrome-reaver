/**
 * Die Welt eines Raums: Spielerfigur, Gegner, Geschosse, Flächen, Wracks und Beute in festen Pools mit Freiliste
 * und dichter Aktiv-Liste (Design 8). Feste Schrittweite (1/60 s). Hitstop friert alles kurz ein, Zeitlupe kommt aus
 * vier Wunsch-Plätzen (combat/slowmo.ts), das Perfekt-Ausweichen verlangsamt nur die Gegner.
 * Die Spielerfigur liest ihre Werte NUR aus dem Kit. Schaden läuft NUR über applyDamage (damage.ts).
 * Kein Phaser, kein DOM: dieselbe Logik läuft in Tests, Simulation und im Spiel.
 */
import { Rng } from './rng';
import { FxBuffer } from './fx';
import { Grid } from './spatial';
import { Level, T_FREE } from './level';
import type { RoomLayout } from './roomgen';
import { updateHazards } from './hazards';
import { Player, Enemy, Proj, Area, Ghost, Pickup, Wreck, DropReq, FieldItem, type AreaKind, type ProjKind, type PickupKind, type DropKind } from './entities';
import { ACTOR_NONE, ACTOR_PLAYER, FROMS, HF, newDamageResult, newHit, resetHit, type ActorRef, type AffixId, type DamageResult, type GearRef, type Hit, type Kit, type FoeDef as EnemyDef, type LegacyStatusId, type ItemSeed } from './types';
import { isSig } from './units';
import { InputBuffer, emptyIntent, type Intent } from './intent';
import { TAU, dist2 } from './math';
import { canBeElite, enemyById } from '../data/enemies';
import { affixSpawn } from './affixes';
import { updateEnemy } from './ai';
import { updateAreas, updateProjs, updateGhosts } from './primitives';
import { applyStatus, tickStatus } from './status';
import { Pool } from './world_pool';
import { bumpGen, setupEnemy } from './actors';
import { applyDamage } from './damage';
import { killEnemy as killEnemyImpl } from './combat/kill';
import { tickEnemyPools } from './combat/posture';
import { updatePlayer, setKit as applyKit } from './combat/player';
import { routeHands } from './combat/hands';
import { updateSlow } from './combat/slowmo';
import { Cast, Summon } from './abilities/entities';
import { updateAbilities, useAbility } from './abilities';
import { beginEffectTick, tickBuffs } from './effects';
import { tickPlayerStates } from './status';
import { trig, T } from './combat/triggers';
import { FIELD_ITEM, ABILITY_EXEC, DIFFICULTY, GRAVITY, LEGACY_POSTURE, PERFECT_SLOWMO, PERFECT_WARN, POOL, SLOWMO_SLOTS, SPAWN_GRACE, SPAWN_GRACE_JITTER } from '../data/balance';

export { GRAVITY };
export const MAX_ENEMIES = POOL.enemies;
export const MAX_PROJ = POOL.projs;
/** Anteil der Gegner-Credits, der als Münzen fällt */
export const LOOT_CREDITS = 0.4;
/** Beute: Sperrzeit nach dem Fallen, Magnet-Radius, Mindesttempo im Flug, Einsammel-Radius, Lebensdauer (s) */
export const PICKUP_DELAY = 0.3, PICKUP_MAGNET = 120, PICKUP_PULL = 240, PICKUP_REACH = 16, PICKUP_LIFE = 30;

export interface Difficulty { id: string; enemyHp: number; enemyDmg: number; playerDmg: number; aggression: number; }
export const DIFFICULTIES: Difficulty[] = (['easy', 'normal', 'hard'] as const).map((id) => ({ id, ...DIFFICULTY[id] }));

export interface WorldOpts {
  seed: number;
  /** Das ausgerüstete Kit (einzige Quelle der Spielerwerte) */
  kit: Kit;
  diff?: Difficulty;
  maxEnemies?: number;
  /** Trefferstopp-Stärke 0..1 (Einstellung) */
  hitstopScale?: number;
  /** Zielhilfe 0..1 (Einstellung) */
  assist?: number;
  /** Härte (nach der Tiefe im Einsatz) und Bedrohung des Raums (Lebenspunkte der Gegner) */
  hard?: number;
  threat?: number;
  /** Regeln (Protokolle, später) */
  rules?: string[];
  /** Einstellung "Ladeschuss automatisch" (Standard an): Feuer verbraucht Ladung für Ladeschüsse */
  autoCharged?: boolean;
  /** Spielerfigur nimmt keinen Schaden (Stresstest) */
  immune?: boolean;
}

/** Legacy hit description of the inherited primitives; converted to a Hit by World.hitEnemy */
export interface HitInfo {
  kind: 'slash' | 'skill' | 'dash' | 'dot' | 'ghost' | 'finisher';
  mult: number;
  dir: number;
  x: number; y: number;
  base?: number;
  knock?: number;
  stagger?: number;
  launch?: number;
  smash?: boolean;
  crit?: boolean;
  counter?: boolean;
  pierce?: number;
  status?: LegacyStatusId;
  statusT?: number;
  statusV?: number;
  unblockable?: boolean;
  color?: number;
  move?: string;
  style?: number;
  posture?: number;
}
const KIND_FROM: Record<HitInfo['kind'], number> = { slash: 0, skill: 2, dash: 0, dot: 4, ghost: 3, finisher: 6 };

export class World {
  time = 0;
  /** Echtzeit (läuft auch im Hitstop) */
  real = 0;
  frame = 0;
  readonly rng: Rng;
  readonly fx = new FxBuffer();
  readonly player = new Player();
  readonly enemyPool = new Pool<Enemy>(POOL.enemies, (i) => { const e = new Enemy(); e.idx = i; return e; });
  readonly projPool = new Pool<Proj>(POOL.projs, (i) => { const q = new Proj(); q.idx = i; return q; });
  readonly areaPool = new Pool<Area>(POOL.areas, (i) => { const a = new Area(); a.idx = i; return a; });
  readonly pickupPool = new Pool<Pickup>(POOL.pickups, () => new Pickup());
  readonly wreckPool = new Pool<Wreck>(POOL.wrecks, () => new Wreck());
  /** Gegenstände im Feld (Beute-Schicht legt sie mit dropItem ab) */
  readonly itemPool = new Pool<FieldItem>(POOL.items, () => new FieldItem());
  readonly fieldItems = this.itemPool.items;
  /** Aufgehobene Gegenstände dieses Raums (die Spiel-Schicht holt sie mit takeFound ab und legt sie in den Spielstand) */
  readonly found: ItemSeed[] = [];
  /** Laufende Fähigkeiten (alle Arten, auch Felder und Fallen) und Beschwörungen */
  readonly castPool = new Pool<Cast>(ABILITY_EXEC.casts, (i) => { const c = new Cast(); c.idx = i; return c; });
  readonly summonPool = new Pool<Summon>(ABILITY_EXEC.summons, (i) => { const s = new Summon(); s.idx = i; return s; });
  readonly casts = this.castPool.items;
  readonly summons = this.summonPool.items;
  /** Effekt-Laufzeit: Ausführungen in diesem Schritt, verworfene (Deckel EFFECT_CAP), Ausführungen gesamt */
  effRun = 0; effDropped = 0; effTotal = 0;
  /** Alle Plätze (auch tote) für Darstellung und alte Schleifen; heisse Pfade laufen über pool.act */
  readonly enemies = this.enemyPool.items;
  readonly projs = this.projPool.items;
  readonly areas = this.areaPool.items;
  readonly pickups = this.pickupPool.items;
  readonly wrecks = this.wreckPool.items;
  readonly ghosts: Ghost[] = [];
  /** Beute-Wünsche (Ring), die die Beute-Schicht mit takeDrop() abholt */
  readonly dropQ: DropReq[] = [];
  dropHead = 0; dropTail = 0;
  readonly grid: Grid;
  readonly buffer = new InputBuffer();
  intent: Intent = emptyIntent();
  /** the routed intent of this step (combat/hands.ts) */
  private readonly routed: Intent = emptyIntent();
  hitstop = 0;
  /** Einstellungen: Trefferstopp-Stärke, Zielhilfe, Ladeschuss automatisch */
  hitstopK = 1;
  assistK = 1;
  autoCharged = true;
  immune = false;
  /**
   * Teil 2.4: tearPick = the finisher offers the worn parts to choose from (on for a human player; the bot and the sim
   * tear the first part at once); autoTarget = the old wide aim assist for shots without a pointer (off: at most
   * AIM_ASSIST.small rad, aim by hand)
   */
  tearPick = false;
  autoTarget = true;
  /** Globale Zeitlupe: wirksamer Faktor und vier Wunsch-Plätze (Echtzeit) */
  slow = 1;
  readonly slowScale = new Float32Array(SLOWMO_SLOTS);
  readonly slowLeft = new Float32Array(SLOWMO_SLOTS);
  /** Gegner eingefroren (Stillstand) */
  freezeT = 0;
  maxEnemies: number;
  alive = 0;
  /** Anzahl lebender Relais (Bufft Nachbarn; 0 = Prüfung überspringen) */
  /** attack tokens in use this tick (ATTACK_TOKENS caps how many enemies attack the player at once) */
  tokens = 0;
  diff: Difficulty;
  hard: number; threat: number;
  readonly rules: string[];
  /** Kamera-Wünsche an die Darstellung */
  shake = 0;
  zoomPunch = 0;
  focusT = 0; focusX = 0; focusY = 0;
  /** Statistik */
  kills = 0; creditsGot = 0; scrapGot = 0; xpGot = 0;
  /** Schaden der Spielerseite nach Quelle (FROMS) */
  /** pool points taken off enemies per weapon family since the last booking (mastery XP, MASTERY_FAMILIES order) */
  readonly famXp = new Float64Array(5);
  readonly dmgBy = new Float64Array(FROMS.length);
  /** part of dmgBy: charged shots (HF.CHARGED) and ranged abilities (simulation, design 9) */
  dmgCharged = 0; dmgRangedAb = 0;
  /** part of dmgBy: charged heavies (melee hits with HF.CHARGED, Teil 2.3) */
  dmgHeavyCharged = 0;
  /** Wer die Spielerfigur zuletzt traf: Akteur, Gegnerart, Angriff ("Zerstoert durch") */
  lastHitBy: ActorRef = ACTOR_NONE; lastHitDef = ''; lastHitMove = '';
  /** Vorbelegter Treffer und Ergebnis (applyDamage); nie über einen Aufruf hinaus festhalten */
  readonly hit: Hit = newHit();
  readonly res: DamageResult = newDamageResult();
  /** Beim Kill (für Arena, Erfolge) */
  onKill: ((e: Enemy) => void) | null = null;
  /** Room of a mission (cover, hazards, doors); null in the old test arena */
  room: RoomLayout | null = null;
  /** walk-over pickup of field items (old arena); missions turn it off: items are offers (design 4.3) */
  autoPickup = true;
  private readonly tmp = [0, 0];
  constructor(readonly level: Level, opts: WorldOpts) {
    this.rng = new Rng(opts.seed);
    this.diff = opts.diff ?? DIFFICULTIES[1];
    this.maxEnemies = opts.maxEnemies ?? 170;
    this.hitstopK = opts.hitstopScale ?? 1; this.assistK = opts.assist ?? 1;
    this.hard = opts.hard ?? 1; this.threat = opts.threat ?? 1; this.rules = opts.rules ?? [];
    this.autoCharged = opts.autoCharged ?? true; this.immune = !!opts.immune;
    for (let i = 0; i < 24; i++) this.ghosts.push(new Ghost());
    for (let i = 0; i < POOL.dropQ; i++) this.dropQ.push(new DropReq());
    this.grid = new Grid(level.w, level.h, 32, POOL.enemies);
    const p = this.player;
    applyKit(this, opts.kit, true);
    p.x = level.sx; p.y = level.sy;
  }

  // ------------------------------------------------------------------ Schritt
  step(dt: number, intent: Intent): void {
    this.real += dt;
    // two hands (R1): the device buttons become melee and gun intents by the weapons in the hands
    intent = routeHands(this, intent, this.routed);
    this.intent = intent;
    this.buffer.feed(intent, this.real);
    this.shake = Math.max(0, this.shake - dt * 14);
    this.zoomPunch = Math.max(0, this.zoomPunch - dt * 3);
    if (this.focusT > 0) this.focusT -= dt;
    updateSlow(this, dt);
    if (this.hitstop > 1e-6) { if (this.hitstopK <= 0.01) this.hitstop = 0; else { this.hitstop -= dt / this.hitstopK; return; } } else this.hitstop = 0;
    const sdt = dt * this.slow;
    this.time += sdt;
    this.frame++;
    this.enemyPool.compact(); this.projPool.compact(); this.areaPool.compact(); this.pickupPool.compact(); this.itemPool.compact();
    this.castPool.compact(); this.summonPool.compact();
    beginEffectTick(this);
    const p = this.player;
    tickBuffs(this, sdt);
    tickPlayerStates(this, sdt);
    if (p.state !== 'dead') {
      if (intent.ab1) useAbility(this, 0);
      if (intent.ab2) useAbility(this, 1);
      if (intent.ab3) useAbility(this, 2);
      if (intent.ab4) useAbility(this, 3);
    }
    updatePlayer(this, sdt);
    // Gegner: Perfekt-Ausweichen verlangsamt nur sie, im Finisher handeln sie nicht
    const frozen = this.freezeT > 0 || p.state === 'finisher';
    const edt = frozen ? 0 : sdt * (p.overclock > 0 ? PERFECT_SLOWMO.scale : 1);
    if (this.freezeT > 0) this.freezeT -= dt;
    const pool = this.enemyPool, act = pool.act, it = pool.items;
    this.grid.clear();
    let n = 0, tokens = 0;
    for (let k = 0; k < pool.n; k++) { const e = it[act[k]]; if (!e.alive) continue; this.grid.insert(e.idx, e.x, e.y); n++; tokens += e.token; }
    this.alive = n; this.tokens = tokens;
    for (let k = 0; k < pool.n; k++) {
      const e = it[act[k]];
      if (!e.alive) continue;
      tickEnemyPools(this, e, edt);
      tickStatus(this, e, edt);
      if (e.alive) updateEnemy(this, e, edt);
    }
    this.separate();
    updateAbilities(this, sdt);
    updateProjs(this, edt, sdt);
    updateAreas(this, sdt);
    updateGhosts(this, sdt);
    this.updatePickups(sdt);
    this.updateItems(sdt);
    if (this.room) updateHazards(this, edt);
  }

  // ------------------------------------------------------------------ Pools
  spawnEnemy(id: string | EnemyDef, x: number, y: number, o: { affixes?: AffixId[]; spawnT?: number; elite?: boolean; variant?: number } = {}): Enemy | null {
    const def = typeof id === 'string' ? foeById(id) : id;
    const e = this.enemyPool.alloc();
    if (!e) return null;
    e.reset_();
    bumpGen(e);
    e.alive = true;
    e.def = def;
    e.x = x; e.y = y; e.r = def.r;
    e.homeX = x; e.homeY = y;
    e.face = this.rng.range(-Math.PI, Math.PI);
    e.homeFace = e.face;
    const eliteOk = canBeElite(def);
    e.affixes = eliteOk ? o.affixes ?? [] : [];
    e.elite = eliteOk && (e.affixes.length > 0 || !!o.elite);
    e.speed = 1;
    setupEnemy(this, e, def, e.elite, !!def.boss, o.variant);
    affixSpawn(this, e);
    e.spawnT = o.spawnT ?? 0.45;
    e.z = def.hover ?? 0;
    // spawn grace: no attack right after appearing
    e.atkCd = (SPAWN_GRACE + this.rng.range(0, SPAWN_GRACE_JITTER)) / this.diff.aggression;
    this.grid.insert(e.idx, x, y); // findable before the next rebuild
    this.fx.emit('spawn', x, y, 0, e.spawnT, def.id, 0, 0, 0, 0, e.idx);
    return e;
  }

  proj(kind: ProjKind, x: number, y: number, vx: number, vy: number, dmg: number, team: number, life: number, r = 3, color = 0): Proj | null {
    const q = this.projPool.alloc();
    if (!q) return null;
    q.alive = true; q.kind = kind; q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.dmg = dmg; q.team = team; q.life = life; q.t = 0; q.r = r;
    q.color = color; q.pierce = 0; q.nHit = 0; q.data = 0; q.owner = ACTOR_NONE; q.home = ACTOR_NONE; q.z = 6;
    q.posture = 0; q.type = 0; q.from = team === 1 ? 1 : 1; q.flags = 0; q.knock = 70; q.status = -1; q.statusT = 0; q.statusChance = 0; q.shot = 0;
    q.tags = 0; q.ability = -1; q.abFlags = 0; q.proc = 0; q.fam = -1;
    return q;
  }
  area(kind: AreaKind, x: number, y: number, r: number, life: number, dmg = 0, team = 1): Area | null {
    const a = this.areaPool.alloc();
    if (!a) return null;
    a.alive = true; a.kind = kind; a.x = x; a.y = y; a.r = r; a.life = life; a.t = 0; a.dmg = dmg; a.team = team;
    a.vx = a.vy = 0; a.tick = 0; a.pull = 0; a.a = a.b = 0; a.flags = 0; a.color = 0; a.owner = -1; a.shape = 0;
    return a;
  }
  ghost(x: number, y: number, face: number, life: number, mode: number, clone = false, dmg = 0): Ghost | null {
    let g: Ghost | null = null;
    for (const c of this.ghosts) if (!c.alive) { g = c; break; }
    if (!g) { g = this.ghosts[0]; for (const c of this.ghosts) if (c.life < g.life) g = c; }
    g.alive = true; g.x = x; g.y = y; g.face = face; g.life = g.max = life; g.mode = mode; g.t = 0; g.hitCd = 0.3; g.clone = clone; g.dmg = dmg;
    return g;
  }
  drop(kind: PickupKind, x: number, y: number, v: number): void {
    const q = this.pickupPool.alloc();
    if (!q) return;
    q.alive = true; q.pull = false; q.kind = kind; q.x = x; q.y = y; q.v = v; q.t = 0; q.z = 4; q.vz = this.rng.range(90, 150);
    const a = this.rng.range(0, TAU), s = this.rng.range(20, 60);
    q.vx = Math.cos(a) * s; q.vy = Math.sin(a) * s;
  }
  /** Wrack an der Stelle eines zerstörten Gegners (volle Liste: das älteste wird ersetzt) */
  wreck(e: Enemy): Wreck {
    let r = this.wreckPool.alloc();
    if (!r) { r = this.wrecks[0]; for (const c of this.wrecks) if (c.t < r.t) r = c; }
    r.alive = true; r.def = e.def.id; r.variant = e.variant; r.x = e.x; r.y = e.y; r.face = e.face; r.partMask = e.partMask; r.revived = false; r.t = this.time;
    return r;
  }
  /** Beute-Wunsch anhängen (Ring; ist er voll, fällt der älteste weg). Kein Würfeln hier. */
  pushDrop(kind: DropKind, e: Enemy, gearIdx: number): DropReq {
    const d = this.dropQ[this.dropHead % this.dropQ.length];
    this.dropHead++;
    if (this.dropHead - this.dropTail > this.dropQ.length) this.dropTail = this.dropHead - this.dropQ.length;
    d.kind = kind; d.x = e.x; d.y = e.y; d.enemy = e.def.id; d.ttk = e.prof.ttk; d.elite = e.elite;
    d.gear = e.gear as readonly GearRef[]; d.gearIdx = gearIdx; d.partMask = e.partMask; d.t = this.time;
    d.part = ''; d.sig = false; d.at = 0;
    return d;
  }
  /** Nächster offener Beute-Wunsch oder null (der Datensatz wird beim nächsten pushDrop wiederverwendet) */
  takeDrop(now = this.time): DropReq | null {
    if (this.dropTail >= this.dropHead) return null;
    // in order: a request still in flight (torn part) holds the ones behind it for a moment
    if (this.dropQ[this.dropTail % this.dropQ.length].at > now) return null;
    return this.dropQ[this.dropTail++ % this.dropQ.length];
  }

  // ------------------------------------------------------------------ Abfragen
  /** Gegner im Umkreis: fn pro Treffer, true = abbrechen (alte Pfade; neue nutzen nearInto) */
  near(x: number, y: number, r: number, fn: (e: Enemy) => boolean | void): void {
    const buf = this.qbufs[Math.min(3, this.depth++)];
    const n = this.nearInto(x, y, r, buf);
    for (let k = 0; k < n; k++) if (fn(this.enemies[buf[k]]) === true) break;
    this.depth--;
  }
  /** Puffer für verschachtelte near()-Aufrufe */
  private readonly qbufs = [0, 1, 2, 3].map(() => new Int32Array(POOL.enemies));
  private depth = 0;
  /**
   * Indizes lebender Gegner, deren Kreis (x, y, r) berührt, in `out` (ohne Closure). Liefert die Anzahl.
   * `out` darf nicht der interne Puffer eines laufenden near() sein.
   */
  nearInto(x: number, y: number, r: number, out: Int32Array): number {
    const g = this.grid, cand = this.cand;
    const m = g.queryInto(x, y, r + 16, cand);
    let n = 0;
    for (let k = 0; k < m && n < out.length; k++) {
      const e = this.enemies[cand[k]];
      if (!e.alive) continue;
      const rr = r + e.r;
      if (dist2(x, y, e.x, e.y) <= rr * rr) out[n++] = e.idx;
    }
    return n;
  }
  private readonly cand = new Int32Array(POOL.enemies);
  nearest(x: number, y: number, r: number, filter?: (e: Enemy) => boolean): Enemy | null {
    const buf = this.nbuf;
    const n = this.nearInto(x, y, r, buf);
    let best: Enemy | null = null, bd = r * r;
    for (let k = 0; k < n; k++) {
      const e = this.enemies[buf[k]];
      if (filter && !filter(e)) continue;
      const d = dist2(x, y, e.x, e.y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  hostile(e: Enemy): boolean { return e.alive && e.spawnT <= 0.2; }
  targetable(e: Enemy): boolean { return e.alive && e.phaseOut <= 0; }

  private separate(): void {
    const lvl = this.level, out = this.tmp, pool = this.enemyPool, buf = this.sepBuf;
    for (let k = 0; k < pool.n; k++) {
      const e = pool.items[pool.act[k]];
      if (!e.alive || e.def.speed <= 0 || e.def.mass >= 50) continue;
      const n = this.nearInto(e.x, e.y, e.r + 12, buf);
      for (let j = 0; j < n; j++) {
        const o = this.enemies[buf[j]];
        if (o.idx <= e.idx || o.def.mass >= 50) continue;
        const dx = o.x - e.x, dy = o.y - e.y, rr = e.r + o.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 < 1e-4) continue;
        const d = Math.sqrt(d2), push = (rr - d) * 0.5;
        const wa = o.def.mass / (e.def.mass + o.def.mass), wb = 1 - wa;
        e.x -= (dx / d) * push * wa * 1.6; e.y -= (dy / d) * push * wa * 1.6;
        o.x += (dx / d) * push * wb * 1.6; o.y += (dy / d) * push * wb * 1.6;
      }
      if (lvl.collide(e.x, e.y, e.r, out, false, !!e.def.fly && e.z > 4)) { e.x = out[0]; e.y = out[1]; }
    }
  }
  private readonly sepBuf = new Int32Array(64);
  private readonly nbuf = new Int32Array(128);

  private updatePickups(dt: number): void {
    const p = this.player, pool = this.pickupPool;
    for (let k = 0; k < pool.n; k++) {
      const q = pool.items[pool.act[k]];
      if (!q.alive) continue;
      q.t += dt;
      const d2 = dist2(q.x, q.y, p.x, p.y);
      const mag = PICKUP_MAGNET * p.stats.magnet;
      if (!q.pull && q.t > PICKUP_DELAY && d2 < mag * mag && p.state !== 'dead') q.pull = true;
      if (q.pull) {
        // Magnet: immer schneller als die Spielerfigur, beschleunigt mit der Zeit, bleibt dran bis zum Einsammeln
        const d = Math.sqrt(d2) || 1, s = Math.max(PICKUP_PULL, Math.hypot(p.vx, p.vy) * 1.5) + q.t * 60;
        const f = Math.min(1, (s * dt) / d);
        q.x += (p.x - q.x) * f; q.y += (p.y - q.y) * f;
        q.z += (6 - q.z) * Math.min(1, dt * 8);
      } else {
        q.vz -= GRAVITY * 0.8 * dt; q.z += q.vz * dt;
        if (q.z <= 0) { q.z = 0; q.vz = Math.abs(q.vz) > 40 ? -q.vz * 0.35 : 0; q.vx *= 0.6; q.vy *= 0.6; }
        q.x += q.vx * dt; q.y += q.vy * dt;
      }
      if (dist2(q.x, q.y, p.x, p.y) < PICKUP_REACH * PICKUP_REACH && p.state !== 'dead') this.collect(q);
      else if (!q.pull && q.t > PICKUP_LIFE) q.alive = false;
    }
  }

  /**
   * Field swap (design 1.6, 4.3): equip a new kit mid-fight. Keeps the structure ratio, the charge and the cooldowns
   * of abilities that stay in their slot; a slot whose ability changed is ready at once.
   */
  setKit(kit: Kit): void {
    const p = this.player, old = p.kit.abilities;
    applyKit(this, kit, false);
    for (let k = 0; k < 4; k++) if ((old[k]?.id ?? '') !== (kit.abilities[k]?.id ?? '')) p.abCd[k] = 0;
    this.fx.emit('equip', p.x, p.y, 0, 0);
  }

  /**
   * Gegenstand im Feld ablegen (springt kurz hoch). Ist der Pool voll, geht der Fund direkt in `found` (die Tasche),
   * damit kein Wurf verloren geht; dann null.
   */
  dropItem(seed: ItemSeed, x: number, y: number): FieldItem | null {
    const q = this.itemPool.alloc();
    if (!q) { this.found.push(seed); this.fx.emit('pickup', x, y, 0, 1, 'item'); return null; }
    // never leave an item inside a wall: nudge it to the nearest free spot (fixed ring search, no rng)
    if (!this.freeSpot(x, y)) {
      search: for (let r = 8; r <= 64; r += 8) for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
        if (this.freeSpot(nx, ny)) { x = nx; y = ny; break search; }
      }
    }
    q.alive = true; q.seed = seed; q.x = x; q.y = y; q.z = 2; q.vz = 120; q.t = 0;
    this.fx.emit('itemDrop', x, y, 0, 0, isSig(seed) ? 'signature' : 'normal');
    return q;
  }
  private freeSpot(x: number, y: number): boolean {
    const l = this.level;
    return l.tileAt(x, y) === T_FREE && l.tileAt(x + 6, y) === T_FREE && l.tileAt(x - 6, y) === T_FREE && l.tileAt(x, y + 6) === T_FREE && l.tileAt(x, y - 6) === T_FREE;
  }
  private updateItems(dt: number): void {
    const p = this.player, pool = this.itemPool, r2 = FIELD_ITEM.reach * FIELD_ITEM.reach;
    for (let k = 0; k < pool.n; k++) {
      const q = pool.items[pool.act[k]];
      if (!q.alive) continue;
      q.t += dt;
      if (q.z > 0 || q.vz > 0) { q.vz -= GRAVITY * 0.8 * dt; q.z = Math.max(0, q.z + q.vz * dt); if (q.z === 0) q.vz = 0; }
      if (this.autoPickup && q.t > FIELD_ITEM.delay && p.state !== 'dead' && dist2(q.x, q.y, p.x, p.y) < r2) this.takeItem(q);
    }
  }
  /** Gegenstand aufheben: in `found`, Effekte mit Auslöser pickup */
  takeItem(q: FieldItem): void {
    if (!q.alive || !q.seed) return;
    q.alive = false;
    this.found.push(q.seed);
    this.fx.emit('pickup', q.x, q.y, 0, 1, 'item');
    q.seed = null;
    trig(this, T.pickup, ACTOR_NONE, null, q.x, q.y);
  }
  /** Raum vorbei: alles Liegende wandert in `found` (design 4.2: "everything left on the floor goes into the bag") */
  sweepItems(): void { for (const q of this.fieldItems) if (q.alive) this.takeItem(q); }
  /** Aufgehobene Gegenstände abholen (leert die Liste) */
  takeFound(): ItemSeed[] { return this.found.splice(0, this.found.length); }

  /** Beute gutschreiben (Credits und Schrott mit Bonus aus den Werten) */
  collect(q: Pickup): void {
    const p = this.player;
    q.alive = false;
    if (q.kind === 'credits') this.creditsGot += Math.round(q.v * p.stats.creditFind);
    else if (q.kind === 'scrap') this.scrapGot += Math.round(q.v * p.stats.scrapFind);
    else if (q.kind === 'hp') { p.structure = Math.min(p.structureMax, p.structure + q.v); this.fx.emit('heal', p.x, p.y, 0, q.v); }
    this.fx.emit('pickup', q.x, q.y, 0, q.v, q.kind);
    trig(this, T.pickup, ACTOR_NONE, null, q.x, q.y);
  }

  /** Raum beginnt (Spiel ruft das beim Betreten): Effekte mit Auslöser roomStart */
  roomStart(): void { trig(this, T.roomStart, ACTOR_NONE, null, this.player.x, this.player.y); }

  /** Raum gewonnen: alle liegende Beute fliegt zur Spielerfigur */
  pullAll(): void { for (const q of this.pickups) if (q.alive && q.kind !== 'hp') { q.pull = true; q.t = Math.max(q.t, PICKUP_DELAY); } }
  /** Eingesammelte Beute; bei Sieg zählt auch alles, was noch liegt (fliegt danach sichtbar zur Spielerfigur) */
  loot(win: boolean): { credits: number; scrap: number } {
    const o = { credits: this.creditsGot, scrap: this.scrapGot };
    if (win) for (const q of this.pickups) if (q.alive) {
      if (q.kind === 'credits') o.credits += Math.round(q.v * this.player.stats.creditFind);
      else if (q.kind === 'scrap') o.scrap += q.v;
    }
    return o;
  }

  // ------------------------------------------------------------------ Treffer (Wege der Vorgänger-Stufe, alle über applyDamage)
  /** Ein Baustein der Spielerseite trifft einen Gegner. Liefert die abgezogenen Schichtpunkte. */
  hitEnemy(e: Enemy, h: HitInfo): number {
    if (!e.alive) return 0;
    const hit = resetHit(this.hit), k = this.player.kit;
    hit.attacker = ACTOR_PLAYER; hit.team = 1; hit.from = KIND_FROM[h.kind];
    hit.type = k.melee ? k.melee.dmgType : 0;
    hit.amount = (h.base ?? (k.melee ? k.melee.dmg : 10)) * h.mult;
    hit.posture = h.kind === 'dot' ? 0 : h.posture ?? LEGACY_POSTURE * Math.min(3, h.mult);
    let f = 0;
    if (h.kind === 'dot') f |= HF.DOT | HF.NO_COMBO | HF.NO_CRIT;
    if (h.unblockable) f |= HF.UNBLOCKABLE;
    if (h.crit === true) f |= HF.CRIT; else if (h.crit === false) f |= HF.NO_CRIT;
    if (h.counter) f |= HF.COUNTER;
    if (h.launch) f |= HF.LAUNCH;
    if (h.smash) f |= HF.SMASH;
    hit.flags = f;
    hit.x = h.x; hit.y = h.y; hit.dir = h.dir; hit.knock = h.knock ?? 0; hit.flinch = h.stagger ?? 0; hit.launch = h.launch ?? 0;
    hit.move = h.move ?? h.kind;
    const r = applyDamage(this, e.ref, hit);
    const dealt = r.dealt;
    if (h.status && !r.ignored && e.alive) applyStatus(this, e, h.status, h.statusT ?? 2, h.statusV ?? 1);
    return dealt;
  }

  /** Gegner zerstören (Wrack, Beute-Wunsch, Statistik). how: 0 normal, 1 Krit, 2 Finisher */
  killEnemy(e: Enemy, dir: number, how = 0): void { killEnemyImpl(this, e, dir, how); }

  /**
   * Ein Gegner (oder die Umgebung) trifft die Spielerfigur. `flags` HF-Bits (HF.TELE: angekündigt, nur diese
   * lösen ein Perfekt-Ausweichen aus). Liefert true, wenn der Treffer zählte.
   */
  hitPlayer(dmg: number, sx: number, sy: number, attacker: ActorRef, kind = 'melee', flags = 0, type = 2): boolean {
    const hit = resetHit(this.hit);
    hit.attacker = attacker; hit.team = 0; hit.from = 0; hit.type = type; hit.amount = dmg; hit.flags = flags;
    hit.x = sx; hit.y = sy; hit.dir = Math.atan2(this.player.y - sy, this.player.x - sx); hit.move = kind;
    return applyDamage(this, ACTOR_PLAYER, hit).ignored === 0;
  }

  /** Die Spielerfigur wurde gewarnt: ein angekündigter Angriff kommt gleich (Perfekt-Ausweichen beim Dash-Start) */
  warn(e: Enemy, t: number): void {
    const p = this.player;
    if (t <= PERFECT_WARN.before && dist2(p.x, p.y, e.x, e.y) < PERFECT_WARN.range * PERFECT_WARN.range) {
      p.threat = Math.max(p.threat, t + PERFECT_WARN.after); p.threatRef = e.ref;
    }
  }

  addShake(v: number): void { this.shake = Math.min(12, Math.max(this.shake, v)); }
}

/** Gegnerart nach Id */
export const foeById = (id: string): EnemyDef => enemyById(id);

/** Prüfsumme des Weltzustands (Determinismus-Test): gleiche Saat und Eingaben = gleicher Wert */
export function worldHash(w: World): number {
  let h = 2166136261;
  const mix = (v: number): void => { h = Math.imul(h ^ (Math.round(v * 1000) | 0), 16777619); };
  const p = w.player;
  mix(p.x); mix(p.y); mix(p.charge); mix(p.structure); mix(p.shield); mix(p.armor); mix(p.combo); mix(w.time);
  for (const e of w.enemies) if (e.alive) { mix(e.idx); mix(e.x); mix(e.y); mix(e.structure); mix(e.shield); mix(e.armor); mix(e.posture); mix(e.partMask); }
  for (const q of w.projs) if (q.alive) { mix(q.x); mix(q.y); mix(q.team); }
  mix(w.dropHead);
  return h >>> 0;
}

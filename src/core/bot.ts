/**
 * Combat bot (design 5.4): plays the player figure like a HUMAN of a given skill (src/data/bot.ts) for the simulation,
 * ?bot, tests and the trailer. It reads only what a player can see: enemies and their windups, telegraph areas,
 * projectiles, its own bars and cooldowns. Reaction delay on every new telegraph, timing error on dodges and parries,
 * aim error, missed chances.
 *
 * Play loop (profile 'mixed', the charge cycle of E-048): melee chains fill the bar, at `spendAt` it backs off to
 * `keep` px and holds fire until the bar is empty (strong rounds, ranged abilities), then goes back in. 'melee' never
 * shoots; 'ranged' keeps its distance and only strikes what stands in its face or is staggered; 'both' chains with
 * the fire button held all the time and never steps out. Heavies to stagger, finishers taken on staggered enemies.
 * Boss: works the free weak points (stands outside the zone and strikes inward), takes the prompted tear.
 *
 * Constructor: new Bot(skill = 0.8 | 'novice' | 'average' | 'good', seed = 1, profile = 'mixed').
 */
import { abilityCost } from './abilities';
import { strongCost } from './combat/charge';
import type { World } from './world';
import type { Intent } from './intent';
import { emptyIntent } from './intent';
import type { Enemy } from './entities';
import { TILE, T_FREE } from './level';
import { atkOf } from './ai';
import { finishable } from './combat/posture';
import { weakPoint } from './boss';
import { BOT_AIM_HOLD, BOT_DODGE_LEAD, BOT_PARRY_LEAD, BOT_PROFILES, BOT_SKILLS, BOT_SKILL_VALUE, type BotProfile, type BotProfileId, type BotSkill, type BotSkillId } from '../data/bot';
import { HOLD_T } from '../data/balance';

/** attacks a perfect dodge can answer (design 2.2); the bot dashes through these */
const DODGE_KINDS = new Set(['melee', 'charge', 'dashcut', 'slam', 'ring', 'explode', 'bomb']);
/** attacks it rather steps out of (lines and cones) */
const STEP_KINDS = new Set(['laser', 'cone', 'shot', 'burst']);

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** skill parameters of a numeric skill (0.4 novice .. 0.9 good, linear) or a named level */
export function botSkill(s: number | BotSkillId): BotSkill {
  if (typeof s === 'string') return BOT_SKILLS[s];
  const n = BOT_SKILLS.novice, g = BOT_SKILLS.good;
  const k = Math.max(0, Math.min(1, (s - BOT_SKILL_VALUE.novice) / (BOT_SKILL_VALUE.good - BOT_SKILL_VALUE.novice)));
  const out = {} as BotSkill;
  for (const key of Object.keys(n) as (keyof BotSkill)[]) out[key] = lerp(n[key], g[key], k);
  return out;
}

/** plan per enemy windup: 0 none, 1 dash, 2 parry, 3 ignore */
const P_NONE = 0, P_DASH = 1, P_PARRY = 2, P_IGNORE = 3, P_STEP = 4;
/** seconds a sidestep against a gun telegraph lasts */
const SIDESTEP_T = 0.5;

export class Bot {
  readonly sk: BotSkill;
  readonly prof: BotProfile;
  private i: Intent = emptyIntent();
  private holdT = 0;
  /** sidestep against a gun telegraph: time left and direction */
  private sideT = 0; private sideX = 0; private sideY = 0;
  /** current target: humans stay on it unless another one is clearly closer */
  private last: Enemy | null = null;
  private wander = 0;
  private presses = 0;
  /** mixed loop: true while spending the charge at range */
  private spending = false;
  /** mixed: release the fire button for one tick when the discharge starts (a fresh press arms strong rounds) */
  private release = false;
  /** aim error: current offset and when to roll the next */
  private aimOff = 0;
  private aimT = 0;
  /** per enemy pool index: windup seen at (world time), plan, lead (s of windup left when it acts), stagger roll */
  private seenAt = new Float64Array(0);
  private plan = new Uint8Array(0);
  private lead = new Float32Array(0);
  private finRoll = new Int8Array(0);
  /** telegraph areas: first seen at (world time) per area pool index */
  private areaSeen = new Float64Array(0);
  /** flow field from the goal (path around walls) */
  private field: Int16Array | null = null;
  private fieldTile = -1;
  private fieldT = -9;
  private dir = [0, 0];
  private tmp = [0, 0];
  private queue: Int32Array | null = null;
  /** statistics for the sim: dodges tried, parries tried, finishers skipped */
  dodges = 0; parries = 0; skipped = 0;

  constructor(skill: number | BotSkillId = 0.8, private seed = 1, readonly profile: BotProfileId = 'mixed') {
    this.sk = botSkill(skill);
    this.prof = BOT_PROFILES[profile];
    this.seed = (seed % 2147483646) + 1;
  }
  rnd(): number { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  /** roughly normal noise (sum of three uniforms), standard deviation sd */
  private noise(sd: number): number { return (this.rnd() + this.rnd() + this.rnd() - 1.5) * 2 * sd; }

  /** Direction to (tx, ty) around walls; close and free: straight */
  steer(w: World, tx: number, ty: number): number[] {
    const p = w.player, L = w.level, out = this.dir;
    const d = Math.hypot(tx - p.x, ty - p.y) || 1;
    out[0] = (tx - p.x) / d; out[1] = (ty - p.y) / d;
    if (d < 40) return out;
    const goal = Math.floor(ty / TILE) * L.cols + Math.floor(tx / TILE);
    if (goal < 0 || goal >= L.tiles.length) return out;
    if (!this.field || this.field.length !== L.tiles.length) this.field = new Int16Array(L.tiles.length);
    if (goal !== this.fieldTile || w.time - this.fieldT > 1.5) {
      this.fieldTile = goal; this.fieldT = w.time;
      const f = this.field; f.fill(32767);
      const q = this.queue && this.queue.length === L.tiles.length ? this.queue : (this.queue = new Int32Array(L.tiles.length));
      let h = 0, t = 0;
      f[goal] = 0; q[t++] = goal;
      while (h < t) {
        const c = q[h++], cx = c % L.cols, cy = (c / L.cols) | 0, nd = f[c] + 1;
        for (let k = 0; k < 4; k++) {
          const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
          if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) continue;
          const n = ny * L.cols + nx;
          if (L.tiles[n] !== T_FREE || f[n] <= nd) continue;
          f[n] = nd; q[t++] = n;
        }
      }
    }
    const f = this.field, cx = Math.floor(p.x / TILE), cy = Math.floor(p.y / TILE);
    let best = f[cy * L.cols + cx] ?? 32767, bx = 0, by = 0;
    if (best <= 1) return out;
    for (let k = 0; k < 8; k++) {
      const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dy = [0, 0, 1, -1, 1, -1, 1, -1][k];
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) continue;
      if (k >= 4 && (L.tiles[cy * L.cols + nx] !== 0 || L.tiles[ny * L.cols + cx] !== 0)) continue;
      const v = f[ny * L.cols + nx];
      if (v < best) { best = v; bx = dx; by = dy; }
    }
    if (bx || by) {
      const x2 = (cx + bx + 0.5) * TILE, y2 = (cy + by + 0.5) * TILE, d2 = Math.hypot(x2 - p.x, y2 - p.y) || 1;
      out[0] = (x2 - p.x) / d2; out[1] = (y2 - p.y) / d2;
    }
    return out;
  }

  private grow(n: number): void {
    if (this.seenAt.length >= n) return;
    this.seenAt = new Float64Array(n).fill(-1); this.plan = new Uint8Array(n); this.lead = new Float32Array(n); this.finRoll = new Int8Array(n);
  }

  /** Is (x, y) inside a telegraph area the bot has noticed (seen for at least its reaction time)? Returns its time left or -1 */
  private inTelegraph(w: World, x: number, y: number): number {
    let left = -1;
    for (let k = 0; k < w.areas.length; k++) {
      const a = w.areas[k];
      if (!a.alive || a.kind !== 'telegraph' || a.team !== 0) continue;
      if (w.time - this.areaSeen[k] < this.sk.react) continue;
      const dx = x - a.x, dy = y - a.y;
      let hit: boolean;
      if (a.shape === 1) {
        const ca = Math.cos(a.a), sa = Math.sin(a.a), along = dx * ca + dy * sa, side = -dx * sa + dy * ca;
        hit = along >= -a.r && along <= a.b + a.r && Math.abs(side) <= a.r + 8;
      } else if (a.shape === 2) {
        let da = Math.atan2(dy, dx) - a.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        hit = dx * dx + dy * dy <= (a.r + 8) ** 2 && Math.abs(da) <= a.b / 2 + 0.15;
      } else hit = dx * dx + dy * dy <= (a.r + 8) ** 2;
      if (hit) { const l = a.life - a.t; if (left < 0 || l < left) left = l; }
    }
    return left;
  }
  /** note when each telegraph area appeared (the reaction clock) */
  private watchAreas(w: World): void {
    if (this.areaSeen.length < w.areas.length) this.areaSeen = new Float64Array(w.areas.length).fill(-1);
    for (let k = 0; k < w.areas.length; k++) {
      const a = w.areas[k];
      if (!a.alive || a.kind !== 'telegraph') { this.areaSeen[k] = -1; continue; }
      if (this.areaSeen[k] < 0 || a.t < 0.02) this.areaSeen[k] = w.time;
    }
  }

  /** Abilities: one button per call, cooldown and charge respected; ranged ones aimed at the target */
  private abilities(w: World, i: Intent, t: Enemy, d: number, crowd: number, dt: number, spend: boolean): void {
    const p = w.player, ab = p.kit.abilities;
    if (this.rnd() > this.sk.abilities * dt * 4) return;
    for (let k = 0; k < 4; k++) {
      const a = ab[k];
      if (!a || p.abCd[k] > 0) continue;
      const ranged = a.src === 1;
      let want: boolean;
      if (ranged) want = (spend ? p.freeRanged || !this.prof.shoot || !p.kit.gun || p.charge >= p.stats.chargeMax * 0.6 : !this.prof.melee || p.charge >= p.stats.chargeMax * 0.95) && d > 40 && d < Math.max(140, a.range + 60) && (p.charge >= abilityCost(w, a) || p.freeRanged);
      else if (spend && this.prof.melee && p.kit.gun && !p.freeRanged) want = false; // discharging: the gun, no melee skill
      else want = this.prof.melee ? d < 70 && (crowd >= 2 || t.elite || !!t.boss || this.rnd() < 0.3) : d < 45 && crowd >= 2;
      if (!want) continue;
      i.point = true; i.px = t.x; i.py = t.y;
      if (k === 0) i.ab1 = true; else if (k === 1) i.ab2 = true; else if (k === 2) i.ab3 = true; else i.ab4 = true;
      return;
    }
  }

  think(w: World, dt: number): Intent {
    const i = this.i, p = w.player, sk = this.sk, pr = this.prof;
    i.attackP = i.attackR = i.launcher = i.slam = i.dash = i.interact = i.fireP = false;
    i.fire = false; i.attack = false;
    i.ab1 = i.ab2 = i.ab3 = i.ab4 = false; i.abHeld = 0;
    i.point = false; i.ax = i.ay = 0; i.mx = i.my = 0;
    this.grow(w.enemies.length);
    this.watchAreas(w);
    // 'both': the fire button is held all the time, whatever else happens; mixed: held while building (shots from
    // the shoulder and normal shots on the way in), released for one tick when the discharge starts
    if ((this.prof.both || (this.prof.spendAt > 0 && !this.spending)) && p.kit.gun) i.fire = true;
    if ((this.aimT -= dt) <= 0) { this.aimT = BOT_AIM_HOLD; this.aimOff = this.noise(sk.aim); }

    // --- look at the enemies: target, crowd, windups (reaction clock per windup)
    let best: Enemy | null = null, bd = 1e9, crowd = 0;
    let act = 0, actE: Enemy | null = null;
    for (const e of w.enemies) {
      const ix = e.idx;
      if (!e.alive || e.spawnT > 0) { this.seenAt[ix] = -1; this.plan[ix] = P_NONE; this.finRoll[ix] = 0; continue; }
      if (e.def.role === 'special') continue;
      let d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < 70) crowd++;
      if (d < 320 && !w.level.los(p.x, p.y, e.x, e.y)) d += 160;
      // windup: notice, react after sk.react, decide once
      if (e.state === 'windup' && !e.boss) {
        if (this.seenAt[ix] < 0) { this.seenAt[ix] = w.time; this.plan[ix] = P_NONE; }
        const a = atkOf(e), left = e.wind - e.st;
        const reach = a.range + e.r + 14 + (a.kind === 'charge' || a.kind === 'dashcut' ? 40 : 0);
        if (this.plan[ix] === P_NONE && w.time - this.seenAt[ix] >= sk.react) {
          const near = d < reach + 10;
          if (!near || (!DODGE_KINDS.has(a.kind) && !STEP_KINDS.has(a.kind)) || this.rnd() > sk.notice) this.plan[ix] = P_IGNORE;
          else if (a.kind === 'melee' && !a.unblockable && pr.melee && d < 40 && this.rnd() < sk.parry) { this.plan[ix] = P_PARRY; this.lead[ix] = BOT_PARRY_LEAD + this.noise(sk.timing); this.parries++; }
          else if (!DODGE_KINDS.has(a.kind)) { this.plan[ix] = P_STEP; this.lead[ix] = 0.25 + this.noise(sk.timing); }
          else { this.plan[ix] = P_DASH; this.lead[ix] = BOT_DODGE_LEAD + this.noise(sk.timing); this.dodges++; }
        }
        const pl = this.plan[ix];
        if ((pl === P_DASH || pl === P_PARRY || pl === P_STEP) && left <= this.lead[ix] && left > -0.05) { act = pl; actE = e; this.plan[ix] = P_IGNORE; }
      } else { this.seenAt[ix] = -1; this.plan[ix] = P_NONE; }
      if (e.staggerT <= 0) this.finRoll[ix] = 0;
      else if (this.finRoll[ix] === 0) { this.finRoll[ix] = this.rnd() < sk.finish ? 1 : -1; if (this.finRoll[ix] < 0) this.skipped++; }
      const fin = this.finRoll[ix] > 0 && finishable(e);
      const score = d - (e.def.priority ? 60 : 0) - (fin ? 80 : 0) - (e === this.last ? 45 : 0);
      if (score < bd) { bd = score; best = e; }
    }
    if (!best) {
      i.mx = Math.cos(this.wander += dt * 0.5) * 0.3; i.my = Math.sin(this.wander) * 0.3;
      return i;
    }
    const t = best;
    this.last = t;
    // aim point: the boss is struck at a weak point, the rest at the body
    let gx = t.x, gy = t.y, stand = -1;
    const rt = t.bossRt;
    if (rt) {
      let part = rt.prompt >= 0 && t.staggerT > 0 ? rt.prompt : -1;
      if (part < 0) for (let k = 0; k < 3; k++) if (rt.meterMax[k] > 0 && !(t.partMask & (1 << k))) { part = k; break; }
      if (part >= 0) {
        weakPoint(t, part, this.tmp);
        const ox = this.tmp[0] - t.x, oy = this.tmp[1] - t.y, ol = Math.hypot(ox, oy) || 1;
        gx = this.tmp[0] + (ox / ol) * 16; gy = this.tmp[1] + (oy / ol) * 16; stand = part;
      }
    }
    const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy) || 1, dEdge = d - t.r;
    const aim = Math.atan2(dy, dx) + this.aimOff;
    i.ax = Math.cos(aim); i.ay = Math.sin(aim);

    // --- react: a planned dodge or parry is due now
    if (act === P_DASH && p.dashCharges > 0 && actE) {
      const ex = actE.x - p.x, ey = actE.y - p.y, el = Math.hypot(ex, ey) || 1, side = this.rnd() < 0.5 ? 1 : -1;
      i.mx = (-ey / el) * side; i.my = (ex / el) * side; i.dash = true;
      return i;
    }
    if (act === P_STEP && actE) {
      const ex = actE.x - p.x, ey = actE.y - p.y, el = Math.hypot(ex, ey) || 1, side = this.rnd() < 0.5 ? 1 : -1;
      this.sideT = SIDESTEP_T; this.sideX = (-ey / el) * side; this.sideY = (ex / el) * side;
    }
    if (act === P_PARRY && actE) {
      const ex = actE.x - p.x, ey = actE.y - p.y, el = Math.hypot(ex, ey) || 1;
      i.ax = ex / el; i.ay = ey / el; i.attackP = true; i.attack = true;
      return i;
    }
    // --- telegraph areas (boss, bombs, pods): step out, dash out in the last moment
    const inT = this.inTelegraph(w, p.x, p.y);
    if (inT >= 0) {
      let ex = 0, ey = 0, bestL = 1e9;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2, x = p.x + Math.cos(a) * 60, y = p.y + Math.sin(a) * 60;
        if (!w.level.los(p.x, p.y, x, y) || this.inTelegraph(w, x, y) >= 0) continue;
        const l = Math.hypot(x - gx, y - gy);
        if (l < bestL) { bestL = l; ex = Math.cos(a); ey = Math.sin(a); }
      }
      if (ex || ey) {
        i.mx = ex; i.my = ey;
        if (inT < BOT_DODGE_LEAD + 0.05 && p.dashCharges > 0 && this.rnd() < sk.notice) i.dash = true;
        return i;
      }
    }

    // --- staggered target in reach: take the finisher
    if (finishable(t) && this.finRoll[t.idx] > 0) {
      const fx = stand >= 0 ? gx : t.x, fy = stand >= 0 ? gy : t.y;
      const fd = Math.hypot(fx - p.x, fy - p.y);
      if (dEdge < 34 && (stand < 0 || fd < 18)) { i.ax = dx / d; i.ay = dy / d; i.attackP = true; return i; }
      const st = this.steer(w, fx, fy); i.mx = st[0]; i.my = st[1];
      return i;
    }

    if (this.sideT > 0) this.sideT -= dt;
    // the grinder mouth of the boss hall (visible): never stand at its lip
    const hall = w.room?.hall;
    if (hall && p.y < hall.mouth.y1 + 26 && p.x > hall.mouth.x0 - 20 && p.x < hall.mouth.x1 + 20) {
      i.mx = 0; i.my = 1;
      if (p.y < hall.mouth.y1 + 6 && p.dashCharges > 0) i.dash = true;
      return i;
    }
    // --- mixed loop: spend at range once charged, back in when empty
    const cmax = p.stats.chargeMax, g = p.kit.gun;
    if (pr.spendAt > 0) {
      const empty = p.charge < Math.max(cmax * pr.buildAt, strongCost(w) || cmax * 0.15);
      if (!this.spending && (p.charge >= cmax * pr.spendAt || p.freeRanged)) { this.spending = true; this.release = true; }
      else if (this.spending && empty && !p.freeRanged) this.spending = false;
    }
    const ranged = !pr.melee || this.spending;
    const counterReady = p.counter > 0;
    const los = w.level.los(p.x, p.y, t.x, t.y);
    if (ranged && !(counterReady && dEdge < 40) && !(pr.melee === false && (dEdge < 24 || finishable(t)))) {
      // keep the distance, strafe a little, shoot
      const want = pr.keep, side = Math.sin(w.time * 0.9 + (this.seed & 7)) * 0.6;
      if (d > want + 40 || !los) { const st = this.steer(w, t.x, t.y); i.mx = st[0]; i.my = st[1]; }
      else if (d < want - 25) { i.mx = -dx / d; i.my = -dy / d; }
      i.mx += (-dy / d) * side; i.my += (dx / d) * side;
      if (this.sideT > 0) { i.mx = this.sideX; i.my = this.sideY; }
      if (stand >= 0) { const an = Math.atan2(gy - p.y, gx - p.x) + this.aimOff; i.ax = Math.cos(an); i.ay = Math.sin(an); }
      // a fresh press arms strong rounds after melee (the trigger, E-048): let go for one tick, then hold
      if (g && pr.shoot && los && d < 260) i.fire = !this.release && (p.trigger || !p.fireWas);
      this.release = false;
      if (p.state === 'move' || p.state === 'attack') this.abilities(w, i, t, dEdge, crowd, dt, true);
      return i;
    }
    // --- melee: close in (boss: to the weak point; shield guard: from behind) and chain
    let mx = t.x, my = t.y;
    if (stand >= 0) { mx = gx; my = gy; }
    else if (t.def.id === 'shield_guard' && t.staggerT <= 0) { mx = t.x - Math.cos(t.face) * (t.r + 14); my = t.y - Math.sin(t.face) * (t.r + 14); }
    const md = Math.hypot(mx - p.x, my - p.y);
    const inReach = stand >= 0 ? md < 14 && dEdge < 30 : dEdge < 20 && (md < 16 || t.def.id !== 'shield_guard');
    if (!inReach) {
      if (md > 50) { const st = this.steer(w, mx, my); i.mx = st[0]; i.my = st[1]; } else { i.mx = (mx - p.x) / md; i.my = (my - p.y) / md; }
      if (md > 110 && p.dashCharges > 1 && this.rnd() < 0.01) i.dash = true;
      if (this.sideT > 0) { i.mx = this.sideX * 0.8 + i.mx * 0.2; i.my = this.sideY * 0.8 + i.my * 0.2; }
      // closing in with an empty bar (mixed): normal shots on the way; 'both' fires all the time
      if (g && pr.shoot && los && d < 200 && d > 60 && p.charge < strongCost(w)) i.fire = true;
    } else {
      i.ax = dx / d; i.ay = dy / d;
      i.mx = (dx / d) * 0.1; i.my = (dy / d) * 0.1;
      if (this.holdT > 0) {
        this.holdT -= dt; i.attack = true;
      } else if (p.state === 'move' || p.state === 'attack') {
        this.presses++;
        i.attackP = true;
        if ((p.chainIdx <= 0 || p.state === 'move') && this.rnd() < sk.heavy) { this.holdT = HOLD_T + 0.12; i.attack = true; }
        else if (p.chainIdx >= 1 && p.chainIdx <= 3 && this.presses % 23 === 0 && !t.boss) { this.holdT = HOLD_T + 0.05; i.attack = true; }
      } else if (p.state === 'airAttack' || p.state === 'air') { i.attackP = true; if (this.presses++ % 5 === 4) i.slam = true; }
    }
    // mixed: shots from the shoulder during the chain (free, normal shots, they keep the combo going)
    if (g && pr.shoot && los && pr.spendAt > 0 && inReach) i.fire = true;
    if (p.state === 'move' || p.state === 'attack') this.abilities(w, i, t, dEdge, crowd, dt, false);
    return i;
  }
}

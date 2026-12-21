/**
 * Player state -> body animation (design 3.3): which full-body or split anim, which frame, which directions.
 * Attack timelines are mapped so the strike key frame is shown exactly at the hit time of the step
 * (wind-up before, follow-through after). Twist rule: if aim and movement differ by more than 100 degrees the legs
 * face movement + 180 degrees and the run plays backwards (backpedal).
 */
import type { World } from '../core/world';
import { MELEE_SETS, FULL, type AnimDef } from '../art/anims';
import { isGun, meleeClass } from '../art/look';
import { findAbility } from '../data/abilities';
import type { BodyPose } from './body';
import { TWIST_LIMIT } from './feel';

const TAU = Math.PI * 2;
const dirOf = (ang: number): number => ((Math.round((ang / TAU) * 16) % 16) + 16) % 16;
const wrapPi = (a: number): number => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

/** frame index of the strike key: 3 keys -> key 1, 4+ keys -> key 2 (wind, peak, hit, follow) */
function strikeFrame(def: AnimDef | undefined): number {
  if (!def) return 1;
  const k = def.keys.length >= 4 ? 2 : 1;
  let f = 0;
  for (let i = 0; i < k; i++) f += !def.sub ? 1 : typeof def.sub === 'number' ? def.sub : def.sub[i] ?? 1;
  return f;
}
const STRIKE: Record<string, Record<string, number>> = {};
for (const [cls, set] of Object.entries(MELEE_SETS)) { STRIKE[cls] = {}; for (const [a, d] of Object.entries(set)) STRIKE[cls][a] = strikeFrame(d); }
const STRIKE_FULL: Record<string, number> = {};
for (const [a, d] of Object.entries(FULL)) STRIKE_FULL[a] = strikeFrame(d);

/** Frame of an n-frame attack anim at time st (hit at hitT, end at dur) */
export function timelineFrame(n: number, sF: number, st: number, hitT: number, dur: number): number {
  if (n <= 1) return 0;
  sF = Math.min(n - 1, sF);
  if (st < hitT) return Math.min(sF, Math.floor((st / Math.max(1e-3, hitT)) * (sF + 0.999)));
  const k = (st - hitT) / Math.max(1e-3, dur - hitT);
  return Math.min(n - 1, sF + Math.floor(k * (n - sF)));
}

/** Kinds of abilities shown on the split body (melee motions) instead of the full 'cast' */
const AB_UPPER: Record<string, string> = { whirl: 'atk5', thrust: 'atk4', shots: 'atk2', blast: 'heavy' };
const AB_FULL: Record<string, string> = { leap: 'slam', move: 'dash' };

export class PoseState {
  /** run phase 0..8 (frames) and idle clock */
  phase = 0;
  idle = 0;
  /** time since the last shot (ranged aim pose) */
  sinceShot = 9;
  private lastShot = 0;
  /** backpedal this frame */
  back = false;

  /**
   * Fill ps for the player; counts come from the body (0 = anim missing in the set). `ps.stance` is the acting hand
   * (Teil 2.2): the gun hand after a shot (Player.stance 1), else the hand of the melee step.
   */
  fill(w: World, dt: number, rot: number, ps: BodyPose, count: (role: 'full' | 0 | 1, anim: string) => number): void {
    const p = w.player, s = p.state, look = p.kit?.look;
    const sp = Math.hypot(p.vx, p.vy);
    if (p.shots !== this.lastShot) { this.lastShot = p.shots; this.sinceShot = 0; } else this.sinceShot += dt;
    this.idle += dt;
    const mh = (p.mHand ? 1 : 0) as 0 | 1, gh = (p.gHand ? 1 : 0) as 0 | 1;
    ps.full = ''; ps.fullF = 0; ps.stance = p.stance === 1 ? gh : mh;
    const handW = (h: number) => (h ? look?.handL : look?.handR) ?? null;
    const aiming = isGun(handW(ps.stance));
    const cls = meleeClass(handW(mh));
    // legs: movement with the twist rule
    const moving = sp > 14 && s !== 'dash';
    let legAng = p.face;
    this.back = false;
    if (moving) {
      const mv = Math.atan2(p.vy, p.vx);
      legAng = mv;
      if (Math.abs(wrapPi(p.aim - mv)) > TWIST_LIMIT) { legAng = mv + Math.PI; this.back = true; }
      this.phase = (this.phase + (sp * dt) / 9 * (this.back ? -1 : 1) + 8) % 8;
      ps.lower = 'run'; ps.lowerF = Math.floor(this.phase);
    } else {
      if (Math.abs(wrapPi(p.aim - p.face)) > TWIST_LIMIT) legAng = p.aim;
      ps.lower = 'idle'; ps.lowerF = Math.floor(this.idle * 3) % 4;
    }
    ps.dirL = dirOf(legAng + rot);
    ps.dirU = dirOf(p.aim + rot);
    ps.dirF = dirOf(p.face + rot);
    // upper body by stance: the gun hand aims after a shot
    if (aiming) {
      if (p.recoil > 0.05 || this.sinceShot < 0.12) { ps.upper = 'shoot'; ps.upperF = Math.min(2, Math.floor(this.sinceShot / 0.04)); }
      else if (this.sinceShot < 1.2) { ps.upper = 'aim'; ps.upperF = 0; }
      else { ps.upper = moving ? 'run' : 'idle'; ps.upperF = moving ? ps.lowerF : Math.floor(this.idle * 3) % 4; }
    } else { ps.upper = moving ? 'run' : 'idle'; ps.upperF = moving ? ps.lowerF : Math.floor(this.idle * 3) % 4; }
    const step = p.step, k = p.stepK || 1;
    switch (s) {
      case 'attack': case 'heavy': {
        if (!step) break;
        ps.stance = mh;
        const n = count(mh, step.anim);
        ps.upper = step.anim;
        ps.upperF = timelineFrame(n, STRIKE[cls]?.[step.anim] ?? 2, p.st, step.hits[0] * k, step.dur * k);
        ps.dirU = dirOf(p.face + rot);
        if (!moving) ps.dirL = ps.dirU;
        break;
      }
      case 'heavyCharge': ps.stance = mh; ps.upper = 'heavyCharge'; ps.upperF = Math.floor(this.idle * 8) % 2; ps.dirU = dirOf(p.face + rot); if (!moving) ps.dirL = ps.dirU; break;
      case 'launcher': case 'airAttack': case 'slam': {
        const anim = s === 'launcher' ? 'launch' : s === 'slam' ? 'slam' : (p.airHits & 1 ? 'air2' : 'air1');
        ps.full = anim;
        const n = count('full', anim);
        if (s === 'slam' && p.z > 1) ps.fullF = 1;
        else ps.fullF = step ? timelineFrame(n, STRIKE_FULL[anim] ?? 1, p.st, step.hits[0] * k, step.dur * k) : 0;
        break;
      }
      case 'air': ps.full = 'launch'; ps.fullF = 99; break;
      case 'jet': {
        // hovering stands upright, the faster Null flies the flatter the body lies
        const v = Math.hypot(p.vx, p.vy);
        if (v < 45 || p.jetFall || !count('full', 'fly')) { ps.full = 'launch'; ps.fullF = 99; break; }
        // shooting backwards: upright and turned to the target (the flat pose has no aiming arm)
        if (this.sinceShot < 0.5 && Math.cos(p.aim - p.face) < 0) { ps.full = 'launch'; ps.fullF = 99; ps.dirF = dirOf(p.aim + rot); break; }
        ps.full = 'fly'; ps.fullF = v < 85 ? 0 : v < 125 ? 1 : 2; ps.dirF = dirOf(p.face + rot);
        break;
      }
      case 'dash': ps.full = 'dash'; ps.fullF = p.st < 0.08 ? 0 : 1; ps.dirF = dirOf(Math.atan2(p.dashDy, p.dashDx) + rot); break;
      case 'hurt': ps.full = 'hurt'; ps.fullF = p.st < 0.1 ? 0 : 1; break;
      case 'dead': ps.full = 'death'; ps.fullF = Math.floor(Math.min(0.999, p.st / 0.7) * count('full', 'death')); break;
      case 'finisher': ps.full = 'finisher'; ps.fullF = Math.floor(Math.min(0.999, p.st / 0.62) * count('full', 'finisher')); break;
      case 'skill': {
        const ab = findAbility(p.skillAnim), kind = ab?.kind ?? '';
        const t01 = Math.min(0.999, p.st / Math.max(0.05, p.lockT));
        // the hand of the ability's weapon acts (Teil 2.2); its stance set must hold the motion
        const ah = (p.skillHand === 1 ? 1 : 0) as 0 | 1;
        const up = ab?.from === 'melee' && !isGun(handW(ah)) ? AB_UPPER[kind] : undefined, fu = AB_FULL[kind];
        if (up && count(ah, up)) { ps.stance = ah; ps.upper = up; ps.upperF = Math.floor(t01 * count(ah, up)); ps.dirU = dirOf(p.face + rot); }
        else if (ab?.from === 'ranged' && kind !== 'move' && isGun(handW(ah))) { ps.stance = ah; ps.upper = kind === 'beam' ? 'aim' : 'shoot'; ps.upperF = kind === 'beam' ? 0 : Math.floor(t01 * 3); ps.dirU = dirOf(p.aim + rot); }
        else { ps.full = fu ?? 'cast'; ps.fullF = Math.floor(t01 * count('full', ps.full)); }
        break;
      }
      default: break;
    }
  }
}

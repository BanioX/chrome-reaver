/**
 * Charge (design 2.2): melee charges, ranged discharges. All gains go through `gainCharge` (x chargeGain, capped at
 * chargeMax; only a perfect dodge may push above max, the overflow then decays). Mixed-combo bookkeeping lives here
 * too: melee hits, shot hits (one per shot) and abilities/finishers within MIXED.window.
 */
import type { World } from '../world';
import { CHARGE_GAIN, CHARGE_OVERFLOW_DECAY, MIXED, SWITCH } from '../../data/balance';

/** Charge source for statistics (Player.chargeBy) */
export const CS_MELEE = 0, CS_PERFECT = 1, CS_COUNTER = 2, CS_FINISHER = 3, CS_ABILITY = 4;

/** Add charge (before the chargeGain stat); never pushes above max. Returns what was added. */
export function gainCharge(w: World, n: number, src: number): number {
  const p = w.player, max = p.stats.chargeMax;
  if (p.charge >= max || n <= 0) return 0;
  const add = Math.min(max - p.charge, n * p.stats.chargeGain);
  p.charge += add;
  p.chargeBy[src] += add;
  return add;
}

/**
 * Melee swing gain with the per-swing cap: chain hits give chainFirst for the first target and chainExtra for each
 * further one, at most chainSwingMax per swing; other moves give their flat value once per swing.
 */
export function swingCharge(w: World, state: string, targets: number): void {
  const p = w.player;
  if (targets <= 0) return;
  let n: number;
  switch (state) {
    case 'heavy': n = p.swingGain > 0 ? 0 : CHARGE_GAIN.heavy; break;
    case 'launcher': n = p.swingGain > 0 ? 0 : CHARGE_GAIN.launcher; break;
    case 'airAttack': n = p.swingGain > 0 ? 0 : CHARGE_GAIN.air; break;
    case 'slam': n = p.swingGain > 0 ? 0 : CHARGE_GAIN.slam; break;
    default: {
      const first = p.swingGain > 0 ? 0 : 1;
      n = Math.min(CHARGE_GAIN.chainSwingMax - p.swingGain, first * CHARGE_GAIN.chainFirst + (targets - first) * CHARGE_GAIN.chainExtra);
    }
  }
  if (n <= 0) return;
  p.swingGain += n;
  gainCharge(w, n, CS_MELEE);
}

/** Per tick: overflow above max decays, passive regen */
export function tickCharge(w: World, dt: number): void {
  const p = w.player, max = p.stats.chargeMax;
  if (p.charge > max) p.charge = Math.max(max, p.charge - CHARGE_OVERFLOW_DECAY * dt);
  else if (p.stats.chargeRegen > 0) gainCharge(w, p.stats.chargeRegen * dt / Math.max(0.01, p.stats.chargeGain), CS_MELEE);
  if (p.mixedT > 0) p.mixedT -= dt;
}

// ---------------------------------------------------------------- mixed combo

function count(a: Float32Array, since: number): number {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] >= since) n++;
  return n;
}
function check(w: World): void {
  const p = w.player, since = w.time - MIXED.window;
  if (count(p.mixMelee, since) >= MIXED.melee && count(p.mixShot, since) >= MIXED.shots && count(p.mixAbility, since) >= MIXED.abilities) {
    const was = p.mixedT > 0;
    p.mixedT = MIXED.dur;
    if (!was) w.fx.emit('mixed', p.x, p.y, 0, MIXED.dur);
  }
}
/** A melee hit landed (once per hit target) */
/**
 * Weapon switch moment (E-039): mode 1 = melee hit, 2 = shot fired. Switching to the other mode within
 * SWITCH.window s of the last use emits fx 'switch' once (k = the mode switched to).
 */
export function switchMode(w: World, mode: 1 | 2): void {
  const p = w.player;
  if (p.lastMode !== 0 && p.lastMode !== mode && w.time - p.modeT <= SWITCH.window) {
    p.switches++;
    w.fx.emit('switch', p.x, p.y, p.aim, 0, mode === 1 ? 'melee' : 'ranged');
  }
  p.lastMode = mode; p.modeT = w.time;
}
export function mixMelee(w: World): void { switchMode(w, 1); const p = w.player; p.mixMelee[p.mixI] = w.time; p.mixI = (p.mixI + 1) % p.mixMelee.length; check(w); }
/** A shot landed (once per shot, not per pellet) */
export function mixShot(w: World): void { const p = w.player; p.mixShot[p.mixJ] = w.time; p.mixJ = (p.mixJ + 1) % p.mixShot.length; check(w); }
/** An ability was cast or a finisher done */
export function mixAbility(w: World): void { const p = w.player; p.mixAbility[p.mixK] = w.time; p.mixK = (p.mixK + 1) % p.mixAbility.length; check(w); }
/** Style multiplier of the mixed state */
export const mixedStyle = (w: World): number => (w.player.mixedT > 0 ? MIXED.styleMul : 1);

/**
 * Charge (design 2.2): melee charges, ranged discharges. All gains go through `gainCharge` (x chargeGain, capped at
 * chargeMax; only a perfect dodge may push above max, the overflow then decays). Mixed-combo bookkeeping lives here
 * too: melee hits, shot hits (one per shot) and abilities/finishers within MIXED.window.
 * The charge cycle (E-048) has three cues: fx 'loaded' (GELADEN, the bar reaches full; Player.loaded stays true while
 * it still holds a strong round), fx 'switch' (ENTLADEN) and fx 'dry' (LEER), both from gun.ts.
 */
import type { World } from '../world';
import { CHARGE_GAIN, CHARGE_OVERFLOW_DECAY, CHARGE_R4, DISCHARGE_ARM, MIXED } from '../../data/balance';

/** Charge source for statistics (Player.chargeBy) */
export const CS_MELEE = 0, CS_PERFECT = 1, CS_COUNTER = 2, CS_FINISHER = 3, CS_ABILITY = 4, CS_SHOT = 5;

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

/** Charge per strong round of the worn gun (chargeCost stat applied); 0 when no strong rounds can fire */
export function strongCost(w: World): number {
  const p = w.player, g = p.gw;
  return g && w.autoCharged ? g.def.chargeCost * p.stats.chargeCost : 0;
}
/** Charge a charged heavy spends (R4, chargeCost stat applied); 0 when the charge is not used by itself (setting) */
export function heavyCost(w: World): number { return w.autoCharged ? CHARGE_R4.heavyCost * w.player.stats.chargeCost : 0; }
/** The smallest unit the bar discharges in: a strong round of the worn gun, else a charged heavy */
const unitCost = (w: World): number => strongCost(w) || heavyCost(w);
/**
 * A fully drawn heavy is released (R4, held MELEE_FEEL.heavyChargeT): when the bar is GELADEN and holds a charged
 * heavy's cost, the heavy discharges it (spends
 * the cost; the first one of a fill gives ENTLADEN, k 'melee'). With no gun, a bar left below the cost gives LEER.
 * Returns true for a charged heavy.
 */
export function chargeHeavy(w: World): boolean {
  const p = w.player, c = heavyCost(w);
  if (!(c > 0 && p.loaded && p.heavyK >= 1 - 1e-6 && p.charge >= c - 1e-6)) return false;
  if (p.armed) { p.armed = false; p.switches++; w.fx.emit('switch', p.x, p.y, p.face, p.charge / p.stats.chargeMax, 'melee'); }
  p.charge = Math.max(0, p.charge - c); p.chargeSpent += c; p.heaviesCharged++;
  if (p.charge < unitCost(w)) { endLoaded(w); if (!strongCost(w)) w.fx.emit('dry', p.x, p.y, p.face); }
  return true;
}
/** The bar no longer holds a strong round: the GELADEN state ends (the glow at the gun dies) */
export function endLoaded(w: World): void { w.player.loaded = false; }

/** Per tick: overflow above max decays, passive regen, GELADEN (fx 'loaded' once when the bar reaches full) */
export function tickCharge(w: World, dt: number): void {
  const p = w.player, max = p.stats.chargeMax;
  if (p.charge > max) p.charge = Math.max(max, p.charge - CHARGE_OVERFLOW_DECAY * dt);
  else if (p.stats.chargeRegen > 0) gainCharge(w, p.stats.chargeRegen * dt / Math.max(0.01, p.stats.chargeGain), CS_MELEE);
  if (p.mixedT > 0) p.mixedT -= dt;
  const cost = Math.max(1e-6, unitCost(w));
  if (!p.loaded) {
    if (p.charge >= max - 1e-6 && p.state !== 'dead') { p.loaded = true; p.armed = true; p.emptied = false; w.fx.emit('loaded', p.x, p.y, p.aim); }
  } else if (p.charge < cost) endLoaded(w);
  // ENTLADEN arms once per fill: at GELADEN, or when the bar passes DISCHARGE_ARM again after it was empty
  if (p.charge < cost) p.emptied = true;
  else if (p.emptied && p.charge >= max * DISCHARGE_ARM - 1e-6) { p.emptied = false; p.armed = true; }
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
/**
 * Last mode used: 1 = melee hit, 2 = shot fired (bookkeeping only; E-048 replaced the cue on every change of mode
 * of E-039 by the three cues of the charge cycle)
 */
export function switchMode(w: World, mode: 1 | 2): void {
  const p = w.player;
  p.lastMode = mode; p.modeT = w.time;
}
/** A melee hit landed (once per hit target) */
export function mixMelee(w: World): void { switchMode(w, 1); const p = w.player; p.mixMelee[p.mixI] = w.time; p.mixI = (p.mixI + 1) % p.mixMelee.length; check(w); }
/** A shot landed (once per shot, not per pellet) */
export function mixShot(w: World): void { const p = w.player; p.mixShot[p.mixJ] = w.time; p.mixJ = (p.mixJ + 1) % p.mixShot.length; check(w); }
/** An ability was cast or a finisher done */
export function mixAbility(w: World): void { const p = w.player; p.mixAbility[p.mixK] = w.time; p.mixK = (p.mixK + 1) % p.mixAbility.length; check(w); }
/** Style multiplier of the mixed state */
export const mixedStyle = (w: World): number => (w.player.mixedT > 0 ? MIXED.styleMul : 1);

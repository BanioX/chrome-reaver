/**
 * Zwei Hände (Zielbild R1 bis R3, Teil 2.1): jede Hand hat ihre Taste, die rechte Hand `attack`, die linke `fire`.
 * Was eine Taste tut, hängt an der Waffe in ihrer Hand: Nahkampf (auch die Faust der leeren Hand) tippen und halten
 * wie bisher, Fernkampf halten. `routeHands` übersetzt die Tasten der Geräte in die Absicht, die der Kampf kennt
 * (`attack*` für Nahkampf, `fire*` für Fernkampf), und merkt sich, welche Hand gedrückt wurde:
 * - rechts Nahkampf, links Fernkampf (der Bau von heute): unverändert durchgereicht.
 * - zwei Nahkampfwaffen: beide Tasten schlagen; der nächste Hieb kommt aus der Hand der zuletzt gedrückten Taste und
 *   setzt die Kette fort (Schritt n der Familie dieser Hand, R3).
 * - zwei Fernkampfwaffen: jede Taste feuert die Waffe ihrer Hand, beide gehalten feuern beide zugleich (Teil 2.2,
 *   jede mit eigener Abklingzeit und Streuung, `DUAL_FIRE` in balance.ts).
 * - getauscht (Fernkampf rechts, Nahkampf links): die Tasten tauschen ihre Rolle.
 */
import type { World } from '../world';
import type { Intent } from '../intent';
import { HAND_SWAP } from '../../data/balance';

/** Copy the device intent into `out`, routed by the weapons in the hands (see header). Returns `out`. */
export function routeHands(w: World, raw: Intent, out: Intent): Intent {
  Object.assign(out, raw);
  const p = w.player, h = p.kit.hands;
  const gR = !!h[0].gun, gL = !!h[1].gun;
  const bP = raw.fire && !p.fireHeld, bR = !raw.fire && p.fireHeld;
  p.fireHeld = raw.fire;
  if (!gR && gL) { p.fireMask = raw.fire ? 2 : 0; return out; } // right melee, left gun: as before the two hands
  const aHeld = raw.attack, aP = raw.attackP, aR = raw.attackR, bHeld = raw.fire;
  // melee buttons: a press picks the hand; holding (heavy, launcher) and releasing count for that hand only, so
  // holding right and tapping left is a tap of the left hand, not a held heavy
  // a press while another one still waits in the buffer (a step runs) and names the other hand is queued as the next
  // hand (a buffer per hand, Teil 2.3): right, left fast in one swing gives a right and then a left step
  const was = p.pendHand, queued = w.buffer.has('attack', w.real);
  const take = (h: number): void => {
    if (queued && h !== p.pendHand && p.nextHand < 0) p.nextHand = h; else p.pendHand = h;
  };
  if (!gL && (raw.fireP || bP)) take(1);
  if (!gR && aP) take(0);
  if (p.pendHand !== was) p.heavyHold = 0;
  const right = !gR && (gL || p.pendHand === 0);
  out.attack = right ? aHeld : !gL && bHeld;
  out.attackP = (!gR && aP) || (!gL && (raw.fireP || bP));
  out.attackR = right ? aR : !gL && bR;
  // gun buttons: each held button fires the gun of its hand (gun.ts)
  out.fire = (gR && aHeld) || (gL && bHeld);
  out.fireP = (gR && aP) || (gL && raw.fireP);
  p.fireMask = (gR && aHeld ? 1 : 0) | (gL && bHeld ? 2 : 0);
  return out;
}

/**
 * Start the next melee step with the pending hand: its weapon, moves and step tempo. A change of hand while the chain
 * runs (chain step or its grace) marks the hand swap (R3): the next step runs at HAND_SWAP.tempo (stepTempo).
 */
export function useHand(w: World): void {
  const p = w.player;
  if (p.pendHand === p.mHand && p.mw) return;
  const m = p.kit.hands[p.pendHand]?.melee;
  if (!m) { p.pendHand = p.mHand; return; }
  if (p.mw && p.chainIdx >= 0) p.swapped = true;
  p.mHand = p.pendHand; p.mw = m;
  p.stepK = m.speed / Math.max(0.5, p.stats.attackSpeed);
}

/** Step tempo of the melee step that starts now: the weapon's chain tempo, faster after a hand swap (R3) */
export function stepTempo(w: World): void {
  const p = w.player;
  if (!p.mw) return;
  p.stepK = p.mw.speed / Math.max(0.5, p.stats.attackSpeed) * (p.swapped ? HAND_SWAP.tempo : 1);
  if (p.swapped) { p.handSwaps++; w.fx.emit('handSwap', p.x, p.y, p.face, p.mHand); }
  p.swapped = false;
}

/**
 * The queued press of the other hand (buffer per hand): it becomes the next press when the step after the buffered one
 * is ready (no time limit, it waits behind that step). Returns true when there was one.
 */
export function takeNext(w: World): boolean {
  const p = w.player;
  if (p.nextHand < 0) return false;
  p.pendHand = p.nextHand; p.nextHand = -1;
  return true;
}

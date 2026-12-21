/**
 * Zwei Hände (Zielbild R1 bis R3, Teil 2.1): jede Hand hat ihre Taste, die rechte Hand `attack`, die linke `fire`.
 * Was eine Taste tut, hängt an der Waffe in ihrer Hand: Nahkampf (auch die Faust der leeren Hand) tippen und halten
 * wie bisher, Fernkampf halten. `routeHands` übersetzt die Tasten der Geräte in die Absicht, die der Kampf kennt
 * (`attack*` für Nahkampf, `fire*` für Fernkampf), und merkt sich, welche Hand gedrückt wurde:
 * - rechts Nahkampf, links Fernkampf (der Bau von heute): unverändert durchgereicht.
 * - zwei Nahkampfwaffen: beide Tasten schlagen; der nächste Hieb kommt aus der Hand der zuletzt gedrückten Taste und
 *   setzt die Kette fort (Schritt n der Familie dieser Hand, R3).
 * - zwei Fernkampfwaffen: beide Tasten feuern, mit der Waffe der zuletzt gedrückten Taste (unabhängiges Feuern
 *   beider Waffen kommt mit Teil 2.2).
 * - getauscht (Fernkampf rechts, Nahkampf links): die Tasten tauschen ihre Rolle.
 */
import type { World } from '../world';
import type { Intent } from '../intent';

/** Copy the device intent into `out`, routed by the weapons in the hands (see header). Returns `out`. */
export function routeHands(w: World, raw: Intent, out: Intent): Intent {
  Object.assign(out, raw);
  const p = w.player, h = p.kit.hands;
  const gR = !!h[0].gun, gL = !!h[1].gun;
  const bP = raw.fire && !p.fireHeld, bR = !raw.fire && p.fireHeld;
  p.fireHeld = raw.fire;
  if (!gR && gL) return out; // right melee, left gun: as before the two hands
  const aHeld = raw.attack, aP = raw.attackP, aR = raw.attackR, bHeld = raw.fire;
  // melee buttons: a press picks the hand; holding (heavy, launcher) and releasing count for that hand only, so
  // holding right and tapping left is a tap of the left hand, not a held heavy
  const was = p.pendHand;
  if (!gL && (raw.fireP || bP)) p.pendHand = 1;
  if (!gR && aP) p.pendHand = 0;
  if (p.pendHand !== was) p.heavyHold = 0;
  const right = !gR && (gL || p.pendHand === 0);
  out.attack = right ? aHeld : !gL && bHeld;
  out.attackP = (!gR && aP) || (!gL && (raw.fireP || bP));
  out.attackR = right ? aR : !gL && bR;
  // gun buttons
  out.fire = (gR && aHeld) || (gL && bHeld);
  out.fireP = (gR && aP) || (gL && raw.fireP);
  // switching guns keeps each gun's own cooldown (the resting gun's cooldown runs on in world time)
  const gun = (k: number): void => {
    const g = h[k].gun;
    if (!g || p.gw === g) return;
    const rest = Math.max(0, p.gunCdRest - (w.time - p.gunCdAt));
    p.gunCdRest = Math.max(0, p.fireCd); p.gunCdAt = w.time;
    p.fireCd = rest; p.gw = g; p.gHand = k;
  };
  if (gR && gL) {
    if (aP) gun(0); else if (bP || raw.fireP) gun(1);
    else if (aHeld !== bHeld) gun(aHeld ? 0 : 1);
  }
  return out;
}

/** Start the next melee step with the pending hand: its weapon, moves and step tempo */
export function useHand(w: World): void {
  const p = w.player;
  if (p.pendHand === p.mHand && p.mw) return;
  const m = p.kit.hands[p.pendHand]?.melee;
  if (!m) { p.pendHand = p.mHand; return; }
  p.mHand = p.pendHand; p.mw = m;
  p.stepK = m.speed / Math.max(0.5, p.stats.attackSpeed);
}

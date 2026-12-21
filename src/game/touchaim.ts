/**
 * Touch aiming (design 2.3 and 6; Teil 2.4: aim by hand), between input and world. By default a tapped or held fire
 * control shoots in the look direction and a dragged one in the drag direction (the gun pulls by at most about 10
 * degrees, combat/gun.ts); a tapped ability casts in the look direction, a dragged one at the dragged point. With the
 * setting "Auto-Hilfsziel" (accessibility) the old behaviour: shots and tapped casts go to the assist target, which
 * is locked while firing and shown with white brackets. Auto fire (setting) presses the gun hand's button while an
 * enemy stands ahead (the assist target, or without it an enemy in the small cone of the look direction).
 * Reads the world only; writes the intent. Also draws the target bracket and the range preview of a dragged cast.
 */
import type Phaser from 'phaser';
import type { World } from '../core/world';
import type { Intent } from '../core/intent';
import type { Input } from '../input/input';
import { assistTarget, lookDir } from '../core/combat/aim';
import { enemyAt } from '../core/actors';
import { ACTOR_NONE, type ActorRef } from '../core/types';
import { AIM_ASSIST } from '../data/balance';
import type { View } from '../render/view';

/** colour of the touch target brackets: white (cyan belongs to the player, orange to enemy telegraphs) */
export const TARGET_COL = 0xffffff;

/** wide cone for touch without aim input: anything roughly ahead, then anything around */
const WIDE = 1.2;

export class TouchAim {
  /** assist target (only with the setting "Auto-Hilfsziel"; ACTOR_NONE otherwise) */
  target: ActorRef = ACTOR_NONE;

  /** Turn the touch results of this poll into intent fields. `autoFire`, `autoTarget`: the settings. */
  apply(w: World, inp: Input, i: Intent, autoFire: boolean, dt: number, autoTarget = false): void {
    void dt;
    const p = w.player, t = inp.tch, range = AIM_ASSIST.range * (p.stats?.range ?? 1);
    let e = autoTarget ? enemyAt(w, this.target) : null;
    if (e && (!w.targetable(e) || Math.hypot(e.x - p.x, e.y - p.y) > range * 1.15)) e = null;
    if (autoTarget) {
      // keep the locked target while firing; else the best one ahead, then anything around
      if (!e || !i.fire) {
        const look = lookDir(w);
        let r = assistTarget(w, p.x, p.y, look, WIDE, range);
        if (r === ACTOR_NONE) r = assistTarget(w, p.x, p.y, look, Math.PI, range * 0.8);
        e = enemyAt(w, r);
      }
      this.target = e ? e.ref : ACTOR_NONE;
    } else this.target = ACTOR_NONE;
    const busy = p.state === 'attack' || p.state === 'heavy' || p.state === 'heavyCharge' || p.state === 'launcher' || p.state === 'airAttack' || p.state === 'slam' || p.state === 'finisher';
    // auto fire presses the button of a hand that holds a gun (Zielbild R1): never the fist or a blade
    const gunHand = p.kit.hands[1].gun ? 1 : p.kit.hands[0].gun ? 0 : -1;
    const ahead = autoFire && !e ? enemyAt(w, assistTarget(w, p.x, p.y, lookDir(w), AIM_ASSIST.small, range)) : e;
    if (autoFire && ahead && !busy && gunHand === 1 && !i.fire) i.fire = true;
    else if (autoFire && ahead && !busy && gunHand === 0 && !i.attack) i.attack = true;
    // auto target: fire at the target unless the player drags the fire control by hand (a gun in the right hand
    // fires with the big button, which never aims by dragging)
    const gunHeld = (i.fire && !!p.kit.hands[1].gun) || (i.attack && !!p.kit.hands[0].gun);
    if (gunHeld && e && !t.fireX && !t.fireY) { i.ax = e.x - p.x; i.ay = e.y - p.y; }
    // a released ability: dragged = that point, tapped = the target (auto target) or the look direction
    if (t.castSlot >= 0) {
      const ab = p.kit.abilities[t.castSlot];
      if (t.castM > 0) {
        const d = Math.max(60, (ab?.range ?? 160) * t.castM);
        i.point = true; i.px = p.x + t.castX * d; i.py = p.y + t.castY * d;
      } else if (e) { i.point = true; i.px = e.x; i.py = e.y; }
    }
  }

  /** Target bracket (touch) and range preview of a dragged ability, in world coordinates */
  draw(g: Phaser.GameObjects.Graphics, v: View, w: World, inp: Input, showTarget: boolean, time: number): void {
    g.clear();
    const p = w.player, t = inp.tch;
    const px = v.vx(p.x, p.y), py = v.vy(p.x, p.y);
    const e = showTarget ? enemyAt(w, this.target) : null;
    if (e && w.targetable(e)) {
      // white brackets: cyan is the player's own colour, orange the enemy telegraph (playtest 2, S5; E-051)
      const s = e.r + 7 + Math.sin(time * 6) * 1.5, l = 5;
      g.lineStyle(1.5, TARGET_COL, 0.95);
      for (let k = 0; k < 4; k++) {
        const sx = k & 1 ? 1 : -1, sy = k & 2 ? 1 : -1, cx = v.vx(e.x, e.y) + sx * s, cy = v.vy(e.x, e.y) - 8 + sy * s * 0.8;
        g.lineBetween(cx, cy, cx - sx * l, cy); g.lineBetween(cx, cy, cx, cy - sy * l);
      }
    }
    if (t.aimSlot >= 0 && t.aimM > 0) {
      const ab = p.kit.abilities[t.aimSlot];
      const range = Math.max(60, ab?.range ?? 160), d = Math.max(60, range * t.aimM);
      const wx = p.x + t.aimX * d, wy = p.y + t.aimY * d, ex = v.vx(wx, wy), ey = v.vy(wx, wy);
      g.lineStyle(1, 0x3fe0ff, 0.35); g.strokeCircle(px, py, range);
      g.lineStyle(2, 0xb6f4ff, 0.8); g.lineBetween(px, py, ex, ey);
      const rad = Math.max(10, ab?.radius ?? 18);
      g.fillStyle(0x3fe0ff, 0.18); g.fillCircle(ex, ey, rad);
      g.lineStyle(1.5, 0xb6f4ff, 0.9); g.strokeCircle(ex, ey, rad);
    }
  }
}

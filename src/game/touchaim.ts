/**
 * Touch aiming (design 2.3 and 6), between input and world: the fire control fires at the aim-assist target (or a
 * target picked by swiping), a tapped ability casts at that target, a dragged ability at the dragged point.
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
import { angDiff } from '../core/math';
import type { View } from '../render/view';

/** colour of the touch target brackets: white (cyan belongs to the player, orange to enemy telegraphs) */
export const TARGET_COL = 0xffffff;

/** wide cone for touch without aim input: anything roughly ahead, then anything around */
const WIDE = 1.2;
const NEXT_CONE = 0.9;

export class TouchAim {
  /** locked target (picked by a swipe or the last assist target while firing) */
  target: ActorRef = ACTOR_NONE;
  private keepT = 0;

  /** Turn the touch results of this poll into intent fields. `autoFire`: setting "Auto-Feuer". */
  apply(w: World, inp: Input, i: Intent, autoFire: boolean, dt: number): void {
    const p = w.player, t = inp.tch, range = AIM_ASSIST.range * (p.stats?.range ?? 1);
    let e = enemyAt(w, this.target);
    if (e && (!w.targetable(e) || Math.hypot(e.x - p.x, e.y - p.y) > range * 1.15)) { e = null; this.target = ACTOR_NONE; }
    if (t.nextX || t.nextY) {
      const nx = this.next(w, e ? e.x : p.x, e ? e.y : p.y, Math.atan2(t.nextY, t.nextX), range, e ? e.ref : ACTOR_NONE);
      if (nx !== ACTOR_NONE) { this.target = nx; e = enemyAt(w, nx); this.keepT = 4; }
    }
    if (!e || this.keepT <= 0) {
      const look = lookDir(w);
      let r = assistTarget(w, p.x, p.y, look, WIDE, range);
      if (r === ACTOR_NONE) r = assistTarget(w, p.x, p.y, look, Math.PI, range * 0.8);
      if (r !== ACTOR_NONE) { this.target = r; e = enemyAt(w, r); }
    }
    if (this.keepT > 0) this.keepT -= dt;
    const busy = p.state === 'attack' || p.state === 'heavy' || p.state === 'heavyCharge' || p.state === 'launcher' || p.state === 'airAttack' || p.state === 'slam' || p.state === 'finisher';
    // auto fire presses the button of a hand that holds a gun (Zielbild R1): never the fist or a blade
    const gunHand = p.kit.hands[1].gun ? 1 : p.kit.hands[0].gun ? 0 : -1;
    if (autoFire && e && !busy && gunHand === 1 && !i.fire) i.fire = true;
    else if (autoFire && e && !busy && gunHand === 0 && !i.attack) i.attack = true;
    // fire at the target unless the player drags the fire control by hand (a gun in the right hand fires with the
    // big button, which never aims by dragging)
    const gunHeld = (i.fire && !!p.kit.hands[1].gun) || (i.attack && !!p.kit.hands[0].gun);
    if (gunHeld && e && !t.fireX && !t.fireY) { i.ax = e.x - p.x; i.ay = e.y - p.y; }
    // a released ability: dragged = that point, tapped = the target
    if (t.castSlot >= 0) {
      const ab = p.kit.abilities[t.castSlot];
      if (t.castM > 0) {
        const d = Math.max(60, (ab?.range ?? 160) * t.castM);
        i.point = true; i.px = p.x + t.castX * d; i.py = p.y + t.castY * d;
      } else if (e) { i.point = true; i.px = e.x; i.py = e.y; }
    }
  }

  /** nearest enemy from (x, y) inside a cone around `ang`, not `skip` */
  private next(w: World, x: number, y: number, ang: number, range: number, skip: ActorRef): ActorRef {
    const p = w.player;
    let best: ActorRef = ACTOR_NONE, bs = 1e9;
    for (const e of w.enemies) {
      if (!e.alive || e.ref === skip || !w.targetable(e)) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) > range) continue;
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
      if (d < 1) continue;
      const a = Math.abs(angDiff(ang, Math.atan2(dy, dx)));
      if (a > NEXT_CONE) continue;
      const sc = d + a * 120;
      if (sc < bs) { bs = sc; best = e.ref; }
    }
    return best;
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

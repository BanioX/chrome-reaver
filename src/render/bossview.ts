/**
 * Boss Mahlwerk from the cast atlas (design 5.3, 7; ART_SPEC "Besetzung"): the hull in 16 directions at boss
 * scale, claw, hopper and signature fist as their own images on the body anchor (behind or in front per frame),
 * torn parts hidden through Enemy.partMask, weak point markers that pulse while the part is a weak point (meter
 * ring around them, the finisher prompt in cyan), a dark wreck that stays after the kill.
 * Frame names are built once (no strings in the per-frame path).
 */
import Phaser from 'phaser';
import type { Enemy } from '../core/entities';
import type { View } from './view';
import { P } from '../art/palette';
import { TAU } from '../core/math';
import { CAST, castMeta, castData, castInv, dirOf } from './cast';
import { FOE, BOSS_FX } from './feel';

const PARTS = ['claw', 'hopper', 'fist'] as const;
/** art state of the boss from its mode and attack */
const WIND_STATE: Record<string, string> = { sweep: 'sweepWindup', fistSlam: 'sweepWindup', lob: 'lob', shrapnel: 'lob', drones: 'lob', suction: 'suction', wallCharge: 'charge', headbutt: 'charge', maelstrom: 'suction', surge: 'idle', rush: 'idle' };
const ACT_STATE: Record<string, string> = { sweep: 'sweep', fistSlam: 'sweep', lob: 'lob', shrapnel: 'lob', drones: 'lob', suction: 'suction', wallCharge: 'charge', headbutt: 'charge', maelstrom: 'suction', surge: 'idle', rush: 'idle' };

export class BossView {
  /** names[state][frame][dir] and part names [part][state][frame][dir] */
  private names: Record<string, string[][]> = {};
  private pNames: Record<string, string[][]>[] = [{}, {}, {}];
  private dirs = 16;
  private part: Phaser.GameObjects.Image[] = [];
  private mark: Phaser.GameObjects.Image[] = [];
  private wreckImg: Phaser.GameObjects.Image;
  private wreckOn = false; private wx = 0; private wy = 0; private wdir = 0; private wt = 0;
  private walk = 0;
  t = 0;

  constructor(sc: Phaser.Scene, private depthDecal: number) {
    const m = castMeta()?.boss;
    if (m) {
      this.dirs = m.dirs;
      for (const [st, n] of Object.entries(m.states)) {
        this.names[st] = []; for (let p = 0; p < 3; p++) this.pNames[p][st] = [];
        for (let f = 0; f < n; f++) {
          const row: string[] = [], prow: string[][] = [[], [], []];
          for (let d = 0; d < m.dirs; d++) { row.push(`b/${m.id}/${st}/${f}/${d}`); for (let p = 0; p < 3; p++) prow[p].push(`b/${m.id}/${PARTS[p]}/${st}/${f}/${d}`); }
          this.names[st].push(row); for (let p = 0; p < 3; p++) this.pNames[p][st].push(prow[p]);
        }
      }
    }
    for (let p = 0; p < 3; p++) {
      this.part.push(sc.add.image(0, 0, CAST, 'fx/weak').setVisible(false));
      this.mark.push(sc.add.image(0, 0, CAST, 'fx/weak').setVisible(false).setDepth(5e6 - 4));
    }
    this.wreckImg = sc.add.image(0, 0, CAST, 'fx/weak').setVisible(false);
  }

  /** Has the cast atlas frames for this boss */
  static has(e: Enemy): boolean { return !!e.boss && !!e.bossRt && castMeta()?.boss?.id === e.boss.id; }

  private state(e: Enemy, dt: number): [string, number] {
    const rt = e.bossRt!, len = (s: string): number => this.names[s]?.length ?? 1;
    let st = 'idle';
    switch (rt.mode) {
      case 'stagger': case 'phase': case 'dying': st = 'staggered'; break;
      case 'exposed': st = 'exposed'; break;
      case 'windup': st = WIND_STATE[rt.atk] ?? 'idle'; break;
      case 'active': st = ACT_STATE[rt.atk] ?? 'idle'; break;
      default: st = Math.hypot(e.vx, e.vy) > 6 ? 'move' : 'idle';
    }
    if (st === 'move') { this.walk = (this.walk + (Math.hypot(e.vx, e.vy) * dt) / 10) % len('move'); return [st, Math.floor(this.walk)]; }
    if (rt.mode === 'windup') return [st, Math.min(len(st) - 1, Math.floor((rt.t / Math.max(0.05, rt.wind)) * len(st)))];
    if (rt.mode === 'active') return [st, Math.min(len(st) - 1, Math.floor(rt.t * 10) % len(st))];
    return [st, Math.floor(this.t * (st === 'staggered' ? 3 : 2)) % len(st)];
  }

  /** Draw the boss into its pooled body image; returns the head height (px above the ground) */
  draw(e: Enemy, img: Phaser.GameObjects.Image, sx: number, sy: number, z: number, rot: number, dt: number): number {
    const dir = dirOf(e.face + rot, this.dirs);
    const [st, f] = this.state(e, dt);
    const name = this.names[st]?.[f]?.[dir] ?? this.names.idle[0][dir];
    const ws = BOSS_FX.scale * (e.scale || 1), s = ws * castInv(name);
    const rt = e.bossRt!;
    const shake = rt.mode === 'stagger' || rt.mode === 'phase' ? Math.sin(this.t * 40) * 1.2 : 0;
    if (img.texture.key !== CAST) img.setTexture(CAST, name); else img.setFrame(name);
    img.setVisible(true).setPosition(sx + shake, sy - z).setDepth(sy).setScale(s).setRotation(0).setAlpha(rt.mode === 'enter' ? Math.min(1, 0.3 + rt.t) : 1);
    const data = castData(name);
    for (let p = 0; p < 3; p++) {
      const pi = this.part[p];
      if (e.partMask & (1 << p)) { if (pi.visible) pi.setVisible(false); continue; }
      const pn = this.pNames[p][st]?.[f]?.[dir] ?? this.pNames[p].idle[0][dir];
      const o = data?.parts?.[PARTS[p]];
      pi.setVisible(true).setFrame(pn).setPosition(img.x + (o ? o[0] * s : 0), img.y + (o ? o[1] * s : 0)).setScale(s)
        .setDepth(sy + (o && o[2] ? -0.05 : 0.05)).setTint(img.tintTopLeft).setTintMode(img.tintMode).setAlpha(img.alpha);
    }
    const top = data?.pt?.top;
    return top ? -top[1] * s + 10 : 40 * ws;
  }

  /** Does a visible part image (claw, hopper, fist) drawn in front of depth `d` overlap the box x0..x1, y0..y1? */
  partCovers(x0: number, y0: number, x1: number, y1: number, d: number): boolean {
    for (let p = 0; p < this.part.length; p++) {
      const pi = this.part[p];
      if (!pi.visible || pi.depth <= d) continue;
      const l = pi.x - pi.displayWidth * pi.originX, t = pi.y - pi.displayHeight * pi.originY;
      // the drawn pixels fill only the middle of the frame: shrink the box a little
      const mx = pi.displayWidth * 0.2, my = pi.displayHeight * 0.2;
      if (x1 > l + mx && x0 < l + pi.displayWidth - mx && y1 > t + my && y0 < t + pi.displayHeight - my) return true;
    }
    return false;
  }

  /**
   * Weak point markers over the drawn boss (after the body): every part that is a weak point now pulses, a ring shows
   * its meter, the prompt part is cyan with a chevron; the hopper is dim while it is closed (reach it from behind).
   */
  markers(e: Enemy, img: Phaser.GameObjects.Image, g: Phaser.GameObjects.Graphics, calm: boolean): void {
    const rt = e.bossRt!, data = castData(img.frame.name), s = img.scaleX;
    for (let p = 0; p < 3; p++) {
      const mk = this.mark[p], pt = data?.pt?.['weak_' + PARTS[p]];
      const open = rt.meterMax[p] > 0 && !(e.partMask & (1 << p)) && e.alive;
      if (!open || !pt) { if (mk.visible) mk.setVisible(false); continue; }
      const x = img.x + pt[0] * s, y = img.y + pt[1] * s;
      const prompt = rt.prompt === p, exposed = p !== 1 || rt.mode === 'exposed';
      const pulse = calm ? 1 : 1 + Math.sin(this.t * (prompt ? 12 : 6) + p) * 0.18;
      const col = prompt ? P.cyanL : exposed ? BOSS_FX.weak : FOE.col;
      mk.setVisible(true).setPosition(x, y).setScale((prompt ? 1.6 : 1.15) * pulse).setTint(col).setAlpha(exposed || prompt ? 1 : 0.5);
      // meter ring: share of the posture meter of this part
      const k = rt.meterMax[p] > 0 ? Math.min(1, rt.meter[p] / rt.meterMax[p]) : 0, rr = 11 * pulse;
      g.lineStyle(3, 0x05060c, 0.7).strokeCircle(x, y, rr);
      if (k > 0.01) { g.lineStyle(2, prompt ? P.cyanL : P.yellow, 1); g.beginPath(); g.arc(x, y, rr, -Math.PI / 2, -Math.PI / 2 + k * TAU); g.strokePath(); }
      if (prompt) {
        const c = 6 * pulse;
        g.lineStyle(2.5, 0xffffff, 1).strokeTriangle(x - c, y - 22 - c, x + c, y - 22 - c, x, y - 18);
      }
    }
  }

  hide(): void { for (const o of this.part) if (o.visible) o.setVisible(false); for (const o of this.mark) if (o.visible) o.setVisible(false); }

  /** The boss died: its wreck stays where it fell */
  wreck(e: Enemy, rot: number): void {
    this.hide();
    this.wreckOn = true; this.wx = e.x; this.wy = e.y; this.wdir = dirOf(e.face + rot, this.dirs); this.wt = 0;
  }

  update(dt: number, v: View): void {
    this.t += dt;
    if (!this.wreckOn) return;
    this.wt += dt;
    const sx = v.vx(this.wx, this.wy), sy = v.vy(this.wx, this.wy), m = castMeta()!.boss;
    this.wreckImg.setVisible(true).setFrame(`b/${m.id}/wreck/0/${this.wdir}`).setPosition(sx, sy).setScale(BOSS_FX.scale * castInv(`b/`))
      .setDepth(this.depthDecal + 4 + sy * 1e-3).setTint(this.wt < 0.6 ? 0xffb070 : 0x6a6e78);
  }

  destroy(): void { for (const o of [...this.part, ...this.mark, this.wreckImg]) o.destroy(); }
}

/** Frame name of a torn boss part flying off (8 spin steps) */
export const bossTornFrame = (bit: number, step: number): string => `b/${castMeta()?.boss.id ?? 'mahlwerk'}/torn/${PARTS[bit === 4 ? 2 : bit === 2 ? 1 : 0]}/${step & 7}`;

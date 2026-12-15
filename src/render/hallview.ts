/**
 * The Schredderhalle of the boss room (design 5.3) on screen: vertical belt lanes that scroll with their current
 * speed, arrow lights that show the direction and blink in the NEXT direction while a change is announced, and the
 * grinder mouth along the back wall. Reads the hall layout of core only.
 */
import Phaser from 'phaser';
import type { HallLayout } from '../core/roomgen';
import type { View } from './view';
import { CAST } from './cast';

const ARROW_GAP = 40, DEPTH_BELT = -4e5 + 4, DEPTH_ARROW = -3e5 + 4;

export class HallView {
  private belts: Phaser.GameObjects.TileSprite[] = [];
  private arrows: Phaser.GameObjects.Image[][] = [];
  private grinders: Phaser.GameObjects.Image[] = [];
  private t = 0;

  constructor(sc: Phaser.Scene, private h: HallLayout) {
    for (const l of h.lanes) {
      const len = l.y1 - l.y0, wid = l.x1 - l.x0;
      this.belts.push(sc.add.tileSprite(0, 0, len, wid, CAST, 'p/belt/0').setRotation(Math.PI / 2).setDepth(DEPTH_BELT));
      const row: Phaser.GameObjects.Image[] = [];
      for (let k = 0; k < Math.floor(len / ARROW_GAP); k++) row.push(sc.add.image(0, 0, CAST, 'p/arrow/on').setDepth(DEPTH_ARROW).setScale(1.3));
      this.arrows.push(row);
    }
    const m = h.mouth, n = Math.max(1, Math.round((m.x1 - m.x0) / 64));
    for (let i = 0; i < n; i++) this.grinders.push(sc.add.image(0, 0, CAST, 'p/grinder/0/0').setScale(((m.x1 - m.x0) / n) / 64));
  }

  update(dt: number, v: View): void {
    this.t += dt;
    const h = this.h;
    for (let i = 0; i < h.lanes.length; i++) {
      const l = h.lanes[i], cx = (l.x0 + l.x1) / 2, cy = (l.y0 + l.y1) / 2;
      const b = this.belts[i];
      b.setPosition(v.vx(cx, cy), v.vy(cx, cy));
      b.tilePositionX -= l.vy * dt;
      // arrows: current direction; while a change is announced they blink in the next direction
      const ann = l.announce > 0, dir = ann ? Math.sign(l.next) || 1 : Math.sign(l.vy) || 1;
      const on = !ann || Math.floor(this.t * 8) % 2 === 0;
      const len = l.y1 - l.y0, off = ((this.t * Math.abs(l.vy)) % ARROW_GAP + ARROW_GAP) % ARROW_GAP;
      const row = this.arrows[i];
      for (let k = 0; k < row.length; k++) {
        const d = k * ARROW_GAP + (ann ? ARROW_GAP / 2 : off), y = dir > 0 ? l.y0 + d : l.y1 - d;
        row[k].setPosition(v.vx(cx, y), v.vy(cx, y)).setRotation(dir > 0 ? Math.PI / 2 : -Math.PI / 2)
          .setFrame(on ? 'p/arrow/on' : 'p/arrow/off').setTint(ann ? 0xff4a2a : 0xffffff).setAlpha(Math.min(1, Math.min(d, len - d) / 16));
      }
    }
    const m = h.mouth, n = this.grinders.length, f = Math.floor(this.t * 10) & 3;
    for (let i = 0; i < n; i++) {
      const x = m.x0 + ((i + 0.5) * (m.x1 - m.x0)) / n, y = m.y0 - 2;
      const sy = v.vy(x, y);
      this.grinders[i].setFrame(`p/grinder/${f}/0`).setPosition(v.vx(x, y), sy).setDepth(sy);
    }
  }

  destroy(): void {
    for (const b of this.belts) b.destroy();
    for (const r of this.arrows) for (const a of r) a.destroy();
    for (const g of this.grinders) g.destroy();
  }
}

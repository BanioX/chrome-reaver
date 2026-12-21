/**
 * Blauer Wegweiser (Teil 2.4): sobald der Raum frei ist, zeigen drei Pfeile am Boden vor Null den kürzesten Weg zur
 * nächsten offenen Ausgangstür (BFS-Flow-Field aus core/nav.ts, um Wände und Deckung herum). Blau, nicht Cyan: Cyan
 * gehört der Spielerfigur, Orange den Warnungen der Gegner. Abschaltbar (Einstellung «Wegweiser»).
 */
import type Phaser from 'phaser';
import type { Session } from '../core/session';
import { FlowField, exitGoals, FAR } from '../core/nav';
import type { View } from './view';
import { TILE } from '../core/level';
import { DEPTH_DECAL } from './renderer';

export const GUIDE_COL = 0x3f8cff;
/** Weg bis zum ersten Pfeil (Welt-px, frei von der Figur), Abstand der Pfeile, ihre Zahl, Kacheln vor der Tür, ab denen sie verschwinden */
const AHEAD = 30, GAP = 26, CHEVRONS = 3, NEAR = 1;

export class Guide {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly flow = new FlowField();
  private readonly goals: number[] = [];
  private sig = '';
  /** gerade sichtbar, Richtung (Welt, Einheitsvektor), Abstand zur Tür in Kacheln (Tests: window.reaver.scene.guide) */
  shown = false; dx = 0; dy = 0; tiles = FAR;
  private readonly dir = [0, 0];
  constructor(scene: Phaser.Scene) { this.g = scene.add.graphics().setDepth(DEPTH_DECAL + 6); }

  update(s: Session, v: View, on: boolean, time: number): void {
    const g = this.g, w = s.world, p = w.player;
    g.clear();
    this.shown = false;
    if (!on || s.state !== 'room' || s.room.phase !== 'clear' || p.state === 'dead') return;
    const L = s.layout.level;
    exitGoals(s.layout, this.goals);
    if (!this.goals.length) return;
    const sig = this.goals.join(',') + '/' + L.version;
    if (sig !== this.sig) { this.sig = sig; this.flow.build(L, this.goals); }
    this.tiles = this.flow.dist(p.x, p.y);
    if (this.tiles <= NEAR || this.tiles >= FAR) return;
    if (!this.flow.step(L, p.x, p.y, this.dir)) return;
    this.dx = this.dir[0]; this.dy = this.dir[1]; this.shown = true;
    // three chevrons on the floor along the path ahead of the figure (the first one clear of the body)
    const path = this.flow.path(L, p.x, p.y, CHEVRONS + 4), pulse = 0.8 + Math.sin(time * 5) * 0.2;
    let px = p.x, py = p.y, ax = this.dx, ay = this.dy, d0 = 0;
    for (let k = 0, drawn = 0; drawn < CHEVRONS; k++) {
      // walk AHEAD px between chevrons along the path (straight on past its end)
      const t = path[Math.min(path.length - 1, k + 1)];
      const tx = t !== undefined && k + 1 < path.length ? (t % L.cols + 0.5) * TILE : px + ax * TILE;
      const ty = t !== undefined && k + 1 < path.length ? ((t / L.cols | 0) + 0.5) * TILE : py + ay * TILE;
      const sl = Math.hypot(tx - px, ty - py) || 1;
      ax = (tx - px) / sl; ay = (ty - py) / sl;
      px = tx; py = ty; d0 += sl;
      if (d0 < AHEAD + drawn * GAP) continue;
      this.chevron(v, px, py, ax, ay, pulse * (1 - drawn * 0.22));
      drawn++;
      if (k > CHEVRONS + 8) break;
    }
  }
  private chevron(v: View, wx: number, wy: number, dx: number, dy: number, a: number): void {
    const g = this.g, sx = v.vx(wx, wy), sy = v.vy(wx, wy);
    let ux = v.vx(wx + dx, wy + dy) - sx, uy = v.vy(wx + dx, wy + dy) - sy;
    const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
    const nx = -uy, ny = ux, L1 = 10, W1 = 11, T = 7;
    // a flat chevron: tip ahead, two arms back (floor perspective: y squashed)
    const q = (f: number, s: number): [number, number] => [sx + ux * f + nx * s, sy + (uy * f + ny * s) * 0.7];
    const tip = q(L1, 0), l = q(-L1 * 0.4, W1), r = q(-L1 * 0.4, -W1), li = q(-L1 * 0.4 - T, W1 - 1), ri = q(-L1 * 0.4 - T, -W1 + 1), ti = q(L1 - T, 0);
    g.fillStyle(GUIDE_COL, 0.22 * a); g.fillEllipse(sx, sy, 34, 16);
    g.fillStyle(GUIDE_COL, 0.95 * a);
    g.fillTriangle(tip[0], tip[1], l[0], l[1], li[0], li[1]); g.fillTriangle(tip[0], tip[1], li[0], li[1], ti[0], ti[1]);
    g.fillTriangle(tip[0], tip[1], r[0], r[1], ri[0], ri[1]); g.fillTriangle(tip[0], tip[1], ri[0], ri[1], ti[0], ti[1]);
    g.lineStyle(1, 0xdcecff, 0.9 * a);
    g.lineBetween(l[0], l[1], tip[0], tip[1]); g.lineBetween(tip[0], tip[1], r[0], r[1]);
  }
  destroy(): void { this.g.destroy(); }
}

/**
 * Drop staging on screen (design 4.4, A§6). Consumes the core's fx 'stage' (k = step kind, v = duration,
 * c = rarity index, x2 = 1 camera move allowed). The core freezes the enemies on a legendary step; here:
 * - legendary: a tall red pillar that rises and fades, ground ring, own stinger, ONE full-screen flash, text "LEGENDE";
 * - signature: gold and red pillar, the gold crown over it, camera move to the drop (when allowed), the stinger,
 *   text "SIGNATUR GEBORGEN" (the weapon already turns in its pillar through LootView);
 * - reduce motion: no flash, no camera move, no sparks; pillar and text only.
 * Only steps of rare drops and up exist (the queue filters); a rare 'drop' step gets a small ring and nothing else.
 */
import Phaser from 'phaser';
import type { FxEvent } from '../core/fx';
import type { World } from '../core/world';
import type { Renderer } from './renderer';
import { ATLAS } from './meta';
import { CAST } from './cast';
import { RARITY, RARITY_IDS } from '../art/palette';
import { pillarCovers, STAGE_COVER_ALPHA } from './feel';

const RED = 0xff2b2b, GOLD = 0xffc23a;

export class StageView {
  private beam: Phaser.GameObjects.Image;
  private core: Phaser.GameObjects.Image;
  private crown: Phaser.GameObjects.Image;
  private pendX: number | null = null; private pendY = 0;
  private t = 0; private dur = 0; private x = 0; private y = 0; private sig = false;
  /** text callback (DOM): kind 'legendary' | 'signature' */
  onText: (kind: 'legendary' | 'signature') => void = () => {};
  /** steps shown (tests) */
  shown = 0;

  constructor(sc: Phaser.Scene, private r: Renderer, private w: World) {
    this.beam = sc.add.image(0, 0, ATLAS, 'fx/glow').setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setOrigin(0.5, 0.5);
    this.core = sc.add.image(0, 0, ATLAS, 'fx/px').setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setOrigin(0.5, 1);
    this.crown = sc.add.image(0, 0, CAST, 'm/signature').setVisible(false);
  }

  /** fx hook: true when the event was a staging step */
  fx(e: FxEvent): boolean {
    // a signature whose camera move had to wait (telegraph near): the camera goes to it after the clear
    if (e.type === 'roomClear' && this.pendX !== null) { if (!this.r.settings.calm) { const w = this.w; w.focusT = Math.max(w.focusT, 1.1); w.focusX = this.pendX; w.focusY = this.pendY; } this.pendX = null; return false; }
    if (e.type !== 'stage') return false;
    const r = this.r, calm = r.settings.calm, k = e.k;
    const col = RARITY[RARITY_IDS[e.c] ?? 'rare']?.color ?? RED;
    if (k === 'drop') { r.ring(e.x, e.y, 1.1, col, 0.45); return true; }
    if (k !== 'legendary' && k !== 'signature') return k === 'finisher' || k === 'tear';
    this.shown++;
    const sig = k === 'signature';
    this.t = 0; this.dur = Math.max(0.6, e.v); this.x = e.x; this.y = e.y; this.sig = sig;
    r.ring(e.x, e.y, sig ? 3 : 2.2, sig ? GOLD : RED, 0.7);
    r.addLight(e.x, e.y, sig ? 180 : 140, sig ? GOLD : RED, Math.min(1.2, this.dur));
    // one full-screen flash per step (the renderer also caps it at 3 per second); none with reduce motion
    if (!calm) {
      r.flash(sig ? GOLD : RED, sig ? 0.35 : 0.28);
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 70;
        r.parts.spawn({ x: e.x, y: e.y, z: 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 120 + Math.random() * 160, life: 0.7 + Math.random() * 0.5, frame: 'fx/spark', color: i % 3 ? (sig ? GOLD : RED) : 0xffffff, orient: 1, stretch: 1.2, drag: 0.3 });
      }
      // signature: the camera drifts to the drop (the core allows it only without a telegraph near)
      if (sig && e.x2 <= 0) { this.pendX = e.x; this.pendY = e.y; }
      if (sig && e.x2 > 0) { const w = this.w; w.focusT = Math.max(w.focusT, this.dur * 0.7); w.focusX = e.x; w.focusY = e.y; }
    }
    r.onSfx(sig ? 'signature' : 'legend', { vol: 1 });
    r.onRumble(sig ? 0.8 : 0.6, sig ? 400 : 250);
    this.onText(sig ? 'signature' : 'legendary');
    return true;
  }

  update(dt: number): void {
    if (this.dur <= 0) return;
    this.t += dt;
    const v = this.r.view, k = this.t / this.dur;
    if (k >= 1) { this.dur = 0; this.beam.setVisible(false); this.core.setVisible(false); this.crown.setVisible(false); return; }
    const sx = v.vx(this.x, this.y), sy = v.vy(this.x, this.y);
    // rises fast (first 15 %), holds, fades in the last 35 %
    const rise = Math.min(1, k / 0.15), a0 = k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1;
    const h = (this.sig ? 220 : 170) * rise, col = this.sig ? GOLD : RED;
    // the pillar never covers the player (H7): it thins out while the player stands in its column
    const p = this.w.player, px = v.vx(p.x, p.y), py = v.vy(p.x, p.y);
    const a = a0 * (pillarCovers(px - sx, py - sy, h) ? STAGE_COVER_ALPHA : 1);
    this.beam.setVisible(true).setTint(RED).setPosition(sx, sy - h * 0.5).setDepth(sy + 1).setScale(this.sig ? 1.1 : 0.9, h / 30).setAlpha(0.75 * a);
    this.core.setVisible(true).setTint(col).setPosition(sx, sy).setDepth(sy + 1.1).setScale(this.sig ? 5 : 3, h).setAlpha(0.8 * a);
    if (this.sig) this.crown.setVisible(true).setPosition(sx, sy - h - 10 + Math.sin(this.t * 4) * 2).setDepth(sy + 2).setScale(2.2).setAlpha(a);
  }

  destroy(): void { this.beam.destroy(); this.core.destroy(); this.crown.destroy(); }
}

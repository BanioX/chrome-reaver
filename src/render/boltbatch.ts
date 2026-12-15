/**
 * Enemy bolts as two batched Blitter objects (perf stage): an additive glow (fx/glowS at scale 1.15, the tint of the
 * bolt) and a core on top (fx/dot, 2.6 px, additive like before: the dark core colour barely shows). It replaces one Image per bolt plus one Graphics circle per bolt:
 * the display list holds 2 objects instead of 600, the depth sort and the per-object render step go away, and no
 * circle is tessellated. Same picture as the Images (origin 0.5) and the circle cores.
 * Hidden bobs keep visible = true and alpha 0 (the Blitter skips them without rebuilding its render list).
 */
import Phaser from 'phaser';
import { ATLAS } from './meta';

const GLOW_S = 1.15, GLOW_HALF = 8, CORE_S = 1.3, CORE_HALF = 1;

export class BoltBatch {
  private glow: Phaser.GameObjects.Blitter;
  private core: Phaser.GameObjects.Blitter;
  private g: Phaser.GameObjects.Bob[] = [];
  private c: Phaser.GameObjects.Bob[] = [];
  private n = 0; private shown = 0;

  constructor(scene: Phaser.Scene, cap: number, depthGlow: number, depthCore: number, coreColor: number, coreAlpha: number) {
    this.glow = scene.add.blitter(0, 0, ATLAS).setScale(GLOW_S).setBlendMode(Phaser.BlendModes.ADD).setDepth(depthGlow);
    // additive like the Graphics layer the cores were drawn on before (gFx): the picture stays the same
    this.core = scene.add.blitter(0, 0, ATLAS).setScale(CORE_S).setBlendMode(Phaser.BlendModes.ADD).setDepth(depthCore);
    for (let i = 0; i < cap; i++) {
      this.g.push(this.glow.create(0, 0, 'fx/glowS').setAlpha(0));
      this.c.push(this.core.create(0, 0, 'fx/dot').setTint(coreColor).setAlpha(0));
    }
    this.coreA = coreAlpha;
  }
  private coreA: number;

  begin(): void { this.n = 0; }

  /** one bolt at screen position (x, y) with the glow tint */
  add(x: number, y: number, tint: number): void {
    const i = this.n;
    if (i >= this.g.length) return;
    this.n++;
    const g = this.g[i], c = this.c[i];
    g.x = x / GLOW_S - GLOW_HALF; g.y = y / GLOW_S - GLOW_HALF; g.tint = tint; g.alpha = 1;
    c.x = x / CORE_S - CORE_HALF; c.y = y / CORE_S - CORE_HALF; c.alpha = this.coreA;
  }

  end(): void {
    for (let i = this.n; i < this.shown; i++) { this.g[i].alpha = 0; this.c[i].alpha = 0; }
    this.shown = this.n;
  }

  destroy(): void { this.glow.destroy(); this.core.destroy(); }
}

/**
 * See-through outline of Null when a tall piece (pillar, press, tank, high wall, boss hull) covers him (E-077,
 * playtest 21.12.2026: the old silhouette was a filled cyan blob about twice his size, only the upper body without its
 * scale). Every body image of the frame (legs, back, upper body, weapons) is drawn flat cyan into a small texture at
 * XR_RES times the world resolution, shifted to eight sides, then the same images erase the inside: a thin line around
 * the whole figure at its true size, nothing filled. Draws nothing while Null is in plain sight; no allocation per frame.
 */
import Phaser from 'phaser';

/** texture px per world px (thin, smooth line at the zoom of the phone) */
const XR_RES = 3;
/** side of the texture in world px around the body centre (body with a long weapon fits) */
const XR_SIZE = 110;
/** line width in texture px */
const XR_LINE = 2;
const SHIFTS: readonly (readonly [number, number])[] = [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]];

export class XRayOutline {
  private tex: Phaser.Textures.DynamicTexture;
  readonly img: Phaser.GameObjects.Image;
  private helpers: Phaser.GameObjects.Image[] = [];
  private n = 0;
  private xs = new Float64Array(8);
  private ys = new Float64Array(8);
  private readonly key: string;

  constructor(scene: Phaser.Scene, depth: number, color: number, key = 'xray') {
    this.key = key;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const side = XR_SIZE * XR_RES;
    this.tex = scene.textures.addDynamicTexture(key, side, side)!;
    this.tex.setSmoothPixelArt(false); this.tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.img = scene.add.image(0, 0, key).setDepth(depth).setScale(1 / XR_RES).setVisible(false);
    for (let i = 0; i < 8; i++) this.helpers.push(scene.make.image({ x: 0, y: 0, key: '__WHITE' }, false).setTint(color).setTintMode(Phaser.TintModes.FILL));
  }

  /** start a frame */
  begin(): void { this.n = 0; }
  /** add a body image (skipped when hidden) */
  add(src: Phaser.GameObjects.Image): void {
    if (!src.visible || this.n >= this.helpers.length) return;
    const h = this.helpers[this.n++];
    if (h.texture.key !== src.texture.key || h.frame.name !== src.frame.name) h.setTexture(src.texture.key, src.frame.name);
    h.setOrigin(src.originX, src.originY).setFlipX(src.flipX).setRotation(src.rotation).setScale(src.scaleX * XR_RES, src.scaleY * XR_RES);
    this.xs[this.n - 1] = src.x; this.ys[this.n - 1] = src.y;
  }
  /** draw the outline centred on (cx, cy) with `alpha`, or hide it */
  end(show: boolean, cx: number, cy: number, depth: number, alpha: number): void {
    if (!show || !this.n) { if (this.img.visible) this.img.setVisible(false); return; }
    const t = this.tex, half = (XR_SIZE * XR_RES) / 2;
    t.clear();
    for (let i = 0; i < this.n; i++) {
      const h = this.helpers[i];
      h.setPosition((this.xs[i] - cx) * XR_RES + half, (this.ys[i] - cy) * XR_RES + half);
      for (const [dx, dy] of SHIFTS) t.draw(h, dx * XR_LINE, dy * XR_LINE);
    }
    for (let i = 0; i < this.n; i++) t.erase(this.helpers[i], 0, 0);
    t.render();
    this.img.setPosition(cx, cy).setDepth(depth).setAlpha(alpha).setVisible(true);
  }
  destroy(): void {
    this.img.destroy();
    for (const h of this.helpers) h.destroy();
    this.tex.destroy();
    void this.key;
  }
}

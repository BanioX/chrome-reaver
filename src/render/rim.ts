/**
 * Rim light (playtest finding 4, lead note H2): figures must separate from the dark floor at a glance. A rim is a
 * flat-tinted copy of a figure image drawn just behind it, shifted by a fraction of a world pixel, so only a thin edge
 * shows. The player gets a cool rim on both sides, enemies a warm rim from above (one copy each, cheap in a crowd).
 * Nothing here allocates per frame.
 */
import Phaser from 'phaser';

/** colours and strength of the rims; offsets in world px (the camera zooms them to about 1.5 to 2.5 screen px) */
/** `ownOn`: Null's cool rim; off since Teil 1.2 (E-071: thick ink instead, Null reads by the cyan in visor, lines and blade) */
export const RIM = { own: 0x7ff4ff, ownAlpha: 0.85, ownOff: 0.75, ownOn: false, foe: 0xff8a3a, foeAlpha: 0.7, foeOff: 0.7 } as const;

/** shifts of the player's rim copies: left, right, up */
const OWN_SHIFT: readonly (readonly [number, number])[] = [[-1, 0], [1, 0], [0, -1]];

/** copy the look of `src` into `dst` (texture, frame, origin, scale, flip) */
function copy(dst: Phaser.GameObjects.Image, src: Phaser.GameObjects.Image): void {
  if (dst.texture.key !== src.texture.key || dst.frame.name !== src.frame.name) dst.setTexture(src.texture.key, src.frame.name);
  dst.setOrigin(src.originX, src.originY).setScale(src.scaleX, src.scaleY).setFlipX(src.flipX).setRotation(src.rotation);
}

/** The player's cool rim: three flat cyan copies of each body image (lower, back, upper) behind the body */
export class OwnRim {
  private imgs: Phaser.GameObjects.Image[] = [];
  constructor(scene: Phaser.Scene, layers: number) {
    for (let i = 0; i < layers * OWN_SHIFT.length; i++) {
      this.imgs.push(scene.add.image(0, 0, '__WHITE').setVisible(false).setTint(RIM.own).setTintMode(Phaser.TintModes.FILL));
    }
  }
  /** follow the body images `src` (hidden ones hide their rim); `alpha` fades it (blink, death) */
  draw(src: readonly Phaser.GameObjects.Image[], alpha: number): void {
    const n = OWN_SHIFT.length;
    for (let l = 0; l < src.length; l++) {
      const s = src[l];
      for (let k = 0; k < n; k++) {
        const im = this.imgs[l * n + k];
        if (!im) continue;
        if (!s.visible || alpha <= 0) { if (im.visible) im.setVisible(false); continue; }
        copy(im, s);
        im.setPosition(s.x + OWN_SHIFT[k][0] * RIM.ownOff, s.y + OWN_SHIFT[k][1] * RIM.ownOff).setDepth(s.depth - 0.08).setAlpha(RIM.ownAlpha * alpha * s.alpha).setVisible(true);
      }
    }
  }
  hide(): void { for (const im of this.imgs) if (im.visible) im.setVisible(false); }
  destroy(): void { for (const im of this.imgs) im.destroy(); }
}

/** One warm rim copy per enemy body image (lit from above) */
export function foeRim(dst: Phaser.GameObjects.Image, src: Phaser.GameObjects.Image, on: boolean): void {
  if (!on || !src.visible) { if (dst.visible) dst.setVisible(false); return; }
  copy(dst, src);
  dst.setPosition(src.x, src.y - RIM.foeOff * Math.max(1, src.scaleX)).setDepth(src.depth - 0.08).setAlpha(RIM.foeAlpha * src.alpha).setVisible(true);
}

/** a pooled rim image for an enemy */
export const foeRimImage = (scene: Phaser.Scene): Phaser.GameObjects.Image =>
  scene.add.image(0, 0, '__WHITE').setVisible(false).setTint(RIM.foe).setTintMode(Phaser.TintModes.FILL);

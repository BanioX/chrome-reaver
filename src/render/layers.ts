/**
 * Pool layers (perf stage): pooled objects that share one fixed depth (enemy shadows and glows, projectile images,
 * particles, damage texts) live in a Phaser Layer at that depth instead of the scene's display list. The scene list
 * shrinks by about 2000 objects, so the depth sort that runs on every frame (the figures move) sorts far fewer
 * objects; inside a layer nothing changes depth, so it never sorts. The picture stays the same: the layer sits at the
 * depth its objects had, and it is created where the pool was created (same order among equal depths).
 */
import Phaser from 'phaser';

export function poolLayer(scene: Phaser.Scene, depth: number): Phaser.GameObjects.Layer {
  return scene.add.layer().setDepth(depth);
}

/** an Image created straight into a layer (never added to the scene list first: no removal from a long list) */
export function layerImage(layer: Phaser.GameObjects.Layer, key: string, frame: string): Phaser.GameObjects.Image {
  const im = new Phaser.GameObjects.Image(layer.scene, 0, 0, key, frame);
  layer.add(im);
  return im;
}

/**
 * The player on screen: body from the part atlas (fallback: the old hero frames until the atlas is ready),
 * shadow and ring, charge glow at the weapon (builds up, flashes when full, second ring for overflow),
 * equip spark when a new look switches in, afterimages and desaturation during the perfect-dodge slow motion.
 */
import Phaser from 'phaser';
import type { World } from '../core/world';
import { P } from '../art/palette';
import { ATLAS } from './meta';
import { PlayerBody, newPose } from './body';
import { PoseState } from './playerpose';
import { CHARGE_FX, PERFECT_FX } from './feel';
import type { Renderer } from './renderer';

const GHOSTS = 24;

export class PlayerView {
  readonly body: PlayerBody;
  readonly pose = newPose();
  readonly ps = new PoseState();
  private glow: Phaser.GameObjects.Image;
  private ringO: Phaser.GameObjects.Image;
  private ghosts: Phaser.GameObjects.Image[] = [];
  private ghostT: Float32Array;
  private gi = 0;
  private ghostAcc = 0;
  private fullFlashT = 0;
  private wasFull = false;
  /** body drawn from the atlas this frame */
  ok = false;

  constructor(private r: Renderer, scene: Phaser.Scene) {
    this.body = new PlayerBody(scene);
    this.glow = scene.add.image(0, 0, ATLAS, 'fx/glow').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.ringO = scene.add.image(0, 0, ATLAS, 'fx/ring').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    for (let i = 0; i < GHOSTS; i++) this.ghosts.push(scene.add.image(0, 0, ATLAS, 'fx/px').setVisible(false).setBlendMode(Phaser.BlendModes.ADD));
    this.ghostT = new Float32Array(GHOSTS);
  }

  /** Draw the body; returns false when the caller must draw the fallback figure */
  draw(w: World, dt: number, sx: number, sy: number, alpha: number): boolean {
    const p = w.player, b = this.body;
    b.follow(p.kit?.look, p.stance);
    this.ps.fill(w, dt, this.r.rot, this.pose, (role, an) => b.count(role, an));
    this.ok = b.draw(this.pose, sx, sy - p.z, sy, alpha);
    if (b.switched) { b.switched = false; this.equipSpark(p.x, p.y); }
    // tint: slow motion keeps Null bright and cold, hit flash white
    if (this.ok) {
      if (p.overclock > 0) b.tint(0x1a3040, Phaser.TintModes.ADD);
      else b.tint(0x000000, Phaser.TintModes.ADD);
    }
    this.charge(w, dt, sx, sy - p.z);
    this.afterimages(w, dt);
    return this.ok;
  }

  /** charge building at the weapon: glow grows, flash when full, second ring for overflow */
  private charge(w: World, dt: number, sx: number, sy: number): void {
    const p = w.player, max = p.stats?.chargeMax ?? 100, k = Math.min(1, p.charge / Math.max(1, max)), over = p.charge > max + 0.5;
    const gx = sx + (this.ok ? this.body.gripX : 0), gy = sy + (this.ok ? this.body.gripY : -14);
    const pulse = 0.85 + 0.15 * Math.sin(this.r.t * (6 + k * 10));
    this.glow.setVisible(k > 0.05 && p.state !== 'dead').setPosition(gx, gy).setDepth(sy + 0.05).setTint(k >= 1 ? 0xe8ffff : P.cyan)
      .setScale(0.12 + k * 0.32 * pulse).setAlpha(0.25 + k * 0.55);
    this.fullFlashT -= dt;
    const full = k >= 1;
    if (full && !this.wasFull && this.fullFlashT <= 0) {
      this.fullFlashT = CHARGE_FX.fullFlashGap;
      this.r.ring(p.x, p.y, 1.1, 0xe8ffff, 0.3);
      this.r.parts.spawn({ x: p.x, y: p.y, z: p.z + 14, life: 0.18, frame: 'fx/glow', color: 0xffffff, s0: 0.9, s1: 0.2, a0: this.r.settings.calm ? 0.4 : 0.9 });
      this.r.onSfx('chargeFull', { vol: 0.6 });
    }
    this.wasFull = full;
    if (over) {
      const ok2 = Math.min(1, (p.charge - max) / max);
      this.ringO.setVisible(true).setPosition(sx, sy - 14).setDepth(sy + 0.06).setTint(0xe8ffff).setRotation(this.r.t * 3)
        .setScale(0.55 + 0.05 * Math.sin(this.r.t * 12)).setAlpha(0.35 + ok2 * 0.5);
    } else this.ringO.setVisible(false);
  }

  /** perfect dodge slow motion: cold afterimages of the body trail behind */
  private afterimages(w: World, dt: number): void {
    const p = w.player;
    if (p.overclock > 0 || p.state === 'dash') {
      this.ghostAcc += dt;
      if (this.ghostAcc >= PERFECT_FX.every) { this.ghostAcc = 0; this.snap(p.overclock > 0 ? 0x7ff0ff : 0x3f9fd8); }
    }
    for (let i = 0; i < GHOSTS; i++) {
      if (this.ghostT[i] <= 0) continue;
      this.ghostT[i] -= dt;
      const im = this.ghosts[i];
      if (this.ghostT[i] <= 0) { im.setVisible(false); continue; }
      im.setAlpha(0.45 * (this.ghostT[i] / PERFECT_FX.life));
    }
  }

  private snap(tint: number): void {
    const b = this.body;
    const src = this.ok ? [b.lower, b.upper] : [];
    for (const s of src) {
      if (!s.visible) continue;
      const im = this.ghosts[this.gi]; this.ghostT[this.gi] = PERFECT_FX.life; this.gi = (this.gi + 1) % GHOSTS;
      im.setTexture(s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setPosition(s.x, s.y).setDepth(s.depth - 0.5)
        .setTint(tint).setTintMode(Phaser.TintModes.FILL).setAlpha(0.45).setVisible(true);
    }
  }

  /** the new look is in: a short spark burst over the body */
  private equipSpark(x: number, y: number): void {
    const r = this.r;
    r.ring(x, y, 1.3, P.cyan, 0.4);
    for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 90; r.parts.spawn({ x, y, z: 4 + Math.random() * 26, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 40 + Math.random() * 60, life: 0.4 + Math.random() * 0.3, frame: 'fx/spark', color: i % 3 ? P.cyan : 0xffffff, orient: 1, stretch: 1.2, grav: 160 }); }
    r.onSfx('equip');
  }

  hide(): void { this.body.hide(); this.glow.setVisible(false); this.ringO.setVisible(false); }

  destroy(): void { this.body.destroy(); this.glow.destroy(); this.ringO.destroy(); for (const g of this.ghosts) g.destroy(); }
}

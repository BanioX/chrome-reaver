/**
 * The player on screen: body from the part atlas (fallback: the old hero frames until the atlas is ready),
 * shadow and ring, charge glow at the gun (builds up; GELADEN: bright white-cyan as long as the bar holds a strong
 * round, Player.loaded, E-048; the cue itself is fx 'loaded' in switchfx.ts; second ring for overflow),
 * equip spark when a new look switches in, afterimages and desaturation during the perfect-dodge slow motion.
 */
import Phaser from 'phaser';
import type { World } from '../core/world';
import { P } from '../art/palette';
import { ATLAS } from './meta';
import { PlayerBody, newPose } from './body';
import { PoseState } from './playerpose';
import { PERFECT_FX } from './feel';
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
  draw(w: World, dt: number, sx: number, sy: number, alpha: number, lift = 0): boolean {
    const p = w.player, b = this.body;
    b.follow(p.kit?.look, (p.stance === 1 ? p.gHand : p.mHand) ? 1 : 0);
    this.ps.fill(w, dt, this.r.rot, this.pose, (role, an) => b.count(role, an));
    this.ok = b.draw(this.pose, sx, sy - p.z - lift, sy, alpha);
    if (b.switched) { b.switched = false; this.equipSpark(p.x, p.y); }
    // tint: slow motion keeps Null bright and cold, hit flash white
    if (this.ok) {
      if (p.overclock > 0) b.tint(0x1a3040, Phaser.TintModes.ADD);
      else b.tint(0x000000, Phaser.TintModes.ADD);
    }
    this.charge(w, dt, sx, sy - p.z - lift);
    this.afterimages(w, dt);
    return this.ok;
  }

  /** charge building at the gun: the glow grows; loaded (GELADEN until LEER): bright, bigger, pulsing; overflow ring */
  private charge(w: World, dt: number, sx: number, sy: number): void {
    void dt;
    const p = w.player, max = p.stats?.chargeMax ?? 100, k = Math.min(1, p.charge / Math.max(1, max)), over = p.charge > max + 0.5;
    const gx = sx + (this.ok ? this.body.gripX : 0), gy = sy + (this.ok ? this.body.gripY : -14);
    const on = p.state !== 'dead';
    if (p.loaded) {
      const pulse = 0.8 + 0.2 * Math.sin(this.r.t * 9);
      this.glow.setVisible(on).setPosition(gx, gy).setDepth(sy + 0.05).setTint(0xe8ffff).setScale(0.55 * pulse + 0.1).setAlpha(0.95);
    } else {
      // building: a small cyan glow, a third of the loaded look at most (the full state must stand out)
      this.glow.setVisible(on && k > 0.05).setPosition(gx, gy).setDepth(sy + 0.05).setTint(P.cyan).setScale(0.08 + k * 0.16).setAlpha(0.2 + k * 0.35);
    }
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
      // the body is drawn at 1/res (Fassung D2): the afterimage takes the same scale (E-083: it was twice the size)
      im.setTexture(s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setScale(s.scaleX, s.scaleY).setPosition(s.x, s.y).setDepth(s.depth - 0.5)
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

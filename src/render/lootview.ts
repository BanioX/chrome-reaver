/**
 * Items on the ground (design 3.8): the ground form of the base rotates in a light pillar in the rarity colour,
 * with the shape marker of the rarity above it (legendary diamond, signature crown: shapes for colour-blind players).
 */
import Phaser from 'phaser';
import type { World } from '../core/world';
import type { View } from './view';
import { P, RARITY } from '../art/palette';
import { ATLAS } from './meta';
import { CAST, groundFrame } from './cast';

/** pillar height by rarity index (normal .. ancient) */
const PILLAR_H = [26, 34, 46, 70, 84, 58, 90];
const RANK: Record<string, number> = { normal: 0, reinforced: 1, rare: 2, legendary: 3, signature: 4, set: 5, ancient: 6 };
/** body-part slots use the slot ground form (head, torso ...), weapons their base */
const groundKey = (base: string, slot: string): string => (slot === 'melee' || slot === 'ranged' ? base : slot);

export class LootView {
  private form: Phaser.GameObjects.Image[] = [];
  private beam: Phaser.GameObjects.Image[] = [];
  private core: Phaser.GameObjects.Image[] = [];
  private pool: Phaser.GameObjects.Image[] = [];
  private mark: Phaser.GameObjects.Image[] = [];
  private t = 0;

  constructor(sc: Phaser.Scene, private w: World) {
    for (let i = 0; i < w.fieldItems.length; i++) {
      this.pool.push(sc.add.image(0, 0, ATLAS, 'fx/glow').setVisible(false).setBlendMode(Phaser.BlendModes.ADD));
      this.beam.push(sc.add.image(0, 0, ATLAS, 'fx/glow').setVisible(false).setBlendMode(Phaser.BlendModes.ADD));
      this.core.push(sc.add.image(0, 0, ATLAS, 'fx/px').setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setOrigin(0.5, 1));
      this.form.push(sc.add.image(0, 0, CAST, 'm/normal').setVisible(false).setOrigin(0.5, 0.5));
      this.mark.push(sc.add.image(0, 0, CAST, 'm/normal').setVisible(false));
    }
  }

  update(dt: number, v: View, hw: number, hh: number): void {
    this.t += dt;
    const its = this.w.fieldItems;
    for (let i = 0; i < its.length; i++) {
      const q = its[i], fm = this.form[i];
      const sx = q.alive && q.seed ? v.vx(q.x, q.y) : 0, sy = q.alive && q.seed ? v.vy(q.x, q.y) : 0;
      if (!q.alive || !q.seed || sx < -hw || sx > hw || sy < -hh || sy > hh + 90) {
        if (fm.visible) { fm.setVisible(false); this.beam[i].setVisible(false); this.core[i].setVisible(false); this.pool[i].setVisible(false); this.mark[i].setVisible(false); }
        continue;
      }
      const it = q.seed, rk = RANK[it.rarity] ?? 0, col = RARITY[it.rarity]?.color ?? P.chromeL;
      const h = PILLAR_H[rk], pulse = Math.sin(this.t * 3 + i);
      // pool of light on the floor, a wide soft pillar and a thin bright core
      this.pool[i].setVisible(true).setPosition(sx, sy).setDepth(sy - 2).setTint(col).setScale(0.9 + rk * 0.08, 0.45 + rk * 0.04).setAlpha(0.55);
      this.beam[i].setVisible(true).setPosition(sx, sy - h * 0.45).setDepth(sy - 1).setTint(col).setScale(0.4 + rk * 0.04, (h + pulse * 3) / 34).setAlpha(Math.min(1, 0.8 + rk * 0.05));
      this.core[i].setVisible(true).setPosition(sx, sy).setDepth(sy - 1).setTint(col).setScale(1, h * 0.85 + pulse * 3).setAlpha(0.45);
      // the item itself: ground form rotating (8 steps), bobbing over the floor
      const step = Math.floor(this.t * 5 + i * 3) & 7;
      const name = groundFrame(groundKey(it.base, it.slot), it.maker, step);
      const fy = sy - q.z - 9 - pulse * 1.5;
      if (name) fm.setVisible(true).setFrame(name).setOrigin(0.5, 0.5).setPosition(sx, fy).setDepth(sy + 0.5).setScale(1.4);
      else fm.setVisible(false);
      // rarity shape marker over the pillar (signature and ancient keep their own colour)
      const own = it.rarity === 'signature' || it.rarity === 'ancient';
      this.mark[i].setVisible(true).setFrame(`m/${it.rarity}`).setPosition(sx, sy - h * 0.55 - 6 + pulse * 1.5).setDepth(sy + 0.6)
        .setTint(own ? 0xffffff : col).setScale(rk >= 3 ? 1.1 : 0.85);
    }
  }
}

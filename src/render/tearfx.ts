/**
 * The tear-off on screen (A§4, A§6, lead decisions D1b and D2). Consumes fx 'tearoff' (a = direction player -> enemy,
 * v = rarity index, k = base, c = 1 full moment, z = height, x2 = part bit, y2 = landing distance, id = enemy index):
 * 1. hold: while the core freezes the world, the enemy is drawn normally and only the part that comes off is lit
 *    (its own cast image with a white rim and a light in the rarity colour);
 * 2. flight: the part itself (its cast image, twice its size for the full moment) flies on a short arc with sparks and
 *    a trail in the rarity colour, spinning, and lands where the core put the pickup (the pillar of LootView);
 * 3. land: a ring and a clink on the floor, the part fades into the pickup.
 * "ABGERISSEN" stands next to the enemy in the rarity colour. Short (normal enemy): a snap, no flash, a small kick.
 * Full (elite): one flash (the renderer caps flashes at 3 per second), shake, aberration. Reduce motion: no flash,
 * no shake, no sparks; the part still flies (it is the information), the text stays.
 */
import Phaser from 'phaser';
import type { FxEvent } from '../core/fx';
import type { World } from '../core/world';
import type { Renderer } from './renderer';
import { CAST, castMeta, castPart, dirOf } from './cast';
import { FoeView } from './foeview';
import { RARITY, RARITY_IDS, P } from '../art/palette';
import { SHAKE } from './feel';
import { t } from '../i18n';

/** timing and size of the two tear sizes (s, px, scale) */
export const TEAR_FX = {
  short: { hold: 0.07, fly: 0.36, arc: 30, scale: 1.6, sparks: 10, trail: 1, text: 1.1 },
  full: { hold: 0.16, fly: 0.6, arc: 50, scale: 2, sparks: 26, trail: 2, text: 1.5 },
  /** landing distance when the core sent none (no worn item on that part) */
  land: 18,
  /** height on the body where the part sits (px over the floor) */
  bodyZ: 15,
} as const;
const N = 6;

interface Flight {
  img: Phaser.GameObjects.Image; rim: Phaser.GameObjects.Image;
  live: boolean; full: boolean; t: number;
  x0: number; y0: number; x1: number; y1: number; col: number; spin: number; trailT: number;
}

const hex = (c: number): string => '#' + c.toString(16).padStart(6, '0');
/** rarity colour that reads on the dark floor (normal chrome is lifted to near white) */
export const tearColor = (rank: number): number => {
  const id = RARITY_IDS[rank] ?? 'normal';
  return id === 'normal' ? 0xe8eef4 : RARITY[id]?.color ?? 0xffffff;
};

export class TearFx {
  private fl: Flight[] = [];
  /** flights started (tests) */
  started = 0;

  constructor(sc: Phaser.Scene, private r: Renderer, private w: World) {
    for (let i = 0; i < N; i++) {
      const rim = sc.add.image(0, 0, CAST, 'm/normal').setVisible(false).setTintMode(Phaser.TintModes.FILL).setBlendMode(Phaser.BlendModes.ADD);
      const img = sc.add.image(0, 0, CAST, 'm/normal').setVisible(false);
      this.fl.push({ img, rim, live: false, full: false, t: 0, x0: 0, y0: 0, x1: 0, y1: 0, col: 0xffffff, spin: 0, trailT: 0 });
    }
  }

  /** fx 'tearoff'; false when the enemy has no cast part image (the caller falls back to the old debris) */
  start(e: FxEvent): boolean {
    const r = this.r, calm = r.settings.calm, full = e.c === 1;
    const en = this.w.enemies[e.id];
    const km = en && FoeView.has(en) ? castMeta()?.enemies[en.def.id] : undefined;
    const name = km && en ? castPart(en.def.id, en.variant, Math.max(0, en.tears - 1), dirOf(en.face + r.rot, km.dirs)) : null;
    const col = tearColor(e.v | 0), S = full ? TEAR_FX.full : TEAR_FX.short;
    // text next to the enemy, in the rarity colour
    r.dmgText(e.x, e.y, (e.z || 0) + 40, 0, hex(col), true, t('fx.tear'), '#05060c', S.text);
    r.addLight(e.x, e.y, full ? 130 : 80, col, full ? 0.6 : 0.3);
    r.onSfx(full ? 'tear' : 'tearSnap', { pan: r.pan(e.x, e.y) });
    r.onRumble(full ? 1 : 0.5, full ? 260 : 90);
    if (!calm) {
      if (full) { r.flash(0xffffff, 0.22); r.kick(SHAKE.tear); r.aberrate(0.7); } else r.kick(SHAKE.light);
      // sparks at the joint, mostly in the rarity colour
      for (let i = 0; i < S.sparks; i++) {
        const a = e.a + (Math.random() - 0.5) * 2.2, sp = 70 + Math.random() * (full ? 240 : 150);
        r.parts.spawn({ x: e.x, y: e.y, z: TEAR_FX.bodyZ, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 40 + Math.random() * 160, life: 0.3 + Math.random() * 0.4, frame: 'fx/spark', color: i % 2 === 0 ? col : P.molten, orient: 1, stretch: 1.5, grav: 360, drag: 0.2 });
      }
    }
    if (!name) return false;
    const f = this.fl.find((q) => !q.live) ?? this.fl[0];
    const land = e.y2 > 0 ? e.y2 : TEAR_FX.land;
    f.live = true; f.full = full; f.t = 0; f.col = col; f.trailT = 0;
    f.x0 = e.x; f.y0 = e.y; f.x1 = e.x + Math.cos(e.a) * land; f.y1 = e.y + Math.sin(e.a) * land;
    f.spin = (Math.cos(e.a) >= 0 ? 1 : -1) * (full ? 7 : 11);
    f.img.setTexture(CAST, name).setVisible(false).setRotation(0).setAlpha(1);
    f.rim.setTexture(CAST, name).setVisible(false).setTint(0xffffff).setRotation(0);
    this.started++;
    return true;
  }

  /** per frame (real time) */
  update(dt: number): void {
    const r = this.r, v = r.view, calm = r.settings.calm;
    for (const f of this.fl) {
      if (!f.live) continue;
      f.t += dt;
      const S = f.full ? TEAR_FX.full : TEAR_FX.short;
      const k = Math.max(0, f.t - S.hold) / S.fly;
      if (k >= 1.25) { f.live = false; f.img.setVisible(false); f.rim.setVisible(false); continue; }
      const u = Math.min(1, k);
      const x = f.x0 + (f.x1 - f.x0) * u, y = f.y0 + (f.y1 - f.y0) * u;
      const z = TEAR_FX.bodyZ * (1 - u) + 4 * u + S.arc * 4 * u * (1 - u);
      const sx = v.vx(x, y), sy = v.vy(x, y);
      const rot = f.t > S.hold ? f.spin * Math.min(f.t - S.hold, S.fly) : 0;
      // scale grows into the flight (the full moment reaches twice the size at the top of the arc)
      const sc = 1 + (S.scale - 1) * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5) * (k < 1 ? 1 : 1 - (k - 1) * 4);
      const a = k < 1 ? 1 : Math.max(0, 1 - (k - 1) * 4);
      f.img.setVisible(true).setPosition(sx, sy - z).setDepth(sy + 3).setScale(sc).setRotation(rot).setAlpha(a);
      // the rim: white on the hold, rarity colour in flight
      const hold = f.t < S.hold;
      f.rim.setVisible(true).setPosition(sx, sy - z).setDepth(sy + 2.9).setScale(sc * (hold ? 1.1 : 1.25)).setRotation(rot)
        .setTint(hold ? 0xffffff : f.col).setAlpha(a * (hold ? 0.55 : 0.85));
      if (k > 0 && k < 1) {
        // trail in the rarity colour
        f.trailT -= dt;
        if (f.trailT <= 0) {
          f.trailT = 0.016;
          for (let i = 0; i < S.trail; i++) r.parts.spawn({ x, y, z, life: 0.28, frame: 'fx/glowS', color: f.col, s0: (f.full ? 1.1 : 0.7), s1: 0.1, a0: 0.9 });
          if (!calm && Math.random() < 0.5) r.parts.spawn({ x, y, z, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, vz: 30, life: 0.25, frame: 'fx/spark', color: i2(f.col), orient: 1, stretch: 1.2, grav: 300 });
        }
      }
      if (k >= 1 && k - dt / S.fly < 1) {
        r.ring(f.x1, f.y1, f.full ? 1.4 : 0.9, f.col, 0.35);
        r.addLight(f.x1, f.y1, 60, f.col, 0.35);
        r.onSfx('tearLand', { pan: r.pan(f.x1, f.y1) });
      }
    }
  }

  destroy(): void { for (const f of this.fl) { f.img.destroy(); f.rim.destroy(); } }
}
const i2 = (c: number): number => (Math.random() < 0.5 ? c : 0xffffff);

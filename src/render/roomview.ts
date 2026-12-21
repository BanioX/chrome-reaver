/**
 * The room of a mission session on screen (design 3.9, 4.2), from the cast pieces of the hall: wall pieces along the
 * wall ring, exit doors (locked, open, the reward icon of the room behind, a fill ring while entering), conveyor
 * strips with moving arrow lights, presses with their crush zone and telegraph, scrap piles as destructible cover,
 * coolant tanks, pillars, drop pods with landing circles, conveyor gates and the cache container.
 * Reads the session only; room fx events (cover, press, pod, door, container) come through Renderer.onRoomFx.
 */
import Phaser from 'phaser';
import type { Renderer } from './renderer';
import { DEPTH_DECAL, DEPTH_LIGHT, DEPTH_TEXT } from './renderer';
import type { Session } from '../core/session';
import type { RoomProp, Door } from '../core/roomgen';
import type { FxEvent } from '../core/fx';
import { TILE } from '../core/level';
import { TAU } from '../core/math';
import { P } from '../art/palette';
import { ATLAS, stackFrame } from './meta';
import { CAST, castData, groundFrame } from './cast';
import { DROP_POD } from '../data/balance';
import { t } from '../i18n';
import { lipSparks } from './bossfx';
import { HallView } from './hallview';

/** belt texture scroll speed (px/s) and spacing of the arrow lights (px) */
const BELT_SPEED = 26, ARROW_GAP = 40;
const DOOR_SCALE = 1.25;
const REWARD_COL: Record<string, number> = { items: P.chromeL, elite: P.hostileL, legend: 0xff3b3b, credits: P.molten, scrap: P.steel, boss: P.red };

interface Piece { img: Phaser.GameObjects.Image; x: number; y: number; tall: boolean }
interface Belt { p: RoomProp; tile: Phaser.GameObjects.TileSprite; arrows: Phaser.GameObjects.Image[] }
interface Cover { p: RoomProp; img: Phaser.GameObjects.Image; hitT: number; zone: Phaser.GameObjects.Image | null }
interface DoorView { d: Door; img: Phaser.GameObjects.Image; icon: Phaser.GameObjects.Image; slot: Phaser.GameObjects.Image | null; label: Phaser.GameObjects.Text; was: boolean }
/** ground form shown for a door that promises an item of a slot (weapons: the starter bases) */
const SLOT_BASE: Record<string, string> = { melee: 'blade', ranged: 'pulse' };

export class RoomView {
  private walls: Piece[] = [];
  private belts: Belt[] = [];
  private covers: Cover[] = [];
  private doors: DoorView[] = [];
  private cache: Phaser.GameObjects.Image | null = null;
  private gFloor: Phaser.GameObjects.Graphics;
  private gGlow: Phaser.GameObjects.Graphics;
  private t = 0;
  private hall: HallView | null = null;

  constructor(private sc: Phaser.Scene, private r: Renderer, private s: Session) {
    const L = s.layout, lv = L.level;
    this.gFloor = sc.add.graphics().setDepth(DEPTH_DECAL + 6);
    this.gGlow = sc.add.graphics().setDepth(DEPTH_LIGHT + 3).setBlendMode(Phaser.BlendModes.ADD);
    // wall ring: one piece per wall tile that borders the floor (from the level props of the wall ring)
    for (const q of lv.props) {
      if (q.model !== 'wall' && q.model !== 'wall_vent' && q.model !== 'low') continue;
      const cx = Math.floor(q.x / TILE), cy = Math.floor(q.y / TILE);
      const bottom = cy >= lv.rows - 2, side = !bottom && cy > 1 && (cx <= 1 || cx >= lv.cols - 2);
      const kind = q.model === 'low' || bottom ? 'low' : q.model === 'wall_vent' && !side ? 'vent' : 'plate';
      const step = side ? 1 : 0;
      const img = sc.add.image(0, 0, CAST, `p/wall/${kind}/${step}`).setVisible(false);
      this.walls.push({ img, x: q.x, y: q.y + (bottom ? 2 : 4), tall: kind !== 'low' && bottom });
    }
    for (const p of L.props) {
      if (p.kind === 'conveyor') {
        const w = p.tw * TILE, h = p.th * TILE;
        const tile = sc.add.tileSprite(0, 0, w, h, CAST, 'p/belt/0').setDepth(DEPTH_DECAL + 4).setVisible(false);
        const arrows: Phaser.GameObjects.Image[] = [];
        for (let k = 0; k < Math.floor(w / ARROW_GAP) + 1; k++) arrows.push(sc.add.image(0, 0, CAST, 'p/arrow/on').setDepth(DEPTH_LIGHT + 4).setVisible(false));
        this.belts.push({ p, tile, arrows });
      } else {
        const img = sc.add.image(0, 0, CAST, 'p/scrap/0/0').setVisible(false);
        if (p.kind === 'tank') img.setTexture(ATLAS, stackFrame('coolant', 0));
        else if (p.kind === 'pillar') img.setFrame('p/wall/pillar/0');
        else if (p.kind === 'press') img.setFrame('p/press/up/0');
        else img.setFrame(`p/scrap/${p.id % 3}/${(p.id >> 2) & 3}`);
        const zone = p.kind === 'press' ? sc.add.image(0, 0, CAST, 'p/presszone/0/0').setDepth(DEPTH_DECAL + 5).setVisible(false) : null;
        this.covers.push({ p, img, hitT: 0, zone });
      }
    }
    for (const d of L.doors) {
      if (d.side !== 'exit') continue;
      const img = sc.add.image(0, 0, CAST, 'p/door/locked/0').setScale(DOOR_SCALE).setVisible(false);
      const icon = sc.add.image(0, 0, CAST, `r/${d.kind === 'boss' || d.kind === 'elite' || d.kind === 'cache' ? d.kind : 'fight'}`).setVisible(false);
      const label = sc.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '8px', fontStyle: 'bold', color: '#e8ecf4', stroke: '#05060c', strokeThickness: 3, resolution: 3 }).setOrigin(0.5, 0).setDepth(DEPTH_TEXT - 3).setVisible(false);
      const sf = d.reward?.slot ? groundFrame(SLOT_BASE[d.reward.slot] ?? d.reward.slot, 'ferrox', 1) : null;
      const slot = sf ? sc.add.image(0, 0, CAST, sf).setVisible(false) : null;
      this.doors.push({ d, img, icon, slot, label, was: d.open });
    }
    if (L.container) this.cache = sc.add.image(0, 0, CAST, 'p/cache/closed/0').setScale(1.3).setVisible(false);
    if (L.hall) this.hall = new HallView(sc, L.hall);
    r.onRoomFx = (e) => this.fx(e);
  }

  /** room fx events: true = handled */
  private fx(e: FxEvent): boolean {
    const r = this.r;
    switch (e.type) {
      case 'cover': {
        const c = this.covers.find((o) => o.p.id === e.id);
        if (c) c.hitT = 0.18;
        const n = e.c ? 14 : 4;
        for (let i = 0; i < n; i++) { const a = Math.random() * TAU; r.parts.spawn({ x: e.x, y: e.y, z: 8, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, vz: 80 + Math.random() * 140, life: 0.6, frame: 'fx/shard', color: i % 2 ? P.steel : P.hostileD, add: false, grav: 480, orient: 2, spin: 12 }); }
        if (e.c) { r.ring(e.x, e.y, 0.8, e.k === 'tank' ? P.cyanL : P.molten, 0.3); r.onSfx(e.k === 'tank' ? 'explode' : 'shatter', { pan: r.pan(e.x, e.y) }); if (e.k === 'tank') r.kick(4); }
        else r.onSfx('hitArmor', { pan: r.pan(e.x, e.y), vol: 0.4, pitch: 0.7 });
        return true;
      }
      case 'press':
        if (e.v === 2) { r.kick(3); r.ring(e.x, e.y, 0.9, P.molten, 0.25); r.onSfx('slam', { pan: r.pan(e.x, e.y) }); }
        else r.onSfx('telegraph', { pan: r.pan(e.x, e.y), vol: 0.5 });
        return true;
      case 'pod': r.onSfx('telegraph', { pan: r.pan(e.x, e.y), vol: 0.35, pitch: 0.8 }); return true;
      case 'podLand':
        r.kick(2.5); r.ring(e.x, e.y, 0.9, P.hostile, 0.3); r.addLight(e.x, e.y, 70, P.hostile, 0.3);
        for (let i = 0; i < 10; i++) { const a = Math.random() * TAU; r.parts.spawn({ x: e.x, y: e.y, z: 4, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, vz: 60 + Math.random() * 80, life: 0.5, frame: 'fx/dot', color: i % 2 ? P.hazardD : P.graph3, add: false, grav: 300, drag: 0.4 }); }
        r.onSfx('land', { pan: r.pan(e.x, e.y) });
        return true;
      case 'gate': r.onSfx('spawn', { pan: r.pan(e.x, e.y), vol: 0.5 }); return true;
      case 'door':
        if (e.c) { r.ring(e.x, e.y, 1, P.green, 0.4); r.addLight(e.x, e.y, 90, P.green, 0.6); r.onSfx('confirm', { vol: 0.5 }); }
        return true;
      case 'container':
        r.ring(e.x, e.y, 1.2, P.molten, 0.4); r.addLight(e.x, e.y, 110, P.molten, 0.7); r.kick(2);
        return true;
      case 'roomClear': return false;
      default: return false;
    }
  }

  update(dt: number): void {
    this.t += dt;
    const r = this.r, v = r.view, s = this.s, L = s.layout, w = s.world, p = w.player;
    const hw = r.halfW + 80, hh = r.halfH + 90;
    const px = v.vx(p.x, p.y), py = v.vy(p.x, p.y);
    let hidden = false;
    const bodyTop = py + Math.min(-20, r.playerTop);
    // a tall piece drawn in front of the player (lower on screen) whose own pixels cover his body: see-through.
    // Counted only when at least two of four points on the body (head to hips) lie on opaque pixels of the piece, so
    // standing beside a wall or right in front of the back wall never counts (playtest 21.12.2026, E-077)
    const near = (sx: number, sy: number, img: Phaser.GameObjects.Image): boolean => {
      if (sy <= py + 2) return false;
      const top = sy - img.displayHeight * img.originY, half = img.displayWidth / 2;
      if (px < sx - half || px > sx + half || py < top || bodyTop > sy) return false;
      const m = this.mask(img.frame);
      if (!m) return false;
      const f = img.frame, ox = img.originX * img.width - f.x, oy = img.originY * img.height - f.y;
      let n = 0;
      for (let i = 0; i < 4; i++) {
        const wy = bodyTop + (py - 4 - bodyTop) * (i / 3);
        const lx = Math.floor((px - img.x) / img.scaleX + ox), ly = Math.floor((wy - img.y) / img.scaleY + oy);
        if (lx < 0 || ly < 0 || lx >= m.w || ly >= m.h) continue;
        if (m.a[ly * m.w + lx] > 128 && ++n >= 2) return true;
      }
      return false;
    };
    for (const q of this.walls) {
      const sx = v.vx(q.x, q.y), sy = v.vy(q.x, q.y);
      if (sx < -hw || sx > hw || sy < -hh || sy > hh + 40) { if (q.img.visible) q.img.setVisible(false); continue; }
      q.img.setVisible(true).setPosition(sx, sy).setDepth(sy);
    }
    if (this.hall) { this.hall.update(dt, v); const m = this.s.layout.hall!.mouth; lipSparks(this.r, m.x0, m.x1, m.y1, dt); }
    const g = this.gFloor, gg = this.gGlow;
    g.clear(); gg.clear();
    // conveyors: the belt scrolls, arrow lights run along it
    for (const b of this.belts) {
      const q = b.p, sx = v.vx(q.x, q.y), sy = v.vy(q.x, q.y), w2 = q.tw * TILE;
      const vis = !(sx + w2 / 2 < -hw || sx - w2 / 2 > hw || sy < -hh || sy > hh);
      b.tile.setVisible(vis);
      if (!vis) { for (const a of b.arrows) a.setVisible(false); continue; }
      b.tile.setPosition(sx, sy);
      b.tile.tilePositionX -= BELT_SPEED * q.dir * dt;
      const off = ((this.t * BELT_SPEED) % ARROW_GAP + ARROW_GAP) % ARROW_GAP;
      for (let k = 0; k < b.arrows.length; k++) {
        const d = k * ARROW_GAP + off, x = q.dir > 0 ? sx - w2 / 2 + d : sx + w2 / 2 - d;
        const edge = Math.min(d, w2 - d);
        b.arrows[k].setVisible(edge > 4).setPosition(x, sy).setRotation(q.dir > 0 ? 0 : Math.PI).setAlpha(Math.min(1, edge / 18) * 0.95);
      }
    }
    // cover, pillars, tanks, presses
    for (const c of this.covers) {
      const q = c.p, img = c.img;
      if (!q.alive) { if (img.visible) img.setVisible(false); if (c.zone) c.zone.setVisible(false); continue; }
      const sx = v.vx(q.x, q.y), sy = v.vy(q.x, q.y);
      if (sx < -hw || sx > hw || sy < -hh || sy > hh + 60) { if (img.visible) img.setVisible(false); if (c.zone) c.zone.setVisible(false); continue; }
      c.hitT = Math.max(0, c.hitT - dt);
      const jig = c.hitT > 0 ? Math.sin(this.t * 90) * 1.5 : 0;
      const base = q.kind === 'press' ? sy + q.th * TILE * 0.3 : sy + 4;
      img.setVisible(true).setPosition(sx + jig, base).setDepth(base);
      if (q.kind === 'press') {
        img.setFrame(q.state === 2 ? 'p/press/down/0' : q.state === 1 ? 'p/press/mid/0' : 'p/press/up/0');
        const z = c.zone!, k = (q.tw * TILE) / 26;
        const pulse = q.state === 1 ? 0.55 + 0.45 * Math.abs(Math.sin(this.t * 9)) : q.state === 2 ? 1 : 0.35;
        z.setVisible(true).setPosition(sx, sy).setScale(k).setAlpha(pulse).setTint(q.state ? 0xffffff : 0xb0a090);
        if (q.state === 1) { gg.lineStyle(2, P.red, 0.5 + 0.4 * Math.sin(this.t * 14)).strokeRect(sx - (q.tw * TILE) / 2 - 2, sy - (q.th * TILE) / 2 - 2, q.tw * TILE + 4, q.th * TILE + 4); }
      } else if (q.maxHp > 0) {
        // damaged cover darkens; hit flashes white
        const hp = q.hp / q.maxHp;
        if (c.hitT > 0.1) img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        else { const k = 0.6 + 0.4 * hp; img.setTint(q.kind === 'crate' ? Phaser.Display.Color.GetColor(Math.round(205 * k), Math.round(170 * k), Math.round(135 * k)) : Phaser.Display.Color.GetColor(Math.round(255 * k), Math.round(255 * k), Math.round(255 * k))).setTintMode(Phaser.TintModes.MULTIPLY); }
        if (q.kind === 'tank') gg.fillStyle(P.cyan, 0.12 + 0.05 * Math.sin(this.t * 3 + q.id)).fillCircle(sx, sy, 10);
      }
      const tall = q.kind === 'pillar' || q.kind === 'press' || q.kind === 'tank';
      if (tall && near(sx, base, img)) { img.setAlpha(0.45); hidden = true; } else img.setAlpha(1);
    }
    for (const q of this.walls) if (q.tall && q.img.visible && near(q.img.x, q.img.y, q.img)) { q.img.setAlpha(0.45); hidden = true; } else if (q.img.alpha !== 1) q.img.setAlpha(1);
    r.playerHidden = hidden;
    // doors
    const clear = s.room.phase === 'clear';
    for (const dv of this.doors) {
      const d = dv.d, sx = v.vx(d.x, d.y), sy = v.vy(d.x, d.y) + 6;
      if (sx < -hw || sx > hw || sy < -hh || sy > hh + 80) { dv.img.setVisible(false); dv.icon.setVisible(false); dv.slot?.setVisible(false); dv.label.setVisible(false); continue; }
      const st = d.open ? 'open' : clear ? 'closed' : 'locked';
      dv.img.setVisible(true).setFrame(`p/door/${st}/0`).setPosition(sx, sy).setDepth(sy);
      const ic = castData(`p/door/${st}/0`)?.pt?.icon ?? [0.5, -26.5];
      const iy = sy + ic[1] * DOOR_SCALE, bob = d.open ? Math.sin(this.t * 3) * 1.5 : 0;
      dv.icon.setVisible(true).setPosition(sx + ic[0] * DOOR_SCALE, iy + bob).setDepth(sy + 1).setAlpha(d.open ? 1 : 0.45);
      const rw = d.reward;
      // an item door shows the slot it promises: its ground form beside the icon, the slot name as label
      if (dv.slot) {
        const sh = Math.max(1, dv.slot.height), k = 18 / sh;
        dv.slot.setVisible(true).setScale(k).setPosition(sx + ic[0] * DOOR_SCALE + 15, iy + bob + 2).setDepth(sy + 1).setAlpha(d.open ? 1 : 0.5);
      }
      const label = rw ? (rw.kind === 'items' && rw.slot ? t('slot.' + rw.slot) : t('reward.' + rw.kind)) + (rw.n && rw.n > 1 ? ' x' + rw.n : '') : '';
      if (dv.label.text !== label) dv.label.setText(label);
      dv.label.setVisible(!!label).setPosition(sx, sy + 4).setAlpha(d.open ? 1 : 0.55).setColor(d.open ? '#' + (REWARD_COL[rw?.kind ?? 'items'] ?? 0xe8ecf4).toString(16).padStart(6, '0') : '#9aa2b4');
      if (d.open) {
        // the open frame glows; while the player stands in it, a ring fills
        const k = (this.t * 0.9) % 1;
        gg.lineStyle(1.5, P.green, 0.5 * (1 - k)).strokeEllipse(sx, sy + 8, 34 + k * 16, 12 + k * 6);
        if (d.fill > 0) {
          gg.lineStyle(3, P.cyanL, 0.95).beginPath();
          gg.arc(sx, iy, 13, -Math.PI / 2, -Math.PI / 2 + d.fill * TAU); gg.strokePath();
        }
      }
      if (!dv.was && d.open) dv.icon.setScale(1.6);
      dv.icon.setScale(Math.max(1, dv.icon.scaleX - dt * 2));
      dv.was = d.open;
    }
    // drop pods: landing circle that fills, the pod falls in; gates: arrow lights blink while a unit rolls in
    for (const pod of s.room.pods) {
      if (!pod.alive) continue;
      const k = pod.t0 > 0 ? 1 - Math.max(0, pod.t) / pod.t0 : 1;
      if (pod.gate) {
        const sx = v.vx(pod.x, pod.y), sy = v.vy(pod.x, pod.y), on = Math.floor(this.t * 6) % 2 === 0;
        gg.fillStyle(P.hostile, on ? 0.7 : 0.25).fillTriangle(sx - 6, sy - 6, sx - 6, sy + 6, sx + 4, sy);
        continue;
      }
      const sx = v.vx(pod.x, pod.y), sy = v.vy(pod.x, pod.y), rr = DROP_POD.r;
      g.lineStyle(2, P.hostile, 0.9).strokeEllipse(sx, sy, rr * 2, rr * 1.2);
      g.fillStyle(P.hostile, 0.12 + k * 0.3).fillEllipse(sx, sy, rr * 2 * k, rr * 1.2 * k);
      g.lineStyle(1, P.hostileL, 0.8).lineBetween(sx - rr - 4, sy, sx - rr + 3, sy).lineBetween(sx + rr - 3, sy, sx + rr + 4, sy);
      const hgt = Math.max(0, pod.t) * 260;
      if (hgt < 400) {
        gg.fillStyle(P.hostile, 0.35).fillRect(sx - 3, sy - hgt - 40, 6, 40);
        gg.fillStyle(P.molten, 0.9).fillRect(sx - 5, sy - hgt - 8, 10, 12);
      }
    }
    // cache container
    if (this.cache && L.container) {
      const c = L.container, sx = v.vx(c.x, c.y), sy = v.vy(c.x, c.y) + 6;
      this.cache.setVisible(true).setFrame(c.open ? 'p/cache/open/0' : 'p/cache/closed/0').setPosition(sx, sy).setDepth(sy);
      if (!c.open) { const k = (this.t * 0.8) % 1; gg.lineStyle(2, P.molten, 0.6 * (1 - k)).strokeEllipse(sx, sy, 36 + k * 22, 14 + k * 8); }
    }
  }

  /** alpha of a frame's cut, read once per frame (covering test of tall pieces; null where the source is not readable) */
  private masks = new WeakMap<Phaser.Textures.Frame, { w: number; h: number; a: Uint8Array } | null>();
  private mask(f: Phaser.Textures.Frame): { w: number; h: number; a: Uint8Array } | null {
    let m = this.masks.get(f);
    if (m !== undefined) return m;
    m = null;
    try {
      const w = Math.max(1, f.cutWidth), h = Math.max(1, f.cutHeight);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, w, h, 0, 0, w, h);
        const d = ctx.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h);
        for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
        m = { w, h, a };
      }
    } catch { m = null; }
    this.masks.set(f, m);
    return m;
  }

  destroy(): void {
    this.r.onRoomFx = () => false;
    for (const q of this.walls) q.img.destroy();
    for (const b of this.belts) { b.tile.destroy(); for (const a of b.arrows) a.destroy(); }
    for (const c of this.covers) { c.img.destroy(); c.zone?.destroy(); }
    for (const d of this.doors) { d.img.destroy(); d.icon.destroy(); d.slot?.destroy(); d.label.destroy(); }
    this.cache?.destroy();
    this.hall?.destroy();
    this.gFloor.destroy(); this.gGlow.destroy();
    void this.sc;
  }
}

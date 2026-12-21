/**
 * The tear-off on screen (A§4, A§6, lead decisions D1b and D2, E-047). Consumes fx 'tearoff' (a = flight direction of
 * the part, chosen by the core so it lands where the view shows it, v = TEAR_GLOW, k = base, c = 1 full moment,
 * z = height, x2 = part bit, y2 = flight distance, id = enemy index):
 * 1. hold: while the core freezes the world, the enemy is drawn normally and only the part that comes off is lit
 *    (its own cast image with a white rim and a light in the rarity colour);
 * 2. flight: the part itself (its cast image, twice its size for the full moment) flies on a short arc with sparks and
 *    a trail in the rarity colour, spinning, and lands where the core put the pickup (the pillar of LootView);
 * 3. land: a ring and a clink on the floor, the part fades into the pickup.
 * "ABGERISSEN" stands on a free spot next to the flight (never across the plate, a figure or the part). Short (normal
 * enemy): a snap, no flash, a small kick; on a phone the part is drawn bigger with a brighter rim. Full (elite, boss):
 * one flash (the renderer caps flashes at 3 per second), shake, aberration, and the close-up (CloseUp) that frames
 * the player, the whole torn enemy and the flight until the part has landed. Reduce motion: no flash, no shake, no
 * sparks, no zoom; the part still flies (it is the information), the text stays.
 */
import Phaser from 'phaser';
import type { FxEvent } from '../core/fx';
import type { World } from '../core/world';
import type { Enemy } from '../core/entities';
import type { Renderer } from './renderer';
import { CAST, castMeta, castPart, castInv, dirOf } from './cast';
import { FoeView } from './foeview';
import { BossView, bossTornFrame } from './bossview';
import { RARITY, P } from '../art/palette';
import { TEAR_GLOW } from '../core/types';
import { SHAKE, CAMERA } from './feel';
import { FINISHER_FX } from '../data/balance';
import { t } from '../i18n';

/** timing and size of the two tear sizes (s, px, scale) */
export const TEAR_FX = {
  short: { hold: 0.07, fly: 0.36, arc: 30, scale: 1.6, sparks: 10, trail: 1, text: 1.1, hang: 0 },
  full: { hold: 0.16, fly: 0.75, arc: 50, scale: 2, sparks: 26, trail: 2, text: 1.5, hang: 0.6 },
  /** short snap on a phone-sized view (half height under `smallH` world px): bigger part, brighter rim, a light */
  phone: { smallH: 150, scale: 2.5, rim: 1.4, light: 70 },
  /** longest side of the flying part at its biggest (world px): a long part (a whole arm) grows less, so it never
   *  covers the stage; it never shrinks below its own size */
  maxSize: 44,
  /** landing distance when the core sent none (no worn item on that part) */
  land: 18,
  /** height on the body where the part sits (px over the floor); the boss part sits higher */
  bodyZ: 15,
  bossZ: 34,
} as const;
/**
 * Close-up box (E-047, world px): figure heights, room for the elite plate over the head, half size of the flying part
 * (full moment, scale 2) and the margin kept around the box inside the safe area
 */
export const CLOSE_UP = { heroH: 40, heroW: 11, plate: 26, part: 22, margin: 10, side: 8, beat: 0.2 } as const;
const N = 6;

interface Flight {
  img: Phaser.GameObjects.Image; rim: Phaser.GameObjects.Image;
  live: boolean; full: boolean; t: number; id: number; z0: number; scale: number; rimK: number;
  /** world px per image px of the part's frame (castInv) */
  inv: number;
  /** half width and height of the part's opaque content (px at scale 1) */
  cw: number; ch: number;
  x0: number; y0: number; x1: number; y1: number; col: number; spin: number; trailT: number;
}
/** one frame of the test record: screen box of the part and the checks of the stage rules (canvas px) */
export interface TearFrame { t: number; k: number; part: number[]; safe: number[]; behind: number; over: number; plateOver: number; pad: number; full: boolean; cu: boolean; n: number }

const hex = (c: number): string => '#' + c.toString(16).padStart(6, '0');
/**
 * Colour of the tear flash by TEAR_GLOW (Teil 3.1b): a unit in chrome lifted to near white (reads on the dark
 * floor), an elite's part in the elite colour (the warm orange of its plate and its door, no longer the old «rare»
 * blue), the signature in its gold
 */
export const tearColor = (glow: number): number =>
  glow === TEAR_GLOW.signature ? RARITY.signature.color : glow === TEAR_GLOW.elite ? P.hostileL : 0xe8eef4;
type Box = { x0: number; y0: number; x1: number; y1: number };
const area = (a: Box, b: Box): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/**
 * The close-up of the full moment (E-047): frames a box, not a midpoint: the player, the whole torn enemy (feet to
 * head plus the room of its plate) and the flight path the core announced at the finisher start (start, arc top,
 * landing). The box goes into the middle of the safe area between Renderer.hudTop and hudBottom, the zoom is the
 * smaller of CAMERA.finisherZoom and the zoom at which the box plus a margin fits (never below base zoom); no room
 * clamp while it runs. It lasts FINISHER_FX.closeUp s (the i-frames of the full moment end with it) and at least
 * until the part has landed plus a beat. Reduce motion: no zoom, the camera only pans so the box is in the safe area.
 */
export class CloseUp {
  on = false; t = 0; id = -1;
  ex = 0; ey = 0; fa = 0; fd = 0;
  /** spawn ref of the torn enemy (a pool slot reused by a new spawn must not pull the box away), its figure and part size at the start */
  private ref = -1; private top = 0; private half = 14; private elite = false; private big = false; private ph: number = CLOSE_UP.part; private tp: number[] | null = null;
  /** real s since the part landed (-1 not yet) */
  landed = -1;
  /** camera target: world x, y and zoom factor over base zoom */
  readonly f = { x: 0, y: 0, k: 1 };
  /** world box of the last frame (screen y: world y minus height) */
  readonly box: Box = { x0: 0, y0: 0, x1: 0, y1: 0 };
  constructor(private r: Renderer, private w: World) {}
  /** half diagonal of the content of the part this enemy loses next (or just lost), at full flight scale (world px) */
  partHalf(en: Enemy | undefined): number {
    const r = this.r;
    let h: number = CLOSE_UP.part;
    if (!en) return h;
    const km = FoeView.has(en) ? castMeta()?.enemies[en.def.id] : undefined;
    for (const i of [en.tears, en.tears - 1, en.lastTorn, this.w.player.pickPart]) {
      const name = km && i >= 0 ? castPart(en.def.id, en.variant, i, dirOf(en.face + r.rot, km.dirs)) : null;
      const c = name ? worldContent(r, name) : null;
      if (c) h = Math.max(h, Math.hypot(c[2] - c[0], c[3] - c[1]) / 2 * partScale(c, TEAR_FX.full.scale) + 3);
    }
    return h;
  }
  start(x: number, y: number, id: number, fa: number, fd: number): void {
    this.on = true; this.t = 0; this.id = id; this.ex = x; this.ey = y; this.fa = fa; this.fd = fd; this.landed = -1;
    const en = this.w.enemies[id], fig = this.r.foeFigure(id);
    this.ref = en ? en.ref : -1; this.elite = !!en && en.elite; this.big = !!en && !!en.bossRt;
    this.half = fig ? fig.half : 14; this.top = fig ? fig.top - y : -40;
    this.ph = this.partHalf(en);
    this.tp = this.r.touchPad();
  }
  /** per frame (real time); false once over */
  update(dt: number, flying: boolean, hasLanded: boolean): boolean {
    if (!this.on) return false;
    this.t += dt;
    if (hasLanded && this.landed < 0) this.landed = 0; else if (this.landed >= 0) this.landed += dt;
    const settled = !flying && (this.landed < 0 ? this.t > FINISHER_FX.closeUp + 0.5 : this.landed >= CLOSE_UP.beat);
    if (this.t >= FINISHER_FX.closeUp && settled) this.on = false;
    return this.on;
  }
  /** the box (world, screen y up) and the camera target that puts it into the middle of the safe area */
  frame(): { x: number; y: number; k: number } {
    const r = this.r, p = this.w.player, b = this.box, C = CLOSE_UP, F = TEAR_FX.full;
    const e0 = this.w.enemies[this.id], en = e0 && e0.alive && e0.ref === this.ref ? e0 : undefined;
    const ex = en ? en.x : this.ex, ey = en ? en.y : this.ey;
    const fig = en ? r.foeFigure(this.id) : null;
    // player
    b.x0 = p.x - C.heroW; b.x1 = p.x + C.heroW; b.y0 = p.y - p.z - C.heroH; b.y1 = p.y + 6;
    // the torn enemy, feet to head, and its plate above the head
    const half = fig ? fig.half : this.half, top = fig ? fig.top : ey + this.top;
    add(b, ex - half, top - (this.elite ? C.plate : 6), ex + half, ey + 6);
    // the flight: start on the body, arc top, landing point (with the part's size and the landing ring)
    const big = this.big, z0 = big ? TEAR_FX.bossZ : TEAR_FX.bodyZ, d = this.fd > 0 ? this.fd : TEAR_FX.land;
    const lx = ex + Math.cos(this.fa) * d, ly = ey + Math.sin(this.fa) * d;
    const ph = this.ph;
    const mx = (ex + lx) / 2, my = (ey + ly) / 2, arcTop = z0 / 2 + 2 + F.arc;
    add(b, ex - ph, ey - z0 - ph, ex + ph, ey - z0 + ph);
    add(b, mx - ph, my - arcTop - ph, mx + ph, my - arcTop + ph);
    add(b, lx - ph, ly - 4 - ph, lx + ph, Math.max(ly + 12, ly - 4 + ph));
    const m = C.margin, bw = b.x1 - b.x0 + 2 * m, bh = b.y1 - b.y0 + 2 * m;
    const sw = 2 * r.halfW - 2 * C.side, sh = 2 * r.halfH - r.hudTop - r.hudBottom;
    const max = r.settings.calm ? 1 : CAMERA.finisherZoom;
    const k = Math.max(1, Math.min(max, sw / bw, sh / bh));
    // safe area centre on screen (base-zoom px from the screen centre, down positive) -> world at zoom k
    const off = (r.hudTop - r.hudBottom) / 2;
    this.f.x = (b.x0 + b.x1) / 2; this.f.y = (b.y0 + b.y1) / 2 - off / k; this.f.k = k;
    // phone: the touch pad covers the bottom right; slide the box left of it as far as the screen allows
    const tp = this.tp;
    if (tp && b.y1 + m > this.f.y + (tp[1] - r.screenH / 2) / (r.baseZoom * k)) {
      const zw = r.baseZoom * k, lefty = tp[0] < r.screenW / 2;
      const padEdge = this.f.x + ((lefty ? tp[2] : tp[0]) - r.screenW / 2) / zw, edge = this.f.x + (lefty ? 1 : -1) * (r.halfW - C.side) / k;
      if (!lefty) this.f.x += Math.max(0, Math.min(b.x1 + m - padEdge, b.x0 - m - edge));
      else this.f.x -= Math.max(0, Math.min(padEdge - (b.x0 - m), edge - (b.x1 + m)));
    }
    return this.f;
  }
}
/** biggest scale of a flying part: the wanted scale, less for a long part (TEAR_FX.maxSize), never under 1 */
/** content box of a cast frame in world px (cast units are baked at res 2, castInv) */
function worldContent(r: { frameContent(name: string): number[] | null }, name: string): number[] | null {
  const c = r.frameContent(name), k = castInv(name);
  return c && k !== 1 ? [c[0] * k, c[1] * k, c[2] * k, c[3] * k] : c;
}
const partScale = (c: number[], want: number): number => Math.max(1, Math.min(want, TEAR_FX.maxSize / Math.max(1, c[2] - c[0], c[3] - c[1])));
function add(b: Box, x0: number, y0: number, x1: number, y1: number): void {
  b.x0 = Math.min(b.x0, x0); b.y0 = Math.min(b.y0, y0); b.x1 = Math.max(b.x1, x1); b.y1 = Math.max(b.y1, y1);
}

export class TearFx {
  /** the touch pad in game px at the last tear (read once per tear, not per frame) */
  private tp: number[] | null = null;
  private fl: Flight[] = [];
  /** flights started (tests) */
  started = 0;
  /** the close-up of the full moment */
  readonly cu: CloseUp;
  /** labels and numbers on the pair stay off until this real time (render clock), inside this world box */
  quietT = -1;
  readonly quiet: Box = { x0: 0, y0: 0, x1: 0, y1: 0 };
  /** test record of the last flights; only filled while recOn is set (browser tests), the game never pays for it */
  readonly rec: TearFrame[] = [];
  recOn = false;
  /** flight frames of this frame that wait for their record (taken at the end of the frame, see recordFrame) */
  private recQ: [Flight, number, number, number][] = [];
  /** the "ABGERISSEN" label of the last tear (to tell it from other labels) */
  private label: { tx: Phaser.GameObjects.Text } | null = null;
  private landedNow = false;

  constructor(sc: Phaser.Scene, private r: Renderer, private w: World) {
    this.cu = new CloseUp(r, w);
    for (let i = 0; i < N; i++) {
      const rim = sc.add.image(0, 0, CAST, 'm/normal').setVisible(false).setTintMode(Phaser.TintModes.FILL).setBlendMode(Phaser.BlendModes.ADD);
      const img = sc.add.image(0, 0, CAST, 'm/normal').setVisible(false);
      this.fl.push({ img, rim, live: false, full: false, t: 0, id: -1, z0: 0, scale: 1, rimK: 1, inv: 1, cw: 8, ch: 8, x0: 0, y0: 0, x1: 0, y1: 0, col: 0xffffff, spin: 0, trailT: 0 });
    }
  }

  /** this enemy just lost a part (close-up, or its part still held or flying): no white hit flash over the joint */
  tornNow(i: number): boolean {
    if (this.cu.on && this.cu.id === i) return true;
    for (const f of this.fl) if (f.live && f.id === i && f.t < this.dur(f)) return true;
    return false;
  }
  /** a full flight is still in the air (the close-up holds) */
  flying(): boolean { for (const f of this.fl) if (f.live && f.full && f.t < this.dur(f)) return true; return false; }
  private dur(f: Flight): number { const S = f.full ? TEAR_FX.full : TEAR_FX.short; return S.hold + S.fly; }
  /** may a label or number start at this world point now? (rule 2: nothing new on the pair during hold and flight) */
  quietAt(x: number, y: number): boolean {
    const q = this.quiet;
    return this.r.time < this.quietT && x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1;
  }

  /** fx 'tearoff'; false when the enemy has no cast part image (the caller falls back to the old debris) */
  start(e: FxEvent): boolean {
    const r = this.r, calm = r.settings.calm;
    const en = this.w.enemies[e.id];
    const boss = !!en && BossView.has(en) && e.x2 > 0;
    const full = e.c === 1 || boss;
    const km = en && FoeView.has(en) ? castMeta()?.enemies[en.def.id] : undefined;
    const name = boss ? bossTornFrame(e.x2 | 0, 0) : km && en ? castPart(en.def.id, en.variant, en.lastTorn >= 0 ? en.lastTorn : Math.max(0, en.tears - 1), dirOf(en.face + r.rot, km.dirs)) : null;
    const col = tearColor(e.v | 0), S = full ? TEAR_FX.full : TEAR_FX.short;
    const phone = !full && r.halfH < TEAR_FX.phone.smallH;
    const land = e.y2 > 0 ? e.y2 : TEAR_FX.land;
    const z0 = boss ? TEAR_FX.bossZ : TEAR_FX.bodyZ;
    const x1 = e.x + Math.cos(e.a) * land, y1 = e.y + Math.sin(e.a) * land;
    // the plate of a torn elite stays off while its part flies (it would cross the arc; the part icons show dark after)
    if (en && en.elite) r.fv.plateOff = e.id;
    // nothing new floats onto the pair while the part is held and flies (the word below is the message)
    const fig = r.foeFigure(e.id), half = fig ? fig.half : 14, top = fig ? fig.top : e.y - 40;
    const p = this.w.player, q = this.quiet;
    q.x0 = Math.min(e.x - half, x1, p.x) - 24; q.x1 = Math.max(e.x + half, x1, p.x) + 24;
    q.y0 = Math.min(top + (e.z || 0), y1, p.y) - 40; q.y1 = Math.max(e.y, y1, p.y) + 24;
    this.quietT = r.time + S.hold + S.fly + 0.1;
    r.hushTexts(q.x0, q.y0, q.x1, q.y1);
    // half size of the flying part at its biggest (rotating: the half diagonal of its content), for the label's spot
    const cb = name ? worldContent(r, name) : null, sMax = cb ? partScale(cb, phone ? TEAR_FX.phone.scale : S.scale) : S.scale;
    const ps = cb ? Math.hypot(cb[2] - cb[0], cb[3] - cb[1]) / 2 * sMax + 3 : 18;
    this.placeLabel(e, col, S.text, full, x1, y1, z0, half, top, en ? en.elite : false, ps, S.hold + S.fly);
    r.addLight(e.x, e.y, full ? 130 : phone ? TEAR_FX.phone.light : 80, col, full ? 0.6 : phone ? 0.45 : 0.3);
    r.onSfx(full ? 'tear' : 'tearSnap', { pan: r.pan(e.x, e.y) });
    r.onRumble(full ? 1 : 0.5, full ? 260 : 90);
    if (!calm) {
      if (full) { r.flash(0xffffff, 0.22); r.kick(SHAKE.tear); r.aberrate(0.7); } else r.kick(SHAKE.light);
      // sparks at the joint, mostly in the rarity colour, along the flight (never white across the part)
      for (let i = 0; i < S.sparks; i++) {
        const a = e.a + (Math.random() - 0.5) * 2.2, sp = 70 + Math.random() * (full ? 240 : 150);
        r.parts.spawn({ x: e.x, y: e.y, z: z0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 40 + Math.random() * 160, life: 0.3 + Math.random() * 0.4, frame: 'fx/spark', color: i % 2 === 0 ? col : P.molten, orient: 1, stretch: 1.5, grav: 360, drag: 0.2 });
      }
    }
    if (!name) return false;
    const f = this.fl.find((o) => !o.live) ?? this.fl[0];
    f.live = true; f.full = full; f.t = 0; f.col = col; f.trailT = 0; f.id = e.id; f.z0 = z0;
    f.scale = sMax; f.rimK = phone ? TEAR_FX.phone.rim : 1;
    f.x0 = e.x; f.y0 = e.y; f.x1 = x1; f.y1 = y1;
    f.spin = (Math.cos(e.a) >= 0 ? 1 : -1) * (full ? 7 : 11);
    // the part turns about the centre of its content (the cast frame is padded)
    f.inv = castInv(name);
    const fs = r.frameSize(name) ?? [16, 16], c = (name ? r.frameContent(name) : null) ?? [-8, -8, 8, 8];
    const ox = 0.5 + (c[0] + c[2]) / 2 / fs[0], oy = 0.5 + (c[1] + c[3]) / 2 / fs[1];
    f.cw = (c[2] - c[0]) / 2; f.ch = (c[3] - c[1]) / 2;
    f.img.setTexture(CAST, name).setOrigin(ox, oy).setVisible(false).setRotation(0).setAlpha(1);
    f.rim.setTexture(CAST, name).setOrigin(ox, oy).setVisible(false).setTint(0xffffff).setRotation(0);
    this.started++;
    return true;
  }

  /**
   * "ABGERISSEN" on a free spot (rules 2 and 3): above the landing point over the arc, below the landing point, beside
   * the landing point away from the enemy, above the plate; the first spot that crosses neither figure, the plate nor
   * the flight wins (else the one with the least overlap).
   */
  private placeLabel(e: FxEvent, col: number, scale: number, full: boolean, x1: number, y1: number, z0: number, half: number, top: number, elite: boolean, ps: number, life: number): void {
    const r = this.r, p = this.w.player, S = full ? TEAR_FX.full : TEAR_FX.short;
    const str = t('fx.tear'), lw = str.length * 5.4 * Math.min(1, scale) / 0.9 + 6, lh = 11;
    const blocks: Box[] = [
      // the torn body with a little room (its drawn frame changes while it staggers)
      { x0: e.x - half - 5, y0: top - 5, x1: e.x + half + 5, y1: e.y + 6 },
      { x0: p.x - CLOSE_UP.heroW, y0: p.y - p.z - CLOSE_UP.heroH, x1: p.x + CLOSE_UP.heroW, y1: p.y + 4 },
    ];
    if (elite) blocks.push({ x0: e.x - 66, y0: top - 10 - 12, x1: e.x + 66, y1: top - 10 + 9 });
    // the flight, sampled
    let arcY = Infinity;
    for (let i = 0; i <= 8; i++) {
      const u = i / 8, x = e.x + (x1 - e.x) * u, y = e.y + (y1 - e.y) * u, z = z0 * (1 - u) + 4 * u + S.arc * 4 * u * (1 - u);
      blocks.push({ x0: x - ps, y0: y - z - ps, x1: x + ps, y1: y - z + ps });
      arcY = Math.min(arcY, y - z - ps);
    }
    const s = Math.cos(e.a) >= 0 ? 1 : -1;
    const cands = [
      [x1, Math.min(arcY, y1 - 30) - lh / 2 - 3],
      [x1 + s * (ps + lw / 2 + 4), y1 - 6],
      [x1 + s * (ps + lw / 2 + 4), y1 - ps - 6],
      [x1, y1 + ps + lh / 2 + 2],
      [(e.x + x1) / 2, Math.min(arcY, top) - lh / 2 - 3],
      [e.x, (elite ? top - 22 : top) - lh / 2 - 4],
      [e.x - s * (half + lw / 2 + 6), e.y - 20],
      // away from the landing side (phone: the landing side may be under the touch pad)
      [e.x - s * (half + lw / 2 + 6), top + lh],
      [e.x - s * (half + lw / 2 + 6), e.y + lh],
      [e.x - s * lw / 2, Math.min(arcY, top) - lh / 2 - 3],
      [e.x, e.y + 14 + lh / 2],
    ];
    // inside the view (current camera, or the close-up's target)
    const cu = this.cu, k = cu.on ? cu.f.k : this.r.zoom / this.r.baseZoom;
    const cx = cu.on ? cu.f.x : r.camX, cy = cu.on ? cu.f.y : r.camY;
    const vw = r.halfW / k, vh = r.halfH / k, vTop = cy - vh + r.hudTop / k, vBot = cy + vh - r.hudBottom / k;
    // the touch pad covers the bottom right of a phone: the word never goes under it
    const tp = this.tp = r.touchPad(), zw = r.baseZoom * k;
    if (tp) blocks.push({ x0: cx + (tp[0] - r.screenW / 2) / zw, y0: cy + (tp[1] - r.screenH / 2) / zw, x1: cx + (tp[2] - r.screenW / 2) / zw, y1: cy + (tp[3] - r.screenH / 2) / zw });
    let best = cands[0], bestA = Infinity;
    for (const c of cands) {
      const b = { x0: c[0] - lw / 2, y0: c[1] - lh / 2, x1: c[0] + lw / 2, y1: c[1] + lh / 2 };
      let a = 0;
      for (const o of blocks) a += area(b, o) * (tp && o === blocks[blocks.length - 1] ? 50 : 1);
      if (b.x0 < cx - vw || b.x1 > cx + vw || b.y0 < vTop || b.y1 > vBot) a += 1e4;
      if (a < bestA) { bestA = a; best = c; }
      if (a === 0) break;
    }
    // the label is drawn at its world point minus a height: put it on the floor point below the chosen screen spot
    const d = r.dmgText(best[0], best[1] + 20, 20, 0, hex(col), true, str, '#05060c', scale, true);
    // it stays put (no float) and fades out as the part lands
    if (d) { d.still = true; d.z = 20; d.life = life + 0.1; }
    this.label = d ? { tx: d.tx } : null;
  }

  /** per frame (real time) */
  update(dt: number): void {
    const r = this.r, v = r.view, calm = r.settings.calm;
    this.landedNow = false;
    for (const f of this.fl) {
      if (!f.live) continue;
      f.t += dt;
      const S = f.full ? TEAR_FX.full : TEAR_FX.short;
      const k = Math.max(0, f.t - S.hold) / S.fly;
      if (k >= 1.25) { f.live = false; f.img.setVisible(false); f.rim.setVisible(false); if (r.fv.plateOff === f.id) r.fv.plateOff = -1; continue; }
      if (k >= 1 && r.fv.plateOff === f.id) r.fv.plateOff = -1;
      // the full moment hangs at the top of the arc (the speed there drops to 1 - hang), so the part registers in the air
      const u = Math.min(1, k + (S.hang / (2 * Math.PI)) * Math.sin(2 * Math.PI * Math.min(1, k)));
      const x = f.x0 + (f.x1 - f.x0) * u, y = f.y0 + (f.y1 - f.y0) * u;
      const z = f.z0 * (1 - u) + 4 * u + S.arc * 4 * u * (1 - u);
      const sx = v.vx(x, y), sy = v.vy(x, y);
      const rot = f.t > S.hold ? f.spin * Math.min(f.t - S.hold, S.fly) : 0;
      // scale grows into the flight (the full moment reaches twice the size at the top of the arc)
      const sc = 1 + (f.scale - 1) * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5) * (k < 1 ? 1 : 1 - (k - 1) * 4);
      const a = k < 1 ? 1 : Math.max(0, 1 - (k - 1) * 4);
      // the part is drawn over the figures (it never hides behind the body it came from)
      const dep = Math.max(sy, v.vy(f.x0, f.y0), v.vy(this.w.player.x, this.w.player.y)) + 3;
      f.img.setVisible(true).setPosition(sx, sy - z).setDepth(dep).setScale(sc * f.inv).setRotation(rot).setAlpha(a);
      // the rim: white on the hold, rarity colour in flight
      const hold = f.t < S.hold;
      f.rim.setVisible(true).setPosition(sx, sy - z).setDepth(dep - 0.1).setScale(sc * (hold ? 1.1 : 1.25) * f.rimK * f.inv).setRotation(rot)
        .setTint(hold ? 0xffffff : f.col).setAlpha(Math.min(1, a * (hold ? 0.55 : 0.85) * (f.rimK > 1 ? 1.2 : 1)));
      if (k > 0 && k < 1) {
        // trail in the rarity colour
        f.trailT -= dt;
        if (f.trailT <= 0) {
          f.trailT = 0.016;
          for (let i = 0; i < S.trail; i++) r.parts.spawn({ x, y, z, life: 0.28, frame: 'fx/glowS', color: f.col, s0: (f.full ? 1.1 : 0.7 * f.rimK), s1: 0.1, a0: 0.9 });
          if (!calm && Math.random() < 0.5) r.parts.spawn({ x, y, z, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, vz: 30, life: 0.25, frame: 'fx/spark', color: i2(f.col), orient: 1, stretch: 1.2, grav: 300 });
        }
      }
      if (k >= 1 && k - dt / S.fly < 1) {
        r.ring(f.x1, f.y1, f.full ? 1.4 : 0.9, f.col, 0.35);
        r.addLight(f.x1, f.y1, 60, f.col, 0.35);
        r.onSfx('tearLand', { pan: r.pan(f.x1, f.y1) });
        if (f.full) this.landedNow = true;
      }
      if (k < 1 && this.recOn) this.recQ.push([f, k, sx, sy - z]);
    }
  }
  /**
   * Test record of this frame's flights. The renderer calls it at the end of the frame, after the texts were laid out:
   * a label born in this frame (ABGERISSEN) gets its string and its place only there, before that its pooled text
   * object still sits where it was used last.
   */
  recordFrame(): void {
    for (const q of this.recQ) this.record(q[0], q[1], q[2], q[3]);
    this.recQ.length = 0;
  }
  /** the part landed this frame (full moment) */
  get landed(): boolean { return this.landedNow; }

  /** test record: screen box of the part (canvas px), the safe area, and the rule checks of this frame */
  private record(f: Flight, k: number, sx: number, sy: number): void {
    const r = this.r, im = f.img, z = r.zoom, W = r.screenW, H = r.screenH, ox = r.shakeX, oy = r.shakeY;
    // the part's visible content (rotated), not the padded frame
    const c = Math.abs(Math.cos(im.rotation)), s = Math.abs(Math.sin(im.rotation)), ks = Math.abs(im.scaleX);
    const hw = (f.cw * c + f.ch * s) * ks, hh = (f.cw * s + f.ch * c) * ks;
    const toX = (x: number): number => (x - ox) * z + W / 2, toY = (y: number): number => (y - oy) * z + H / 2;
    const part = [toX(sx - hw), toY(sy - hh), toX(sx + hw), toY(sy + hh)];
    const pb: Box = { x0: sx - hw, y0: sy - hh, x1: sx + hw, y1: sy + hh }, pa = (pb.x1 - pb.x0) * (pb.y1 - pb.y0);
    // behind a figure: a figure drawn later (higher depth) covers more than a fifth of the part
    let behind = 0;
    for (const o of r.figures()) if (o.depth > im.depth && area(o, pb) > pa * 0.2) behind++;
    // texts across the part or the torn enemy's body; the plate across the label
    let over = 0, plateOver = 0;
    const fig = r.foeFigure(f.id), body: Box | null = fig ? r.foeScreenBox(f.id) : null;
    const lab = this.label && this.label.tx.visible ? boxOf(this.label.tx) : null;
    // over (bits): 1 the tear label across the part, 2 across the torn body, 4 another text across the part,
    // 8 across the body, 16 a plate across the part, 32 across the body
    for (const tx of r.textObjects()) {
      if (!tx.visible || tx.alpha < 0.05) continue;
      const b = boxOf(tx), me = this.label && this.label.tx === tx;
      if (area(b, pb) > 0) over |= me ? 1 : 4;
      if (body && area(b, body) > 0) over |= me ? 2 : 8;
    }
    for (const pl of r.fv.plate) {
      if (!pl.visible) continue;
      const b = boxOf(pl);
      if (area(b, pb) > 0) over |= 16;
      if (body && area(b, body) > 0) over |= 32;
      if (lab && area(b, lab) > 0) plateOver++;
    }
    const safe = [0, r.hudTop * r.baseZoom, W, H - r.hudBottom * r.baseZoom];
    // share of the part under the touch pad (phone)
    const tp = this.tp, pc = { x0: part[0], y0: part[1], x1: part[2], y1: part[3] };
    const pad = tp ? +(area(pc, { x0: tp[0], y0: tp[1], x1: tp[2], y1: tp[3] }) / Math.max(1, (pc.x1 - pc.x0) * (pc.y1 - pc.y0))).toFixed(2) : 0;
    this.rec.push({ t: +f.t.toFixed(3), k: +k.toFixed(3), part, safe, behind, over, plateOver, pad, full: f.full, cu: this.cu.on, n: this.started });
    if (this.rec.length > 400) this.rec.splice(0, this.rec.length - 400);
  }

  destroy(): void { for (const f of this.fl) { f.img.destroy(); f.rim.destroy(); } }
}
const boxOf = (o: { x: number; y: number; displayWidth: number; displayHeight: number; originX: number; originY: number }): Box => {
  const w = o.displayWidth, h = o.displayHeight;
  return { x0: o.x - w * o.originX, y0: o.y - h * o.originY, x1: o.x + w * (1 - o.originX), y1: o.y + h * (1 - o.originY) };
};
const i2 = (c: number): number => (Math.random() < 0.5 ? c : 0xffffff);

/**
 * KILN units from the cast atlas (design 3.6, ART_SPEC "Besetzung"): body frame by AI state, the worn weapon as its
 * own image at the exported grip, tear states as prebaked masks, elites at their scale with ring and glow, a name
 * plate with part icons and the icon of the Elite-Eigenschaft, the kamikaze lamp, the repair beam, wrecks that stay.
 */
import { PARTS } from '../data/enemies';
import { poolLayer, layerImage } from './layers';
import Phaser from 'phaser';
import type { World } from '../core/world';
import type { Enemy } from '../core/entities';
import type { View } from './view';
import { P } from '../art/palette';
import { USE } from '../art/anims';
import { TAU } from '../core/math';
import { t } from '../i18n';
import { eliteNameKeys, AFFIX_COLOR } from '../data/elites';
import { CAST, castMeta, castData, castFrame, castWeapon, castAnimLen, castInv, dirOf, hasCastKind } from './cast';
import { FOE } from './feel';
import { foeAtlas, PRI } from './foeatlas';
import { fullBits, type FoeReq } from '../art/foebake';
import { textureKey } from '../art/atlas';
import type { SetMeta } from '../art/bake';
import { bodyName } from './body';

/** wrecks kept on the floor (oldest is reused) */
const WRECKS = 28;
/** look of a wreck: dark scorched tint, embers and smoke for a few seconds */
const WRECK = { tint: 0x4a4440, ember: 0xff7a2a, smoke: 6 };
/** px (at base zoom) under the top edge kept free for the HUD (elite plates are clamped below; scaled with the zoom) */
const PLATE_TOP = 56;
/** margin of a plate to the left and right screen edges (internal px) */
const PLATE_EDGE = 8;
/** seconds the death animation plays before the wreck frame */
const DEATH_T = 0.42;
/** the kamikaze lamp stays lit this long after a beep (s) */
const BLINK_T = 0.09;

/** parts torn off (normal enemies die with their first part torn: tears stays 0, the part bit is set) */
const torn = (e: Enemy): number => Math.max(e.tears, e.partMask ? 1 : 0);
/** E-083: exactly the torn parts (bit 1 << k = part k of the tear order), for the sets baked at runtime */
const bitsOf = (e: Enemy): number => e.partMask & fullBits(e.def.id);

/** texture keys of a runtime set's pages (built once per set, kept on the set) */
function texOf(m: SetMeta & { tk?: string[] }, p: number): string {
  return (m.tk ??= m.pages.map((_x, i) => textureKey(m.key, i)))[p];
}
/** show a frame: the cheap setFrame while the page stays the same */
function setImg(im: Phaser.GameObjects.Image, key: string, name: string): void {
  if (im.texture.key !== key) im.setTexture(key, name);
  else if (im.frame.name !== name) im.setFrame(name);
}
/** weapon frame names of the runtime sets `w/<yaw>/<pitch>` */
const WN: string[][] = [];
const wName = (y: number, p: number): string => ((WN[y] ??= [])[p] ??= `w/${y}/${p}`);

interface Wreck { on: boolean; kind: string; variant: number; mask: number; bits: number; ang: number; dir: number; x: number; y: number; t: number; scale: number; img: Phaser.GameObjects.Image }

export class FoeView {
  private wpn: Phaser.GameObjects.Image[] = [];
  private glow: Phaser.GameObjects.Image[] = [];
  private ring: Phaser.GameObjects.Image[] = [];
  private lamp: Phaser.GameObjects.Image[] = [];
  private ringL: Phaser.GameObjects.Layer;
  /** elite name plates (view coordinates, origin bottom centre) and the enemy index each one shows (-1 none) */
  readonly plate: Phaser.GameObjects.Text[] = [];
  readonly plateOf: number[] = [-1, -1, -1, -1];
  /** enemy index whose plate stays hidden (the torn elite while its part flies, E-047), -1 none */
  plateOff = -1;
  /** base zoom / current zoom: the HUD clamp is in base-zoom px (set by the renderer) */
  zk = 1;
  /** size of the combo box at the top right of the screen (world px at the current zoom; set by the renderer) */
  readonly combo = { w: 0, h: 0 };
  private beepAt: Float32Array;
  private phase: Float32Array;
  /** enemy ref whose sets were prefetched: on spawn (death) and on stagger (the torn looks), once each */
  private prefRef: Int32Array;
  private prefStag: Int32Array;
  private prefBits: Int8Array;
  private req: FoeReq = { kind: '', variant: 0, bits: 0, part: 'live' };
  private wrecks: Wreck[] = [];
  private nextWreck = 0;
  t = 0;

  constructor(private sc: Phaser.Scene, private w: World, private depthDecal: number) {
    const n = w.enemies.length;
    this.beepAt = new Float32Array(n).fill(-9);
    this.phase = new Float32Array(n);
    this.prefRef = new Int32Array(n).fill(-1);
    this.prefStag = new Int32Array(n).fill(-1);
    this.prefBits = new Int8Array(n);
    this.ringL = poolLayer(sc, depthDecal + 3);
    for (let i = 0; i < 4; i++) this.plate.push(sc.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '8px', fontStyle: 'bold', color: '#ffb36b', stroke: '#05060c', strokeThickness: 3, resolution: 3 }).setOrigin(0.5, 1).setDepth(5e6 - 2).setVisible(false));
    for (let i = 0; i < WRECKS; i++) this.wrecks.push({ on: false, kind: '', variant: 0, mask: 0, bits: 0, ang: 0, dir: 0, x: 0, y: 0, t: 0, scale: 1, img: sc.add.image(0, 0, CAST, 'fx/elite_ring').setVisible(false) });
  }

  /**
   * The extra images of slot i, created the first time the slot is drawn (Paket 0, perf: the pool has 320 slots, a
   * room uses far fewer; images that never exist are never sorted or skipped in the render loop)
   */
  ensure(i: number): void {
    if (this.wpn[i]) return;
    const sc = this.sc;
    this.wpn[i] = sc.add.image(0, 0, CAST, 'fx/elite_ring').setVisible(false);
    this.glow[i] = sc.add.image(0, 0, CAST, 'fx/elite_glow').setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setTint(FOE.col);
    this.ring[i] = layerImage(this.ringL, CAST, 'fx/elite_ring').setVisible(false).setDepth(this.depthDecal + 3).setTint(FOE.col);
    this.lamp[i] = sc.add.image(0, 0, 'atlas', 'fx/glowS').setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setTint(FOE.hot);
  }

  static has(e: Enemy): boolean { return hasCastKind(e.def.id); }

  /** anim name and frame of the last anim() call (no tuple per unit and frame) */
  private an = 'idle'; private fr = 0;
  /** Anim name and frame of a unit from its AI state; `lens` = frames per anim of its set or cast mask */
  private anim(e: Enemy, i: number, lens: Record<string, number> | undefined, dt: number): void {
    const len = (a: string): number => lens?.[a] ?? 0;
    const sp = Math.hypot(e.vx, e.vy);
    let an: string, fr: number;
    if (e.staggerT > 0) { an = 'stagger'; fr = Math.floor(this.t * 3) % Math.max(1, len('stagger')); }
    else if (e.state === 'windup') { const n = len('windup'); an = 'windup'; fr = Math.min(n - 1, Math.floor((e.st / Math.max(0.05, e.wind || 0.5)) * n)); }
    else if (e.state === 'active' || e.state === 'heal') { const n = len('attack'); an = 'attack'; fr = Math.min(n - 1, Math.floor(e.st * 12) % (n + 1)); }
    else if (e.state === 'recover') { an = 'attack'; fr = len('attack') - 1; }
    else if (e.flinch > 0 || e.stun > 0 || e.state === 'air' || e.state === 'down') { an = 'hurt'; fr = 0; }
    else if (sp > 6) { this.phase[i] = (this.phase[i] + (sp * dt) / 9) % Math.max(1, len('move')); an = 'move'; fr = Math.floor(this.phase[i]); }
    else { this.phase[i] = 0; an = 'idle'; fr = Math.floor(this.t * 2.5 + i) % Math.max(1, len('idle')); }
    this.an = an; this.fr = Math.max(0, fr);
  }

  /**
   * The runtime set of a humanoid unit (E-083), null while it is baked (the cast atlas draws meanwhile). The sets it
   * may need soon are asked for ahead: its death when it is half broken; its death and (elites) its look with each part
   * still worn torn as soon as it staggers - only a staggered unit can be finished, and the stagger plus the choice of
   * the part (Teil 2.4) last longer than a bake.
   */
  private baked(e: Enemy, i: number, part: 'live' | 'end', bits: number): SetMeta | null {
    const fa = foeAtlas();
    if (!fa) return null;
    const r = this.req;
    r.kind = e.def.id; r.variant = e.variant; r.bits = bits; r.part = part;
    const set = fa.get(r, PRI.now);
    // its death once it is half broken (most units die from damage, with nothing torn)
    if (this.prefRef[i] !== e.ref && (e.poolFrac < 0.5 || e.staggerT > 0)) { this.prefRef[i] = e.ref; fa.prefetch({ ...r, bits: 0, part: 'end' }, PRI.later); }
    if (e.staggerT > 0 && (this.prefStag[i] !== e.ref || this.prefBits[i] !== bits)) {
      this.prefStag[i] = e.ref; this.prefBits[i] = bits;
      const n = castMeta()?.enemies[e.def.id]?.tear.length ?? 0;
      for (let k = 0; k < n; k++) {
        if (bits & (1 << k)) continue;
        // a normal unit dies with the part torn; an elite lives on without it
        fa.prefetch({ ...r, bits: bits | (1 << k), part: 'end' }, PRI.soon);
        if (e.elite) fa.prefetch({ ...r, bits: bits | (1 << k), part: 'live' }, PRI.soon);
      }
    }
    return set;
  }

  /** Draw one living unit into the pooled body image (returns the head height above the ground in px) */
  draw(e: Enemy, i: number, img: Phaser.GameObjects.Image, sx: number, sy: number, z: number, rot: number, dt: number): number {
    const m = castMeta()!, km = m.enemies[e.def.id];
    this.ensure(i);
    // ws: world scale (figure scale, E-083); s: image scale (world scale over the bake resolution)
    const ws = e.scale || 1;
    const set = km.body === 'humanoid' ? this.baked(e, i, 'live', bitsOf(e)) : null;
    let s: number, data: { grip?: number[]; use?: number; pt?: Record<string, [number, number]> } | undefined;
    if (set) {
      const dir = dirOf(e.face + rot, set.dirs);
      this.anim(e, i, set.anims, dt);
      let name = bodyName(this.an, this.fr, dir), f = set.frames[name];
      if (!f) { name = bodyName('idle', 0, dir); f = set.frames[name]; }
      s = ws / (set.res ?? 1);
      setImg(img, texOf(set, f.p), name);
      data = f;
    } else {
      const maxMask = km.tear.length - (km.body === 'humanoid' ? 1 : 0);
      const mask = Math.max(0, Math.min(maxMask, torn(e)));
      const dir = dirOf(e.face + rot, km.dirs);
      this.anim(e, i, km.masks[mask], dt);
      const name = castFrame(e.def.id, e.variant, mask, this.an, this.fr, dir)!;
      s = ws * castInv(name);
      if (img.texture.key !== CAST) img.setTexture(CAST, name); else img.setFrame(name);
      data = castData(name);
    }
    const slump = e.staggerT > 0;
    img.setVisible(true).setPosition(sx, sy - z).setDepth(sy).setScale(s).setRotation(slump ? Math.sin(this.t * 3 + i) * 0.06 : 0)
      .setAlpha(e.phaseOut > 0 ? 0.35 : e.spawnT > 0 ? 0.5 : 1);
    // weapon in the hand: its own image at the grip (behind or in front of the body)
    const wi = this.wpn[i], vr = km.variants[e.variant] ?? km.variants[0];
    const use = data?.use ?? 0;
    if (vr.weapon && data?.grip && use && !e.disarmed) {
      const mi = use & USE.melee ? 0 : 1, g = data.grip, o = mi * 5;
      let ok = false;
      if (set) {
        const wn = wName(g[o + 2], g[o + 3]), wf = set.frames[wn];
        if (wf) { setImg(wi, texOf(set, wf.p), wn); ok = true; }
      } else {
        const wn = castWeapon(vr.weapon, vr.maker, g[o + 2], g[o + 3]);
        if (wn) { if (wi.texture.key !== CAST) wi.setTexture(CAST, wn); else wi.setFrame(wn); ok = true; }
      }
      if (ok) wi.setVisible(true).setPosition(sx + g[o] * s, sy - z + g[o + 1] * s).setScale(s).setDepth(sy + (g[o + 4] ? -0.05 : 0.05)).setTint(img.tintTopLeft).setTintMode(img.tintMode).setAlpha(img.alpha);
      else wi.setVisible(false);
    } else if (wi.visible) wi.setVisible(false);
    // elite: glow behind, ring under the feet
    const gl = this.glow[i], rg = this.ring[i];
    if (e.elite || e.glow) {
      const col = e.affixes.length ? AFFIX_COLOR[e.affixes[0]] ?? FOE.col : FOE.col;
      gl.setVisible(true).setPosition(sx, sy - z - 14 * ws).setScale(ws * 1.1).setDepth(sy - 0.1).setTint(col).setAlpha(0.55 + Math.sin(this.t * 4 + i) * 0.12);
      rg.setVisible(true).setPosition(sx, sy).setScale(ws).setTint(col).setAlpha(0.8);
    } else { if (gl.visible) gl.setVisible(false); if (rg.visible) rg.setVisible(false); }
    // kamikaze lamp: lit for a moment after every beep
    const lp = this.lamp[i], bp = data?.pt?.blink;
    if (bp && this.t - this.beepAt[i] < BLINK_T) lp.setVisible(true).setPosition(sx + bp[0] * s, sy - z + bp[1] * s).setDepth(sy + 0.2).setScale(0.9);
    else if (lp.visible) lp.setVisible(false);
    const top = data?.pt?.top;
    return top ? -top[1] * s : 26 * ws;
  }

  /** Hide the extra images of a slot (enemy gone or off screen) */
  hide(i: number): void {
    if (!this.wpn[i]) return;
    if (this.wpn[i].visible) this.wpn[i].setVisible(false);
    if (this.glow[i].visible) this.glow[i].setVisible(false);
    if (this.ring[i].visible) this.ring[i].setVisible(false);
    if (this.lamp[i].visible) this.lamp[i].setVisible(false);
  }

  beep(i: number): void { if (i >= 0 && i < this.beepAt.length) this.beepAt[i] = this.t; }

  /** Point of a frame (top, hit, tear, beam, prow) of a living unit, screen space */
  point(e: Enemy, img: Phaser.GameObjects.Image, key: string, out: number[]): boolean {
    const p = castData(img.frame.name)?.pt?.[key];
    if (!p) return false;
    out[0] = img.x + p[0] * img.scaleX; out[1] = img.y + p[1] * img.scaleY;
    void e;
    return true;
  }

  /** A unit died: death anim, then a wreck that stays (lights out) */
  wreck(e: Enemy, rot: number): void {
    if (!FoeView.has(e)) return;
    const km = castMeta()!.enemies[e.def.id];
    const k = this.wrecks[this.nextWreck];
    this.nextWreck = (this.nextWreck + 1) % WRECKS;
    k.on = true; k.kind = e.def.id; k.variant = e.variant; k.mask = Math.min(Object.keys(km.masks).length - 1, torn(e));
    k.bits = km.body === 'humanoid' ? bitsOf(e) : -1; k.ang = e.face + rot;
    k.dir = dirOf(e.face + rot, km.dirs); k.x = e.x; k.y = e.y; k.t = 0; k.scale = e.scale || 1;
    this.hide(e.idx);
  }

  /** Wrecks, beams and name plates (after the units) */
  update(dt: number, v: View, rot: number, hw: number, hh: number, eImg: Phaser.GameObjects.Image[], gFx: Phaser.GameObjects.Graphics, gTop: Phaser.GameObjects.Graphics): void {
    this.t += dt;
    foeAtlas()?.tick(performance.now());
    for (const k of this.wrecks) {
      if (!k.on) continue;
      k.t += dt;
      const sx = v.vx(k.x, k.y), sy = v.vy(k.x, k.y);
      if (sx < -hw - 40 || sx > hw + 40 || sy < -hh - 40 || sy > hh + 80) { if (k.img.visible) k.img.setVisible(false); continue; }
      // E-083: the runtime set with exactly the torn parts (death and wreck), else the cast atlas
      let set: SetMeta | null = null;
      const fa = foeAtlas();
      if (fa && k.bits >= 0) { const r = this.req; r.kind = k.kind; r.variant = k.variant; r.bits = k.bits; r.part = 'end'; set = fa.get(r, PRI.now); }
      let sc: number;
      if (set) {
        const dir = dirOf(k.ang, set.dirs), n = set.anims.death ?? 0;
        const name = k.t < DEATH_T && n > 0 ? bodyName('death', Math.min(n - 1, Math.floor((k.t / DEATH_T) * n)), dir) : bodyName('wreck', 0, dir);
        const f = set.frames[name];
        if (!f) continue;
        setImg(k.img, texOf(set, f.p), name);
        sc = k.scale / (set.res ?? 1);
      } else {
        const n = castAnimLen(k.kind, k.mask, 'death');
        const name = k.t < DEATH_T && n > 0 ? castFrame(k.kind, k.variant, k.mask, 'death', Math.floor((k.t / DEATH_T) * n), k.dir) : castFrame(k.kind, k.variant, k.mask, 'wreck', 0, k.dir);
        if (!name) continue;
        if (k.img.texture.key !== CAST) k.img.setTexture(CAST, name); else k.img.setFrame(name);
        sc = k.scale * castInv(name);
      }
      // wrecks lie under the living (depth of the floor decals), the dying fall at their own depth
      k.img.setVisible(true).setPosition(sx, sy).setScale(sc).setDepth(k.t < DEATH_T ? sy : this.depthDecal + 4 + sy * 1e-3).setAlpha(1).setTint(k.t < DEATH_T ? 0xffffff : WRECK.tint);
      // a wreck reads as a wreck: scorch under it, embers and a thin smoke trail for a while
      if (k.t >= DEATH_T) this.smoke(gFx, k, sx, sy);
    }
    void rot;
    const w = this.w, es = w.enemies, tmp = this.tmp;
    let plates = 0;
    for (let i = 0; i < es.length; i++) {
      const e = es[i];
      if (!e.alive || !FoeView.has(e) || !eImg[i]?.visible) continue;
      const img = eImg[i];
      // repair beam: drone emitter -> ally centre, while the beam is on
      if (e.state === 'heal' && e.c > 0) {
        const a = es[e.c - 1];
        if (a && a.alive && this.point(e, img, 'beam', tmp)) {
          const ax = v.vx(a.x, a.y), ay = v.vy(a.x, a.y) - a.z - 14 * (a.scale || 1);
          const fl = 0.7 + Math.sin(this.t * 30 + i) * 0.3;
          gFx.lineStyle(4, FOE.col, 0.35 * fl).lineBetween(tmp[0], tmp[1], ax, ay);
          gFx.lineStyle(1.5, FOE.hot, 0.95).lineBetween(tmp[0], tmp[1], ax, ay);
          gFx.fillStyle(FOE.hot, 0.8).fillCircle(ax, ay, 3 + fl * 2);
        }
      }
      // elite name plate: name, part icons (torn = dark), the icon of the Elite-Eigenschaft
      if (e.elite && plates < this.plate.length && e.idx !== this.plateOff) {
        this.plateOf[plates] = e.idx;
        const tx = this.plate[plates++];
        const [ka, kb] = eliteNameKeys(e.nameA, e.nameB);
        const label = `${t(ka)} ${t(kb)}`;
        if (tx.text !== label) tx.setText(label);
        // the plate stays on screen (clamped under the HUD and inside the edges)
        // (playtest finding 9: inside the safe area with a margin, and below the combo box where they would overlap)
        const half = tx.width / 2 + PLATE_EDGE;
        const px = Math.max(-hw + half, Math.min(hw - half, img.x));
        let top = Math.max(-hh + PLATE_TOP * this.zk, Math.min(hh - 14, img.y - img.displayHeight * img.originY - 10));
        const cb = this.combo;
        if (cb.w > 0 && px + half > hw - cb.w && top - tx.height < -hh + cb.h) top = -hh + cb.h + tx.height;
        tx.setVisible(true).setPosition(px, top);
        const km = castMeta()!.enemies[e.def.id], n = km.tear.length;
        const iy = top + 3, x0 = px - (n * 7) / 2 - 6;
        // torn by part (Teil 2.4: the player picks which part tears, not only the next in the list)
        const pl = e.prof.parts;
        const isTorn = (k: number): boolean => { const d = pl ? PARTS[pl[k]] : undefined; return d ? (e.partMask & d.bit) !== 0 : k < e.tears; };
        let nextK = -1;
        for (let k = 0; k < n; k++) {
          const torn = isTorn(k), x = x0 + k * 7;
          gTop.fillStyle(0x05060c, 0.9).fillRect(x - 1, iy - 1, 6, 6);
          gTop.fillStyle(torn ? P.graph2 : P.chromeL, 1).fillRect(x, iy, 4, 4);
          if (!torn && nextK < 0) { nextK = k; gTop.lineStyle(1, P.cyan, 0.9).strokeRect(x - 1, iy - 1, 6, 6); }
        }
        if (e.affixes.length) this.affixIcon(gTop, x0 + n * 7 + 5, iy + 2, e.affixes[0], AFFIX_COLOR[e.affixes[0]] ?? FOE.col);
      }
    }
    for (let i = plates; i < this.plate.length; i++) { this.plateOf[i] = -1; if (this.plate[i].visible) this.plate[i].setVisible(false); }
  }
  private tmp = [0, 0];

  /** Scorch, embers and smoke of a fresh wreck (fades out after WRECK.smoke s) */
  private smoke(g: Phaser.GameObjects.Graphics, k: Wreck, sx: number, sy: number): void {
    const s = k.scale;
    g.fillStyle(0x07080a, 0.45).fillEllipse(sx, sy + 2, 30 * s, 11 * s);
    const age = k.t - DEATH_T;
    if (age > WRECK.smoke) return;
    const fade = 1 - age / WRECK.smoke, seed = k.x * 0.37 + k.y * 0.71;
    for (let j = 0; j < 3; j++) {
      const ph = (this.t * 0.6 + j / 3 + seed) % 1;
      const r = (3 + ph * 7) * s;
      g.fillStyle(0x2a2d33, 0.35 * (1 - ph) * fade).fillCircle(sx + Math.sin(ph * 5 + seed + j) * 4 * s, sy - (10 + ph * 30) * s, r);
    }
    const fl = 0.6 + 0.4 * Math.sin(this.t * 13 + seed);
    g.fillStyle(WRECK.ember, 0.9 * fade * fl).fillCircle(sx + Math.sin(seed) * 5 * s, sy - 6 * s, 1.6 * s);
    g.fillStyle(WRECK.ember, 0.6 * fade).fillCircle(sx - Math.cos(seed) * 6 * s, sy - 3 * s, 1.1 * s);
  }

  /** Small shape per Elite-Eigenschaft (shape, not only colour) */
  private affixIcon(g: Phaser.GameObjects.Graphics, x: number, y: number, id: string, col: number): void {
    g.fillStyle(0x05060c, 0.9).fillCircle(x, y, 4.5);
    g.lineStyle(1.2, col, 1).fillStyle(col, 1);
    if (id === 'shielded') { g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; if (k) g.lineTo(x + Math.cos(a) * 3.2, y + Math.sin(a) * 3.2); else g.moveTo(x + 3.2, y); } g.closePath(); g.strokePath(); }
    else if (id === 'exploding') { for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; g.lineBetween(x, y, x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6); } g.fillCircle(x, y, 1.4); }
    else { g.lineBetween(x - 3, y - 2, x, y); g.lineBetween(x, y, x - 3, y + 2); g.lineBetween(x, y - 2, x + 3, y); g.lineBetween(x + 3, y, x, y + 2); }
  }

  /** New room or restart: forget the wrecks */
  destroy(): void {
    for (const a of [this.wpn, this.glow, this.ring, this.lamp, this.plate]) for (const o of a) o?.destroy();
    for (const k of this.wrecks) k.img.destroy();
    void this.sc;
  }
}

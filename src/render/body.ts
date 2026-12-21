/**
 * The player's body from the runtime part atlas (design 3.3-3.5, docs/ART_SPEC.md):
 *  - one LookAtlas for the whole game (pages become Phaser textures, frames are added once per set),
 *  - the build-time starter look is loaded at boot (look.json + look<N>.png) and adopted,
 *  - drawing follows src/art/compose.ts: weapons behind, upper back layer, lower, upper front (or the single full
 *    image), weapons in front; the upper anchor is lower anchor + lower.waist - upper.waist,
 *  - weapons are their own images at the grip transforms (yaw x pitch frames): each hand holds its own weapon
 *    (Teil 2.2, both always in hand); during the finisher the trophy takes the left hand and its weapon is holstered.
 * Frame names are cached strings: nothing is built per frame once a name was used.
 */
import Phaser from 'phaser';
import { LookAtlas, createBakeWorker, textureKey, type ResolvedLook, type StarterAtlas } from '../art/atlas';
import type { BodyFrame, FrameRec, SetMeta } from '../art/bake';
import { WEAPON_PITCHES } from '../art/bake';
import { USE } from '../art/anims';
import type { BodyLook } from '../art/look';

const N_PITCH = WEAPON_PITCHES.length;
/** cached frame names '<anim>/<frame>/<dir>' and back layers '<name>#b' */
const NAMES: Record<string, string[][]> = {};
const BACKS: Record<string, string[][]> = {};
function rowsOf(tab: Record<string, string[][]>, anim: string, frame: number, suffix: string): string[] {
  let a = tab[anim];
  if (!a) { a = tab[anim] = []; }
  while (a.length <= frame) { const f = a.length, row: string[] = []; for (let d = 0; d < 16; d++) row.push(`${anim}/${f}/${d}${suffix}`); a.push(row); }
  return a[frame];
}
export const bodyName = (anim: string, frame: number, dir: number): string => rowsOf(NAMES, anim, frame, '')[dir];
const backName = (anim: string, frame: number, dir: number): string => rowsOf(BACKS, anim, frame, '#b')[dir];
const WNAMES: string[] = [];
for (let y = 0; y < 32; y++) for (let p = 0; p < N_PITCH; p++) WNAMES.push(`${y}/${p}`);

/** One game-wide atlas: the textures live in the game's texture manager, not in a scene */
let atlas: LookAtlas | null = null;
let textures: Phaser.Textures.TextureManager | null = null;
const framed = new Set<string>();
let readyHook: ((r: ResolvedLook) => void) | null = null;
let starterLook: BodyLook | null = null;

function uploadPage(key: string, w: number, h: number, data: Uint8ClampedArray): void {
  const tm = textures;
  if (!tm) return;
  if (tm.exists(key)) tm.remove(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(data.buffer, data.byteOffset, w * h * 4), w, h), 0, 0);
  tm.addCanvas(key, c);
}

/** Add the frames of a set to its page textures (once per set). */
function frameSet(m: SetMeta): boolean {
  if (framed.has(m.key) || !textures) return framed.has(m.key);
  for (let i = 0; i < m.pages.length; i++) if (!textures.exists(textureKey(m.key, i))) return false;
  const tex: Phaser.Textures.Texture[] = [];
  for (let i = 0; i < m.pages.length; i++) tex.push(textures.get(textureKey(m.key, i)));
  for (const name in m.frames) {
    const f = m.frames[name];
    tex[f.p].add(name, 0, f.x, f.y, Math.max(1, f.w), Math.max(1, f.h));
    const b = f.back;
    if (b) tex[b.p].add(name + '#b', 0, b.x, b.y, Math.max(1, b.w), Math.max(1, b.h));
  }
  framed.add(m.key);
  return true;
}

/** Boot: queue the starter look files on a loader (call from a scene's preload). */
export function preloadStarter(load: Phaser.Loader.LoaderPlugin): void {
  load.json('lookStarter', 'assets/gen/look.json');
  load.once('filecomplete-json-lookStarter', (_k: string, _t: string, data: StarterAtlas) => {
    for (const s of data.sets) s.files.forEach((f, i) => load.image(textureKey(s.key, i), 'assets/gen/' + f));
  });
}

/** Boot: create the atlas, adopt the starter sets (their textures are loaded) and make it current. */
export function initLookAtlas(game: Phaser.Game): void {
  textures = game.textures;
  const st = game.cache.json.get('lookStarter') as StarterAtlas | undefined;
  if (!atlas) {
    let worker: (() => Worker) | null = null;
    try { worker = typeof Worker !== 'undefined' ? createBakeWorker : null; } catch { worker = null; }
    atlas = new LookAtlas({
      worker,
      onPage: (p) => uploadPage(textureKey(p.setKey, p.page), p.w, p.h, p.data),
      onReady: (r) => { for (const m of Object.values(r.sets)) if (m) frameSet(m); readyHook?.(r); },
      onEvict: (k, n) => { framed.delete(k); for (let i = 0; i < n; i++) { const tk = textureKey(k, i); if (textures?.exists(tk)) textures.remove(tk); } },
    });
  }
  if (st) {
    for (const s of st.sets) frameSet(s);
    atlas.adopt(st.sets);
    starterLook = st.look;
    atlas.request(st.look);
  }
}
export const lookAtlas = (): LookAtlas | null => atlas;

/** What to draw this frame (filled by the renderer, no allocation) */
export interface BodyPose {
  /** full-body anim ('' = split lower + upper) */
  full: string; fullF: number;
  lower: string; lowerF: number;
  upper: string; upperF: number;
  /** directions 0..15: legs, upper body, full image */
  dirL: number; dirU: number; dirF: number;
  /** hand acting this frame (0 right, 1 left): its stance set draws the upper body (Teil 2.2) */
  stance: 0 | 1;
}
export const newPose = (): BodyPose => ({ full: '', fullF: 0, lower: 'idle', lowerF: 0, upper: 'idle', upperF: 0, dirL: 0, dirU: 0, dirF: 0, stance: 0 });

/** Body images of the player: 3 weapons (right hand, left hand, trophy), upper back, lower, upper/full. */
export class PlayerBody {
  readonly wR: Phaser.GameObjects.Image;
  readonly wL: Phaser.GameObjects.Image;
  readonly wTrophy: Phaser.GameObjects.Image;
  readonly back: Phaser.GameObjects.Image;
  readonly lower: Phaser.GameObjects.Image;
  readonly upper: Phaser.GameObjects.Image;
  private all: Phaser.GameObjects.Image[];
  private look: BodyLook | null = null;
  private lastKey = '';
  /** set when a new look became current (equip spark) */
  switched = false;
  /** frame counts of the current sets */
  cur: ResolvedLook | null = null;
  /** grip of the active weapon this frame (screen offset from the anchor; muzzle origin for effects) */
  gripX = 0; gripY = 0;
  /** top of the body (screen y offset, negative) */
  top = -34;

  constructor(scene: Phaser.Scene) {
    const mk = (): Phaser.GameObjects.Image => scene.add.image(0, 0, '__WHITE').setVisible(false);
    this.wR = mk(); this.wL = mk(); this.wTrophy = mk(); this.back = mk(); this.lower = mk(); this.upper = mk();
    this.all = [this.wR, this.wL, this.wTrophy, this.back, this.lower, this.upper];
    readyHook = () => { this.switched = true; };
  }

  get ready(): boolean { return !!atlas?.current; }
  get baking(): boolean { return !!atlas?.busy; }

  /** Follow the kit's look: request when it changed (the old look stays until the new one is ready). */
  follow(look: BodyLook | undefined, hand: 0 | 1): void {
    if (!atlas) return;
    const l = look ?? starterLook;
    if (!l || l === this.look) return;
    this.look = l;
    atlas.request(l, hand);
  }

  /** Count of frames of an anim in the full set or in the stance sets of a hand (0 = missing) */
  count(role: 'full' | 0 | 1, anim: string): number {
    const s = this.cur?.sets;
    if (!s) return 0;
    if (role === 'full') return s.full?.anims[anim] ?? 0;
    return (role ? s.upL : s.upR)?.anims[anim] ?? (role ? s.actL : s.actR)?.anims[anim] ?? 0;
  }

  hide(): void { for (const im of this.all) im.setVisible(false); }

  /** Draw at screen anchor (sx, sy) with depth d. Returns false if nothing is resident (caller draws a fallback). */
  draw(ps: BodyPose, sx: number, sy: number, d: number, alpha: number): boolean {
    const a = atlas;
    const r = a?.current ?? null;
    this.cur = r;
    if (!r) { this.hide(); return false; }
    if (r.key !== this.lastKey) { this.lastKey = r.key; for (const m of Object.values(r.sets)) if (m) frameSet(m); }
    let body: BodyFrame | undefined, bodySet: SetMeta | undefined, uName = '';
    let ux = sx, uy = sy;
    // full set: missing right after an equip (it is baked last), then the split body stands in
    const fullSet = ps.full ? r.sets.full : undefined;
    if (fullSet && frameSet(fullSet) && fullSet.anims[ps.full]) {
      const n = fullSet.anims[ps.full];
      uName = bodyName(ps.full, Math.min(n - 1, ps.fullF), ps.dirF);
      body = fullSet.frames[uName]; bodySet = fullSet;
      if (body) { this.lower.setVisible(false); this.back.setVisible(false); }
    }
    if (!body) {
      const ls = r.sets.lower, core = ps.stance ? r.sets.upL : r.sets.upR, act = ps.stance ? r.sets.actL : r.sets.actR;
      // stand and run come from the stance core set, the actions from its second set (baked after the switch)
      const us = core?.anims[ps.upper] || !act || !frameSet(act) || !act.anims[ps.upper] ? core : act;
      if (!ls || !us) { this.hide(); return false; }
      const nl = ls.anims[ps.lower] ?? 1, lName = bodyName(ps.lower, Math.min(nl - 1, ps.lowerF), ps.dirL);
      const L = ls.frames[lName];
      const nu = us.anims[ps.upper] ? us.anims[ps.upper] : 0;
      const uAnim = nu ? ps.upper : 'idle', uF = nu ? Math.min(nu - 1, ps.upperF) : 0;
      uName = bodyName(uAnim, uF, ps.dirU);
      const U = us.frames[uName];
      if (!L || !U) { this.hide(); return false; }
      const lw = L.waist ?? ZERO, uw = U.waist ?? ZERO, il = 1 / (ls.res ?? 1), iu = 1 / (us.res ?? 1);
      ux = sx + lw[0] * il - uw[0] * iu; uy = sy + lw[1] * il - uw[1] * iu;
      put(this.lower, textureKey(ls.key, L.p), lName, L, sx, sy, d - 0.02, alpha, il);
      if (U.back) put(this.back, textureKey(us.key, U.back.p), backName(uAnim, uF, ps.dirU), U.back, ux, uy, d - 0.03, alpha, iu);
      else this.back.setVisible(false);
      body = U; bodySet = us;
    }
    const ib = 1 / (bodySet!.res ?? 1);
    put(this.upper, textureKey(bodySet!.key, body.p), uName, body, ux, uy, d, alpha, ib);
    // top of the figure read from the image (Fassung D2 draws at 1/res)
    this.top = uy - body.ay * ib - sy;
    // weapons at the grips: each hand holds its weapon; the trophy takes the left hand (its weapon goes to the back
    // unless it is worn on the forearm)
    const g = body.grip, use = body.use ?? 0, trophy = (use & USE.trophy) !== 0;
    const stowL = trophy && r.look.handL?.mount !== 'forearm';
    this.weapon(this.wR, r.sets.wR, g, ib, 0, ux, uy, d, alpha, 1);
    this.weapon(this.wL, r.sets.wL, g, ib, stowL ? 3 : 1, ux, uy, d, alpha, stowL ? 0 : 2);
    if (trophy) this.weapon(this.wTrophy, r.sets.trophy, g, ib, 4, ux, uy, d, alpha, 0);
    else this.wTrophy.setVisible(false);
    if (g) { const m = ps.stance ? 1 : 0; this.gripX = ux + g[m * 5] * ib - sx; this.gripY = uy + g[m * 5 + 1] * ib - sy; }
    return true;
  }

  /** `ig`: screen px per image px of the grip data (body set) */
  private weapon(im: Phaser.GameObjects.Image, ws: SetMeta | undefined, g: number[] | undefined, ig: number, m: number, x: number, y: number, d: number, alpha: number, held: number): void {
    if (!ws || !g || !framed.has(ws.key) && !frameSet(ws)) { im.setVisible(false); return; }
    const o = m * 5, name = WNAMES[(g[o + 2] & 31) * N_PITCH + Math.max(0, Math.min(N_PITCH - 1, g[o + 3]))];
    const f = ws.frames[name];
    if (!f) { im.setVisible(false); return; }
    put(im, textureKey(ws.key, f.p), name, f, x + g[o] * ig, y + g[o + 1] * ig, d + (g[o + 4] ? -0.04 : 0.01 + held * 0.001), alpha, 1 / (ws.res ?? 1));
  }

  /** Tint all images (hit flash, slow motion); mode as Phaser.TintModes */
  tint(c: number, mode: Phaser.TintModes): void { for (const im of this.all) im.setTint(c).setTintMode(mode); }

  /** Name and texture of the main image (afterimages) */
  get mainTex(): string { return this.upper.texture.key; }
  get mainFrame(): string { return this.upper.frame.name; }

  destroy(): void { for (const im of this.all) im.destroy(); readyHook = null; }
}

const ZERO: [number, number] = [0, 0];
/** `sc`: draw scale (1 / res of the set) */
function put(im: Phaser.GameObjects.Image, key: string, name: string, f: FrameRec, x: number, y: number, d: number, alpha: number, sc = 1): void {
  if (im.texture.key !== key || im.frame.name !== name) im.setTexture(key, name);
  const w = Math.max(1, f.w), h = Math.max(1, f.h);
  if (im.scaleX !== sc) im.setScale(sc);
  im.setOrigin(f.ax / w, f.ay / h).setPosition(x, y).setDepth(d).setAlpha(alpha).setVisible(true);
}

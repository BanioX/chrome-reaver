/**
 * The cast atlas: bake every KILN unit, the boss, item pictures and zone props, pack them and describe them in a
 * manifest (design 3.6, 3.8, 3.9). Pure: build-art.ts writes the pages and JSON, the unit test runs it in Node.
 *
 * Packing: per group, frames sorted by height on shelves of PAGE x PAGE pages. Enemy frames (units, their
 * wrecks, torn parts and weapon images) come first. Teil 1.3 (E-073): the limit is a GPU memory budget in MiB per
 * group (RGBA of the used page heights), not a page count: CAST_MIB.
 */
import { Img } from '../voxel';
import { bakeHumanoids, bakeEnemyWeapons, HUMANOIDS, masksOf, variantGear, ENEMY_DIRS, type WeaponUse } from './enemies';
import { ENEMY_ANIMS } from './enemy-anims';
import { bakeDrones, DRONE_DIRS } from './drones';
import { bakeBoss, BOSS_META } from './boss';
import { bakeItems, ITEM_META } from './items';
import { bakeProps, PROP_META } from './props';
import type { CastData, CastEntry, CastGroup } from './types';
import { ART_RES, withRes } from '../hires';
import { CAST_RES } from '../nullres';

export const CAST_PAGE = 2048;
/** GPU memory budget per group in MiB (RGBA, used page heights; measured in docs/ROADMAP.md, Teil 1.3) */
export const CAST_MIB: Record<CastGroup, number> = { enemy: 72, boss: 32, item: 4, prop: 4 };

export interface CastFrame { p: number; x: number; y: number; w: number; h: number; ax: number; ay: number; }
export interface PackedCast { pages: Img[]; frames: Record<string, CastFrame>; groupPages: Record<CastGroup, number[]>; }

export interface EnemyKindMeta {
  body: 'humanoid' | 'drone';
  dirs: number;
  /** tear order: part id, dropped item slot (humanoids) */
  tear: { id: string; drop: string | null }[];
  variants: { id: number; maker: string; weapon: string | null; poseClass: string; gear: { slot: string; model: string; maker: string }[] }[];
  /** mask -> animation -> frame count (every variant of a kind has the same counts) */
  masks: Record<number, Record<string, number>>;
}
export interface CastManifest {
  version: number;
  /** atlas key of the Phaser multi-atlas */
  atlas: 'cast';
  enemies: Record<string, EnemyKindMeta>;
  /** hostile weapon images: `<model>/<maker>` -> steps `yaw/pitch` */
  weapons: Record<string, string[]>;
  boss: typeof BOSS_META;
  items: typeof ITEM_META;
  props: typeof PROP_META;
  /** per-frame data (points relative to the anchor, in image pixels) */
  data: Record<string, CastData>;
  /**
   * image pixels per world pixel by the first letter of a frame name (Teil 1.3: e = units, w = their weapons,
   * b = boss at Fassung D2); missing letters are 1 (items, props, icons). The renderer draws with 1/res.
   */
  res: Record<string, number>;
}

export const CAST_VERSION = 2;

/**
 * Teil 1.3 (E-073): units, their weapons and the boss are baked in Fassung D2 (k = 2) and then shrunk by this factor
 * with an area filter (res 1.5): 0.56 of the memory of k = 2, the soft light and the thick ink stay smooth. Null
 * stays at res 2 (he is on screen all the time).
 */
export const CAST_SHRINK = 0.75;

/** An entry shrunk by f (area filter, premultiplied alpha); anchor and every point of its data follow. */
export function shrinkEntry<T extends Omit<CastEntry, 'group'>>(e: T, f: number): T {
  if (f === 1) return e;
  const img = shrinkImg(e.img, f);
  const s = (v: number): number => Math.round(v * f * 10) / 10;
  let data = e.data;
  if (data) {
    data = { ...data };
    if (data.grip) data.grip = data.grip.map((v, i) => (i % 5 < 2 ? s(v) : v));
    if (data.pt) { const pt: Record<string, [number, number]> = {}; for (const [k, p] of Object.entries(data.pt)) pt[k] = [s(p[0]), s(p[1])]; data.pt = pt; }
    if (data.parts) { const o: Record<string, [number, number, number]> = {}; for (const [k, p] of Object.entries(data.parts)) o[k] = [s(p[0]), s(p[1]), p[2]]; data.parts = o; }
    if (data.tip) data.tip = [s(data.tip[0]), s(data.tip[1])];
  }
  return { ...e, img, ax: e.ax * f, ay: e.ay * f, data };
}

/** Area-filtered downscale by f < 1 (premultiplied alpha, so the ink does not bleed into transparent pixels). */
export function shrinkImg(src: Img, f: number): Img {
  const W = Math.max(1, Math.ceil(src.w * f)), H = Math.max(1, Math.ceil(src.h * f));
  const o = new Img(W, H), inv = 1 / f;
  for (let Y = 0; Y < H; Y++) {
    const y0 = Y * inv, y1 = Math.min(src.h, (Y + 1) * inv);
    for (let X = 0; X < W; X++) {
      const x0 = X * inv, x1 = Math.min(src.w, (X + 1) * inv);
      let r = 0, g = 0, b = 0, a = 0, area = 0;
      for (let y = Math.floor(y0); y < y1; y++) {
        const wy = Math.min(y + 1, y1) - Math.max(y, y0);
        for (let x = Math.floor(x0); x < x1; x++) {
          const w = (Math.min(x + 1, x1) - Math.max(x, x0)) * wy;
          area += w;
          const c = src.px[y * src.w + x], al = (c >>> 24) / 255;
          if (!al) continue;
          a += al * w; r += (c & 255) * al * w; g += ((c >>> 8) & 255) * al * w; b += ((c >>> 16) & 255) * al * w;
        }
      }
      if (a <= 0) continue;
      const A = a / area;
      if (A < 1 / 255) continue;
      o.px[Y * W + X] = ((Math.round(A * 255) << 24) | (Math.round(b / a) << 16) | (Math.round(g / a) << 8) | Math.round(r / a)) >>> 0;
    }
  }
  return o;
}

/** Every frame name the manifest promises (the test checks that each one is baked). */
export function manifestNames(m: CastManifest): string[] {
  const out: string[] = [];
  for (const [kind, k] of Object.entries(m.enemies)) for (const v of k.variants) {
    for (const [mask, anims] of Object.entries(k.masks)) for (const [a, n] of Object.entries(anims)) for (let f = 0; f < n; f++) for (let d = 0; d < k.dirs; d++) out.push(`e/${kind}/${v.id}/${mask}/${a}/${f}/${d}`);
    if (k.body === 'humanoid') k.tear.forEach((_t, i) => { for (let d = 0; d < k.dirs; d++) out.push(`e/${kind}/${v.id}/part/${i}/${d}`); });
  }
  for (const [key, steps] of Object.entries(m.weapons)) for (const s of steps) out.push(`w/${key}/${s}`);
  out.push(...m.boss.frames, ...m.items.frames, ...m.props.frames);
  return out;
}

export function bakeCast(): { entries: CastEntry[]; manifest: CastManifest } {
  const entries: CastEntry[] = [];
  const data: Record<string, CastData> = {};
  const adder = (group: CastGroup) => (e0: Omit<CastEntry, 'group'>): void => {
    // Teil 1.3 (E-073): units, weapons and boss are baked at k = 2 and stored at CAST_SHRINK of that (res 1.5)
    const e = group === 'enemy' || group === 'boss' ? shrinkEntry(e0, shrink) : e0;
    entries.push({ ...e, group });
    if (e.data) data[e.name] = e.data;
  };
  let shrink = 1;
  const wuse: WeaponUse = new Map();
  // Teil 1.3: units, their weapons and the boss in Fassung D2 (a setting made by a script wins, see withRes)
  const { hc, dc, weapons, k } = withRes(CAST_RES, () => {
    shrink = ART_RES.k > 1 ? CAST_SHRINK : 1;
    const hc = bakeHumanoids(adder('enemy'), wuse);
    const dc = bakeDrones(adder('enemy'));
    const weapons = bakeEnemyWeapons(adder('enemy'), wuse);
    bakeBoss(adder('boss'));
    return { hc, dc, weapons, k: ART_RES.k * shrink };
  });
  shrink = 1;
  bakeItems(adder('item'));
  bakeProps(adder('prop'));

  const enemies: Record<string, EnemyKindMeta> = {};
  for (const k of Object.values(HUMANOIDS)) {
    const counts = hc[k.id][0];
    const masks: Record<number, Record<string, number>> = {};
    for (const { mask, anims } of masksOf(k)) {
      masks[mask] = {};
      for (const a of anims) masks[mask][a] = counts[a];
      masks[mask].wreck = 1;
    }
    enemies[k.id] = {
      body: 'humanoid', dirs: ENEMY_DIRS, tear: k.tear.map((t) => ({ id: t.id, drop: t.drop })), masks,
      variants: k.variants.map((v) => ({ id: v.id, maker: v.maker, weapon: v.weapon, poseClass: v.cls, gear: variantGear(k, v) })),
    };
  }
  for (const [kind, anims] of Object.entries(dc)) {
    enemies[kind] = { body: 'drone', dirs: DRONE_DIRS, tear: [], masks: { 0: anims }, variants: [{ id: 0, maker: 'kiln', weapon: null, poseClass: 'drone', gear: [] }] };
  }
  void ENEMY_ANIMS;
  return { entries, manifest: { version: CAST_VERSION, atlas: 'cast', enemies, weapons, boss: BOSS_META, items: ITEM_META, props: PROP_META, data, res: { e: k, w: k, b: k } } };
}

/** 64-bit-FNV-artiger Kurz-Hash über die Bildpunkte (zwei 32-Bit-Läufe), nur zum Finden gleicher Bilder. */
function hashPx(px: Uint32Array): string {
  let a = 0x811c9dc5, b = 0x9747b28c;
  for (let i = 0; i < px.length; i++) { const v = px[i]; a = Math.imul(a ^ v, 16777619); b = Math.imul(b + v, 0x85ebca6b) ^ (b >>> 13); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/** Shelf-pack by group (enemy, boss, item + prop); enemy and boss start on fresh pages, props follow the items. */
export function packCast(entries: CastEntry[], page = CAST_PAGE): PackedCast {
  const pages: Img[] = [];
  const frames: Record<string, CastFrame> = {};
  const groupPages = { enemy: [], boss: [], item: [], prop: [] } as Record<CastGroup, number[]>;
  let shared: { pg: Img; cy: number } | null = null;
  for (const g of ['enemy', 'boss', 'item', 'prop'] as CastGroup[]) {
    const list = entries.filter((e) => e.group === g).sort((a, b) => b.img.h - a.img.h || b.img.w - a.img.w || (a.name < b.name ? -1 : 1));
    // props continue on the item pages (both are small)
    let pg: Img | null = null, cx = 0, cy = 0, rowH = 0;
    if (g === 'prop' && shared) { ({ pg, cy } = shared); cx = page; groupPages.prop.push(...groupPages.item); }
    // Gleiche Bilder (gleiche Bildpunkte und Grösse) teilen sich einen Platz im Atlas (E-074), nur der Ankerpunkt bleibt je Name.
    const same = new Map<string, { f: CastFrame; px: Uint32Array }>();
    for (const e of list) {
      const key = `${e.img.w}x${e.img.h}:${hashPx(e.img.px)}`;
      const twin = same.get(key);
      if (twin && twin.px.every((v, i) => v === e.img.px[i])) { frames[e.name] = { ...twin.f, ax: Math.round(e.ax * 10) / 10, ay: Math.round(e.ay * 10) / 10 }; continue; }
      const w = e.img.w + 1, h = e.img.h + 1;
      if (pg && cx + w > page) { cx = 0; cy += rowH; rowH = 0; }
      if (!pg || cy + h > page) { pg = new Img(page, page); pages.push(pg); groupPages[g].push(pages.length - 1); cx = 0; cy = 0; rowH = 0; }
      for (let y = 0; y < e.img.h; y++) pg.px.set(e.img.px.subarray(y * e.img.w, (y + 1) * e.img.w), (cy + y) * page + cx);
      frames[e.name] = { p: pages.length - 1, x: cx, y: cy, w: e.img.w, h: e.img.h, ax: Math.round(e.ax * 10) / 10, ay: Math.round(e.ay * 10) / 10 };
      same.set(key, { f: frames[e.name], px: e.img.px });
      cx += w; rowH = Math.max(rowH, h);
    }
    if (g === 'item' && pg) shared = { pg, cy: cy + rowH };
  }
  groupPages.prop = [...new Set(groupPages.prop)];
  return { pages, frames, groupPages };
}

/** Used height of a page rounded up to 4 rows (as the runtime look pages). */
export function usedHeight(p: PackedCast, page: number): number {
  let used = 0;
  for (const f of Object.values(p.frames)) if (f.p === page) used = Math.max(used, f.y + f.h + 1);
  return Math.min(Math.max(4, Math.ceil(used / 4) * 4), p.pages[page].h);
}

/** RGBA memory of a group's pages in MiB (used heights, as written by build-art). */
export function groupMiB(p: PackedCast, g: CastGroup, page = CAST_PAGE): number {
  let px = 0;
  for (const i of g === 'prop' ? p.groupPages.prop.filter((x) => !p.groupPages.item.includes(x)) : p.groupPages[g]) px += usedHeight(p, i) * page;
  return (px * 4) / 2 ** 20;
}

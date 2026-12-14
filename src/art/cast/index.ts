/**
 * The cast atlas: bake every KILN unit, the boss, item pictures and zone props, pack them and describe them in a
 * manifest (design 3.6, 3.8, 3.9). Pure: build-art.ts writes the pages and JSON, the unit test runs it in Node.
 *
 * Packing: per group, frames sorted by height on shelves of PAGE x PAGE pages. Enemy frames (units, their
 * wrecks, torn parts and weapon images) come first and must fit on at most ENEMY_PAGES pages.
 */
import { Img } from '../voxel';
import { bakeHumanoids, bakeEnemyWeapons, HUMANOIDS, masksOf, variantGear, ENEMY_DIRS, type WeaponUse } from './enemies';
import { ENEMY_ANIMS } from './enemy-anims';
import { bakeDrones, DRONE_DIRS } from './drones';
import { bakeBoss, BOSS_META } from './boss';
import { bakeItems, ITEM_META } from './items';
import { bakeProps, PROP_META } from './props';
import type { CastData, CastEntry, CastGroup } from './types';

export const CAST_PAGE = 2048;
export const ENEMY_PAGES = 2;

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
  /** per-frame data (points relative to the anchor) */
  data: Record<string, CastData>;
}

export const CAST_VERSION = 1;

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
  const adder = (group: CastGroup) => (e: Omit<CastEntry, 'group'>): void => {
    entries.push({ ...e, group });
    if (e.data) data[e.name] = e.data;
  };
  const wuse: WeaponUse = new Map();
  const hc = bakeHumanoids(adder('enemy'), wuse);
  const dc = bakeDrones(adder('enemy'));
  const weapons = bakeEnemyWeapons(adder('enemy'), wuse);
  bakeBoss(adder('boss'));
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
  return { entries, manifest: { version: CAST_VERSION, atlas: 'cast', enemies, weapons, boss: BOSS_META, items: ITEM_META, props: PROP_META, data } };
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
    for (const e of list) {
      const w = e.img.w + 1, h = e.img.h + 1;
      if (pg && cx + w > page) { cx = 0; cy += rowH; rowH = 0; }
      if (!pg || cy + h > page) { pg = new Img(page, page); pages.push(pg); groupPages[g].push(pages.length - 1); cx = 0; cy = 0; rowH = 0; }
      for (let y = 0; y < e.img.h; y++) pg.px.set(e.img.px.subarray(y * e.img.w, (y + 1) * e.img.w), (cy + y) * page + cx);
      frames[e.name] = { p: pages.length - 1, x: cx, y: cy, w: e.img.w, h: e.img.h, ax: Math.round(e.ax * 10) / 10, ay: Math.round(e.ay * 10) / 10 };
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

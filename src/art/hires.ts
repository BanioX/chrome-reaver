/**
 * Bildprobe (Teil 1.1): optional finer resolution of the baked figures. Default `ART_RES.k = 1` changes nothing
 * (every image stays pixel-identical); only the probe script (scripts/art-probe.ts) and benches switch it on.
 *  - `k`: every part is upscaled k-fold in `piece()` (src/art/parts/registry.ts), all voxel lengths of the rig follow
 *    (pivots, sockets, SHADE, MOUNT_LEN, BACK_DEPTH, pose lift); images are drawn at scale 1/k,
 *  - `smooth`: the upscale samples the occupancy trilinearly (rounded edges instead of k^3 blocks),
 *  - `stack`: extra render options for every baked image (soft light, thick ink, see StackOpts),
 *  - `prop`: per-piece extra scale (new proportions, Fassung D), `recipe`: replacement recipes built directly at k.
 * Pure, no DOM. The state is per thread (a Worker sets its own).
 */
import { Vox, type StackOpts, type V3 } from './voxel';
import type { Piece, PartStyle, Side } from './parts/types';

export type RoundRecipe = (model: string, name: string, s: PartStyle, side: Side, k: number, base: () => Piece) => Piece | null;

export interface ArtRes {
  k: number;
  smooth: boolean;
  stack: StackOpts;
  /** extra scale per piece name (x, y, z), on top of k */
  prop?: Partial<Record<string, V3>>;
  /** replacement recipes (built at resolution k, already including prop) */
  recipe?: RoundRecipe;
  /** Null's materials (Teil 1.2): darker iron, no rust grain (src/art/parts/style.ts) */
  round?: boolean;
  /** cache tag of this setting (part cache key) */
  tag: string;
}

export const ART_RES: ArtRes = { k: 1, smooth: false, stack: {}, prop: undefined, recipe: undefined, round: undefined, tag: '' };

export function setArtRes(r: Partial<Omit<ArtRes, 'tag'>> & { tag?: string }): void {
  ART_RES.k = r.k ?? 1;
  ART_RES.smooth = r.smooth ?? false;
  ART_RES.stack = r.stack ?? {};
  ART_RES.prop = r.prop;
  ART_RES.recipe = r.recipe;
  ART_RES.round = r.round;
  ART_RES.tag = r.tag ?? (ART_RES.k === 1 && !ART_RES.smooth && !ART_RES.prop && !ART_RES.recipe ? '' : `k${ART_RES.k}${ART_RES.smooth ? 's' : ''}${r.prop ? 'p' : ''}${r.recipe ? 'r' : ''}${r.round ? 'n' : ''}`);
}

/** Voxel length in the current resolution. */
export const kLen = (v: number): number => v * ART_RES.k;

/**
 * Upscale a grid by (kx, ky, kz). Nearest without `smooth`; with `smooth` the occupancy is sampled trilinearly at
 * every target voxel centre and kept where it reaches 1/2 (edges and corners round off by about half a source
 * voxel); the colour comes from the heaviest occupied corner (glow included).
 */
export function upscaleVox(v: Vox, kx: number, ky: number, kz: number, smooth: boolean): Vox {
  const W = Math.max(1, Math.round(v.w * kx)), D = Math.max(1, Math.round(v.d * ky)), H = Math.max(1, Math.round(v.h * kz));
  const o = new Vox(W, D, H);
  const sx = v.w / W, sy = v.d / D, sz = v.h / H;
  for (let z = 0; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
    const ux = (x + 0.5) * sx, uy = (y + 0.5) * sy, uz = (z + 0.5) * sz;
    if (!smooth) { const c = v.get(Math.floor(ux), Math.floor(uy), Math.floor(uz)); if (c) o.data[o.idx(x, y, z)] = c; continue; }
    const fx = ux - 0.5, fy = uy - 0.5, fz = uz - 0.5;
    const ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
    const tx = fx - ix, ty = fy - iy, tz = fz - iz;
    let occ = 0, best = 0, bw = -1;
    for (let c = 0; c < 8; c++) {
      const ax = ix + (c & 1), ay = iy + ((c >> 1) & 1), az = iz + ((c >> 2) & 1);
      const col = v.get(ax, ay, az);
      if (!col) continue;
      const w = (c & 1 ? tx : 1 - tx) * ((c >> 1) & 1 ? ty : 1 - ty) * ((c >> 2) & 1 ? tz : 1 - tz);
      occ += w;
      if (w > bw) { bw = w; best = col; }
    }
    if (occ >= 0.5) o.data[o.idx(x, y, z)] = best;
  }
  return o;
}

const fine = new WeakMap<Vox, { tag: string; v: Vox }>();
/**
 * A hand-built model (drones, boss) at the current resolution: k-fold and smoothed, once per model and setting.
 * Identity at k = 1 without smoothing.
 */
export function voxAtRes(v: Vox): Vox {
  const r = ART_RES;
  if (r.k === 1 && !r.smooth) return v;
  const c = fine.get(v);
  if (c && c.tag === r.tag) return c.v;
  const o = upscaleVox(v, r.k, r.k, r.k, r.smooth);
  fine.set(v, { tag: r.tag, v: o });
  return o;
}

const sc = (p: V3, f: V3): V3 => [p[0] * f[0], p[1] * f[1], p[2] * f[2]];

/** A piece at another scale: grid, pivot and sockets. */
export function scalePiece(p: Piece, f: V3, smooth: boolean): Piece {
  const vox = upscaleVox(p.vox, f[0], f[1], f[2], smooth);
  // exact factors after rounding the grid size, so sockets stay on the geometry
  const g: V3 = [vox.w / p.vox.w, vox.d / p.vox.d, vox.h / p.vox.h];
  const sockets: Record<string, V3> = {};
  for (const [n, s] of Object.entries(p.sockets)) sockets[n] = sc(s, g);
  return { vox, pivot: sc(p.pivot, g), sockets, layer: p.layer };
}

/** Piece hook used by the registry: the default piece at the current resolution (identity at k = 1). */
export function atRes(model: string, name: string, s: PartStyle, side: Side, build: () => Piece): Piece {
  const r = ART_RES;
  if (r.recipe) { const q = r.recipe(model, name, s, side, r.k, build); if (q) return q; }
  const extra = r.prop?.[name];
  if (r.k === 1 && !extra && !r.smooth) return build();
  const f: V3 = extra ? [r.k * extra[0], r.k * extra[1], r.k * extra[2]] : [r.k, r.k, r.k];
  return scalePiece(build(), f, r.smooth);
}

/**
 * Run `f` at resolution `r` and restore the previous setting afterwards (Teil 1.2: Null is baked in Fassung D2,
 * everything else stays at k = 1). A setting made by a script (ART_RES.tag set: probe, benches, tests) wins: then
 * `f` runs as it is.
 */
export function withRes<T>(r: Partial<Omit<ArtRes, 'tag'>> & { tag: string }, f: () => T): T {
  if (ART_RES.tag) return f();
  const keep: ArtRes = { ...ART_RES };
  setArtRes(r);
  try { return f(); } finally {
    ART_RES.k = keep.k; ART_RES.smooth = keep.smooth; ART_RES.stack = keep.stack; ART_RES.prop = keep.prop;
    ART_RES.recipe = keep.recipe; ART_RES.round = keep.round; ART_RES.tag = keep.tag;
  }
}

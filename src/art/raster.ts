/**
 * Sprite-stacking rasteriser (the only one in the game). Layer by layer from bottom to top, each layer rotated by
 * `angle` (clockwise on screen, y down; model front = +x) and shifted up by one pixel per layer. Pixel-identical to
 * the original renderer (tests/unit/art-raster.test.ts keeps the old code as reference), but
 *  - the inverse rotation (screen pixel -> model column) is computed once per (w, d, angle) and cached as an
 *    inverted index "model column -> screen pixels" (CSR), shared by every layer and every animation frame,
 *  - only occupied model columns are visited, and per column only its filled z range,
 *  - the four neighbour columns used for the side shading are precomputed with the same float maths,
 *  - shading factors are a small table per layer, no closures or per-voxel calls,
 *  - depth and colour buffers are reused (scratch), only the touched rectangle is cleared,
 *  - the outline uses the depth buffer as the opaque mask (no image copy) and only scans the touched rectangle,
 *  - the trimmed variant writes the cropped image directly (no full-size intermediate image).
 * No DOM, no Node: runs in Node, on the browser main thread and in a Worker.
 */
import { Img, rgba, type StackOpts, type StackResult, type Vox } from './voxel';

const GLOW = 0x02000000;

/** Occupied columns of a voxel grid: min/max z per (x, y) column and a dense list of the non-empty columns. */
export interface Columns {
  /** model column index (x + y * w) of every non-empty column */
  list: Int32Array;
  n: number;
  zmin: Int16Array;
  zmax: Int16Array;
}

/** Scan a grid for its occupied columns (used for grids that do not come from `poseInto`). */
export function columnsOf(m: Vox): Columns {
  const wd = m.w * m.d;
  const zmin = new Int16Array(wd).fill(-1), zmax = new Int16Array(wd).fill(-1);
  const data = m.data;
  for (let z = 0; z < m.h; z++) {
    const base = z * wd;
    for (let c = 0; c < wd; c++) if (data[base + c]) { if (zmin[c] < 0) zmin[c] = z; zmax[c] = z; }
  }
  let n = 0;
  for (let c = 0; c < wd; c++) if (zmin[c] >= 0) n++;
  const list = new Int32Array(n);
  n = 0;
  for (let c = 0; c < wd; c++) if (zmin[c] >= 0) list[n++] = c;
  return { list, n, zmin, zmax };
}

/** Inverted rotation map for one (w, d, angle): for each model column the screen pixels that sample it. */
interface AngleMap {
  diag: number;
  /** CSR offsets, length w*d+1 */
  start: Int32Array;
  /** screen pixel x, y per entry */
  sx: Int16Array;
  sy: Int16Array;
  /** model column of the 4 screen neighbours (+x, -x, +y, -y) per entry, -1 = outside the model */
  nb: Int32Array;
}

const maps = new Map<string, AngleMap>();

function angleMap(w: number, d: number, angle: number): AngleMap {
  const key = w + ',' + d + ',' + angle;
  const hit = maps.get(key);
  if (hit) return hit;
  const diag = Math.ceil(Math.hypot(w, d)) + 4;
  const c = Math.cos(-angle), s = Math.sin(-angle);
  const mcx = w / 2, mcy = d / 2;
  // same float expressions as renderStack, so floor() lands on the same column
  const at = (dx: number, dy: number): number => {
    const mx = Math.floor(dx * c - dy * s + mcx), my = Math.floor(dx * s + dy * c + mcy);
    return mx < 0 || my < 0 || mx >= w || my >= d ? -1 : mx + my * w;
  };
  const col = new Int32Array(diag * diag);
  const count = new Int32Array(w * d + 1);
  for (let py = 0; py < diag; py++) for (let px = 0; px < diag; px++) {
    const m = at(px + 0.5 - diag / 2, py + 0.5 - diag / 2);
    col[py * diag + px] = m;
    if (m >= 0) count[m + 1]++;
  }
  for (let i = 1; i <= w * d; i++) count[i] += count[i - 1];
  const n = count[w * d];
  const start = count.slice();
  const fillPos = count.slice();
  const sx = new Int16Array(n), sy = new Int16Array(n), nb = new Int32Array(n * 4);
  for (let py = 0; py < diag; py++) for (let px = 0; px < diag; px++) {
    const m = col[py * diag + px];
    if (m < 0) continue;
    const k = fillPos[m]++;
    sx[k] = px; sy[k] = py;
    const dx = px + 0.5 - diag / 2, dy = py + 0.5 - diag / 2;
    nb[k * 4] = at(dx + 1, dy); nb[k * 4 + 1] = at(dx + -1, dy); nb[k * 4 + 2] = at(dx, dy + 1); nb[k * 4 + 3] = at(dx, dy + -1);
  }
  const am: AngleMap = { diag, start, sx, sy, nb };
  maps.set(key, am);
  return am;
}

/** Reusable scratch buffers (one per thread). */
class Scratch {
  depth = new Int16Array(0);
  px = new Uint32Array(0);
  ensure(n: number): void {
    if (this.depth.length < n) { this.depth = new Int16Array(n).fill(-1); this.px = new Uint32Array(n); }
  }
}
const scratch = new Scratch();

export interface FastStackOpts extends StackOpts {
  /** precomputed occupied columns (from poseInto); otherwise the grid is scanned */
  cols?: Columns;
  /** optional per-pixel z output for the trimmed image (used by the split body to separate layers) */
  wantDepth?: boolean;
}

export interface TrimmedResult extends StackResult {
  /** z of the visible voxel per pixel of `img`, -1 = no voxel (outline or empty); only with wantDepth */
  depth?: Int16Array;
  /** model column of the visible voxel per pixel, -1 = none; only with wantDepth */
  column?: Int32Array;
}

/** Shared core: rasterise into the scratch buffers, return geometry and touched rectangle. */
function raster(m: Vox, angle: number, o: FastStackOpts, wantCol: boolean) {
  const step = o.layerStep ?? 1;
  const am = angleMap(m.w, m.d, angle);
  const diag = am.diag;
  const lift = Math.ceil(m.h * step);
  const H = diag + lift + 4;
  const K = lift + 2; // = cy - diag/2
  const cx = diag / 2, cy = diag / 2 + lift + 2;
  scratch.ensure(diag * H);
  if (wantCol && colScratch.length < diag * H) colScratch = new Int32Array(diag * H);
  const depth = scratch.depth, out = scratch.px;
  const ao = o.ao ?? 0.45;
  const lightA = o.light ?? -2.3;
  const lx = Math.cos(lightA), ly = Math.sin(lightA);
  const cols = o.cols ?? columnsOf(m);
  const data = m.data, wd = m.w * m.d, h = m.h;
  // shading table: [z][code], code 0 = top, 1..9 = side with normal (nx, ny) in -1..1
  const fac = new Float64Array(h * 10);
  for (let z = 0; z < h; z++) {
    const zf = 1 - ao + ao * (h > 1 ? z / (h - 1) : 1);
    fac[z * 10] = zf * 1.08;
    for (let nx = -1; nx <= 1; nx++) for (let ny = -1; ny <= 1; ny++) {
      const dot = nx * lx + ny * ly;
      fac[z * 10 + 1 + (nx + 1) * 3 + (ny + 1)] = zf * (0.74 + 0.16 * dot);
    }
  }
  const off = new Int32Array(h);
  for (let z = 0; z < h; z++) off[z] = Math.round(z * step);
  let x0 = diag, y0 = H, x1 = -1, y1 = -1;
  const { start, sx, sy, nb } = am;
  for (let ci = 0; ci < cols.n; ci++) {
    const mc = cols.list[ci];
    const za = cols.zmin[mc], zb = cols.zmax[mc];
    for (let k = start[mc], ke = start[mc + 1]; k < ke; k++) {
      const px = sx[k], py = sy[k];
      const n0 = nb[k * 4], n1 = nb[k * 4 + 1], n2 = nb[k * 4 + 2], n3 = nb[k * 4 + 3];
      for (let z = za; z <= zb; z++) {
        const v = data[mc + z * wd];
        if (!v) continue;
        const yy = py + K - off[z];
        const i = yy * diag + px;
        if (depth[i] > z) continue;
        depth[i] = z;
        if (wantCol) colScratch[i] = mc;
        if (px < x0) x0 = px; if (px > x1) x1 = px; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy;
        const rgb = v & 0xffffff;
        let f: number;
        if (v & GLOW) { out[i] = rgba(rgb); continue; }
        if (z === h - 1 || !data[mc + (z + 1) * wd]) f = fac[z * 10];
        else {
          const lay = z * wd;
          let nx = 0, ny = 0;
          if (n0 < 0 || !data[n0 + lay]) nx += 1;
          if (n1 < 0 || !data[n1 + lay]) nx -= 1;
          if (n2 < 0 || !data[n2 + lay]) ny += 1;
          if (n3 < 0 || !data[n3 + lay]) ny -= 1;
          f = fac[z * 10 + 1 + (nx + 1) * 3 + (ny + 1)];
        }
        const r = Math.min(255, Math.round(((rgb >> 16) & 255) * f));
        const g = Math.min(255, Math.round(((rgb >> 8) & 255) * f));
        const b = Math.min(255, Math.round((rgb & 255) * f));
        out[i] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
      }
    }
  }
  return { diag, H, cx, cy, x0, y0, x1, y1 };
}
let colScratch = new Int32Array(0);

/** Outline on the scratch image inside the touched rectangle (+1), opaque mask = depth >= 0. Returns grown rect. */
function outlineScratch(diag: number, H: number, r: { x0: number; y0: number; x1: number; y1: number }, rgb: number) {
  const depth = scratch.depth, out = scratch.px;
  const oc = rgba(rgb);
  const xa = Math.max(0, r.x0 - 1), xb = Math.min(diag - 1, r.x1 + 1), ya = Math.max(0, r.y0 - 1), yb = Math.min(H - 1, r.y1 + 1);
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    const i = y * diag + x;
    if (depth[i] >= 0) continue;
    if ((x > 0 && depth[i - 1] >= 0) || (x < diag - 1 && depth[i + 1] >= 0) || (y > 0 && depth[i - diag] >= 0) || (y < H - 1 && depth[i + diag] >= 0)) out[i] = oc;
  }
  return { x0: xa, y0: ya, x1: xb, y1: yb };
}

function clearScratch(diag: number, r: { x0: number; y0: number; x1: number; y1: number }): void {
  const depth = scratch.depth, out = scratch.px;
  for (let y = r.y0; y <= r.y1; y++) { const a = y * diag + r.x0, b = y * diag + r.x1 + 1; depth.fill(-1, a, b); out.fill(0, a, b); }
}

/** Full-size render: image diag x (diag + h + 4), anchor = model centre at z = 0. */
export function renderStack(m: Vox, angle: number, o: FastStackOpts = {}): StackResult {
  const r = raster(m, angle, o, false);
  const img = new Img(r.diag, r.H);
  if (r.x1 < 0) return { img, ax: r.cx, ay: r.cy };
  const rect = o.outline ? outlineScratch(r.diag, r.H, r, o.outline) : r;
  for (let y = rect.y0; y <= rect.y1; y++) img.px.set(scratch.px.subarray(y * r.diag + rect.x0, y * r.diag + rect.x1 + 1), y * r.diag + rect.x0);
  clearScratch(r.diag, rect);
  return { img, ax: r.cx, ay: r.cy };
}

/**
 * Same as renderStack followed by Img.trim(pad): the cropped image and the anchor inside it.
 * This is what the atlas stores, without the full-size intermediate image.
 */
export function renderStackTrimmed(m: Vox, angle: number, o: FastStackOpts = {}, pad = 1): TrimmedResult {
  const r = raster(m, angle, o, !!o.wantDepth);
  if (r.x1 < 0) return { img: new Img(1, 1), ax: r.cx, ay: r.cy };
  const rect = o.outline ? outlineScratch(r.diag, r.H, r, o.outline) : { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 };
  // exact alpha bbox inside rect (identical to Img.trim), then pad
  let bx0 = r.diag, by0 = r.H, bx1 = -1, by1 = -1;
  const out = scratch.px;
  for (let y = rect.y0; y <= rect.y1; y++) for (let x = rect.x0; x <= rect.x1; x++) if (out[y * r.diag + x] >>> 24) {
    if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
  }
  bx0 = Math.max(0, bx0 - pad); by0 = Math.max(0, by0 - pad); bx1 = Math.min(r.diag - 1, bx1 + pad); by1 = Math.min(r.H - 1, by1 + pad);
  const w = bx1 - bx0 + 1, hh = by1 - by0 + 1;
  const img = new Img(w, hh);
  for (let y = by0; y <= by1; y++) {
    // rows outside rect are empty anyway; copy only the part inside rect
    if (y < rect.y0 || y > rect.y1) continue;
    const xa = Math.max(bx0, rect.x0), xb = Math.min(bx1, rect.x1);
    img.px.set(out.subarray(y * r.diag + xa, y * r.diag + xb + 1), (y - by0) * w + (xa - bx0));
  }
  let depthOut: Int16Array | undefined, colOut: Int32Array | undefined;
  if (o.wantDepth) {
    depthOut = new Int16Array(w * hh).fill(-1);
    colOut = new Int32Array(w * hh).fill(-1);
    for (let y = Math.max(by0, rect.y0); y <= Math.min(by1, rect.y1); y++) for (let x = Math.max(bx0, rect.x0); x <= Math.min(bx1, rect.x1); x++) {
      const i = y * r.diag + x;
      const z = scratch.depth[i];
      if (z >= 0) { depthOut[(y - by0) * w + (x - bx0)] = z; colOut[(y - by0) * w + (x - bx0)] = colScratch[i]; }
    }
  }
  clearScratch(r.diag, rect);
  return { img, ax: r.cx - bx0, ay: r.cy - by0, depth: depthOut, column: colOut };
}

/**
 * outline(img, rgb) followed by img.trim(1), without closures or a full-size copy (same pixels as the base code's
 * two calls). Returns the cropped image and the crop offset.
 */
export function outlineTrim(src: Img, rgb: number): { img: Img; ox: number; oy: number } {
  const W = src.w, H = src.h, s = src.px;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s[y * W + x] >>> 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { img: new Img(1, 1), ox: 0, oy: 0 };
  // outline grows the bbox by 1 (clamped), trim adds a 1 px pad (clamped)
  const ox = Math.max(0, x0 - 2), oy = Math.max(0, y0 - 2), ex = Math.min(W - 1, x1 + 2), ey = Math.min(H - 1, y1 + 2);
  const w = ex - ox + 1, h = ey - oy + 1;
  const img = new Img(w, h), d = img.px;
  const oc = rgba(rgb);
  for (let y = oy; y <= ey; y++) for (let x = ox; x <= ex; x++) {
    const i = y * W + x, c = s[i];
    if (c >>> 24) { d[(y - oy) * w + (x - ox)] = c; continue; }
    if ((x > 0 && s[i - 1] >>> 24) || (x < W - 1 && s[i + 1] >>> 24) || (y > 0 && s[i - W] >>> 24) || (y < H - 1 && s[i + W] >>> 24)) d[(y - oy) * w + (x - ox)] = oc;
  }
  return { img, ox, oy };
}

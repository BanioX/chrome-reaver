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
  const soft = (o.soft ?? 0) > 0;
  if (soft && glowS.length < diag * H) glowS = new Uint8Array(diag * H);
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
        if (v & GLOW) { out[i] = rgba(rgb); if (soft) glowS[i] = 1; continue; }
        if (soft) { out[i] = rgba(rgb); glowS[i] = 0; continue; }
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
  if (soft && x1 >= 0) softLight(diag, { x0, y0, x1, y1 }, h, ao, lx, ly, o.soft!);
  return { diag, H, cx, cy, x0, y0, x1, y1 };
}
let colScratch = new Int32Array(0);
let glowS = new Uint8Array(0);

/**
 * Bildprobe: soft light. The scratch holds base colours; per pixel the visible surface point is (x, y + z, z) in
 * screen-aligned model space. Its y and z are blurred over the occupied pixels (box, radius r, twice), the normal
 * comes from the blurred gradients, light = lambert with wrap + ambient + one soft highlight per surface.
 */
function softLight(diag: number, r: { x0: number; y0: number; x1: number; y1: number }, h: number, ao: number, lx: number, ly: number, rad: number): void {
  const depth = scratch.depth, out = scratch.px;
  const w = r.x1 - r.x0 + 1, hh = r.y1 - r.y0 + 1, n = w * hh;
  const m = new Uint8Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
    const z = depth[(y + r.y0) * diag + x + r.x0];
    if (z < 0) continue;
    const i = y * w + x;
    m[i] = 1; Z[i] = z; Y[i] = y + z;
  }
  // box blur of Y and Z over the occupied pixels (sliding sums, O(1) per pixel), twice: close to a gaussian
  const tY = new Float32Array(n), tZ = new Float32Array(n), tc = new Float32Array(n);
  const blur = (): void => {
    for (let y = 0; y < hh; y++) {
      let sy = 0, sz = 0, c = 0;
      const row = y * w;
      for (let x = -rad; x < w; x++) {
        const xa = x + rad, xr = x - rad - 1;
        if (xa < w && m[row + xa]) { sy += Y[row + xa]; sz += Z[row + xa]; c++; }
        if (xr >= 0 && m[row + xr]) { sy -= Y[row + xr]; sz -= Z[row + xr]; c--; }
        if (x >= 0) { tY[row + x] = sy; tZ[row + x] = sz; tc[row + x] = c; }
      }
    }
    for (let x = 0; x < w; x++) {
      let sy = 0, sz = 0, c = 0;
      for (let y = -rad; y < hh; y++) {
        const ya = y + rad, yr = y - rad - 1;
        if (ya < hh) { const j = ya * w + x; sy += tY[j]; sz += tZ[j]; c += tc[j]; }
        if (yr >= 0) { const j = yr * w + x; sy -= tY[j]; sz -= tZ[j]; c -= tc[j]; }
        if (y >= 0) { const i = y * w + x; if (m[i] && c > 0) { Y[i] = sy / c; Z[i] = sz / c; } }
      }
    }
  };
  blur(); blur();
  // light from the upper left of the screen and from above, viewer from the south at 45 degrees
  let Lx = lx * 0.55, Ly = ly * 0.55, Lz = 0.75;
  const ll = Math.hypot(Lx, Ly, Lz); Lx /= ll; Ly /= ll; Lz /= ll;
  let Hx = Lx, Hy = Ly + Math.SQRT1_2, Hz = Lz + Math.SQRT1_2;
  const hl = Math.hypot(Hx, Hy, Hz); Hx /= hl; Hy /= hl; Hz /= hl;
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!m[i]) continue;
    const si = (y + r.y0) * diag + x + r.x0;
    if (glowS[si]) continue;
    // central differences where both neighbours are occupied, else one-sided
    const xl = x > 0 && m[i - 1] ? i - 1 : i, xr = x < w - 1 && m[i + 1] ? i + 1 : i;
    const yu = y > 0 && m[i - w] ? i - w : i, yd = y < hh - 1 && m[i + w] ? i + w : i;
    const sx = xr - xl === 2 ? 0.5 : 1, sy = yd - yu === 2 * w ? 0.5 : 1;
    const dYx = (Y[xr] - Y[xl]) * sx, dZx = (Z[xr] - Z[xl]) * sx, dYy = (Y[yd] - Y[yu]) * sy, dZy = (Z[yd] - Z[yu]) * sy;
    let nx = dYx * dZy - dZx * dYy, ny = -dZy, nz = dYy;
    const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const dot = nx * Lx + ny * Ly + nz * Lz;
    const diff = dot > -0.25 ? (dot + 0.25) / 1.25 : 0;
    let sp = nx * Hx + ny * Hy + nz * Hz;
    if (sp < 0) sp = 0;
    const s2 = sp * sp, s4 = s2 * s2, s8 = s4 * s4, s16 = s8 * s8;
    const spec = s16 * s8 * s4 * 0.55; // sp^28: one clear highlight per surface
    const z = depth[si];
    const zf = 1 - ao + ao * (h > 1 ? z / (h - 1) : 1);
    const f = zf * (0.62 + 0.6 * diff);
    const c = out[si];
    const rr = Math.min(255, Math.round((c & 255) * f + (255 - (c & 255) * f) * spec));
    const gg = Math.min(255, Math.round(((c >>> 8) & 255) * f + (255 - ((c >>> 8) & 255) * f) * spec));
    const bb = Math.min(255, Math.round(((c >>> 16) & 255) * f + (255 - ((c >>> 16) & 255) * f) * spec));
    out[si] = (0xff000000 | (bb << 16) | (gg << 8) | rr) >>> 0;
  }
}

/**
 * Bildprobe: thick ink. Outline of width `t` (disc) around the opaque pixels of a trimmed layer, then trimmed again
 * (pad 1). With `depth`, pixels below z `cut` emit no ink (the hip seam of the split body stays open). With `column`
 * and `crease` > 0, the far side of a depth edge inside the figure is inked too (plate and part lines). Returns the
 * new image and the crop offset relative to the input.
 */
export function inkTrim(src: Img, rgb: number, t: number, depth?: Int16Array, column?: Int32Array, modelW = 0, cut = -1, crease = 0, edge = 0): { img: Img; ox: number; oy: number } {
  const W = src.w, H = src.h, s = src.px;
  const P = t + 1;
  const w = W + 2 * P, h = H + 2 * P;
  const big = new Img(w, h), d = big.px;
  for (let y = 0; y < H; y++) d.set(s.subarray(y * W, (y + 1) * W), (y + P) * w + P);
  const oc = rgba(rgb);
  // opaque mask with a border of P (0 outside), then stamp a disc around every emitting edge pixel
  const a = new Uint8Array(w * h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s[y * W + x] >>> 24) a[(y + P) * w + x + P] = 1;
  const r2 = (t + 0.5) * (t + 0.5);
  const disc: number[] = [];
  for (let dy = -t; dy <= t; dy++) for (let dx = -t; dx <= t; dx++) if (dx * dx + dy * dy <= r2) disc.push(dy * w + dx);
  const cutOn = !!depth && cut >= 0;
  // edge light (Teil 1.3): body pixels within `edge` px of an emitting edge pixel, lifted once
  const lit = edge > 0 ? new Uint8Array(w * h) : null;
  const e2 = (edge - 0.5) * (edge - 0.5);
  const ring: number[] = [];
  if (lit) for (let dy = -edge; dy <= edge; dy++) for (let dx = -edge; dx <= edge; dx++) if (dx * dx + dy * dy <= e2) ring.push(dy * w + dx);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = (y + P) * w + x + P;
    if (!a[j] || (a[j - 1] && a[j + 1] && a[j - w] && a[j + w])) continue;
    if (cutOn) { const z = depth![y * W + x]; if (z >= 0 && z < cut) continue; }
    for (let k = 0; k < disc.length; k++) { const q = j + disc[k]; if (!a[q]) d[q] = oc; }
    if (lit) for (let k = 0; k < ring.length; k++) { const q = j + ring[k]; if (a[q]) lit[q] = 1; }
  }
  if (lit) for (let q = 0; q < lit.length; q++) if (lit[q]) d[q] = edgeLight(d[q]);
  if (crease > 0 && depth && column && modelW > 0) {
    // the pixel lies behind a neighbour whose surface point is far away in the model (another part in front)
    const ct = Math.max(1, Math.round(t / 2));
    const offs = [1, 0, -1, 0, 0, 1, 0, -1, ct, 0, -ct, 0, 0, ct, 0, -ct];
    const c2 = crease * crease;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!(s[i] >>> 24) || depth[i] < 0) continue;
      const ci = column[i], ax = ci % modelW, ay = (ci - ax) / modelW, az = depth[i];
      for (let k = 0; k < offs.length; k += 2) {
        const xx = x + offs[k], yy = y + offs[k + 1];
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx, bz = depth[j];
        // the neighbour is higher (nearer to the viewer) and far away in the model: another part in front
        if (bz <= az || !(s[j] >>> 24)) continue;
        const cj = column[j], bx = cj % modelW, by = (cj - bx) / modelW;
        const dx = bx - ax, dy = by - ay, dz = bz - az;
        if (dx * dx + dy * dy + dz * dz > c2) { d[(y + P) * w + x + P] = oc; break; }
      }
    }
  }
  const tr = big.trim(1);
  return { img: tr.img, ox: tr.ox - P, oy: tr.oy - P };
}

/** light steel of the edge light; how much a dark pixel moves towards it (a light one barely moves) */
const EDGE = { r: 0xd4, g: 0xdb, b: 0xe2, amt: 0.62, dark: 170 } as const;
/** Edge light of one pixel (ABGR): dark surfaces lift towards light steel, light ones stay. */
export function edgeLight(c: number): number {
  const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const k = EDGE.amt * Math.max(0, Math.min(1, 1 - l / EDGE.dark));
  if (k <= 0) return c;
  const m = (v: number, t: number) => Math.round(v + (t - v) * k);
  return ((c & 0xff000000) | (m(b, EDGE.b) << 16) | (m(g, EDGE.g) << 8) | m(r, EDGE.r)) >>> 0;
}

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

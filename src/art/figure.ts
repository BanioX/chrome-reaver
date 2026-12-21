/**
 * Figures from parts with sockets. Same forward kinematics and 2x2x2 supersampling as `pose()` in voxel.ts, plus:
 *  - sockets: a part attaches to a named point of its parent (`socket`) instead of a fixed `at`,
 *  - `rest`: fixed base rotation of a part before its pose joint (weapons along the forearm),
 *  - `draw: false`: the part takes part in the kinematics but is not rasterised (virtual hip, weapon mounts),
 *  - explicit overlap `layer` per part: where voxels overlap, the higher layer wins, glow wins inside a layer,
 *  - the output grid and the occupied-column table are reused between calls (no per-frame allocation of the grid),
 *  - points are exported as `part.socket` in grid coordinates.
 */
import { Vox, rot, mul3, apply3, type M3, type V3, type Pose } from './voxel';
import type { Columns } from './raster';
import { ART_RES } from './hires';

const GLOW = 0x02000000;

export interface FigPart {
  name: string;
  vox: Vox;
  /** rotation centre in own model coordinates */
  pivot: V3;
  parent?: string;
  /** socket name on the parent; resolved to the parent's socket position */
  socket?: string;
  /** explicit attach point in parent coordinates (used when no socket is given) */
  at?: V3;
  /** fixed rotation [yaw, pitch, roll] in degrees applied before the joint */
  rest?: V3;
  /** joint name in Pose.j (default: name) */
  joint?: string;
  /** named points in own model coordinates (attach points for children and exported points) */
  sockets?: Record<string, V3>;
  /** rasterise this part (default true) */
  draw?: boolean;
  /** overlap layer (default 1) */
  layer?: number;
}

export interface FigRig { parts: FigPart[]; size: V3; root: V3; }

export interface Posed {
  vox: Vox;
  cols: Columns;
  /** `part.socket` -> grid coordinates */
  points: Record<string, V3>;
  /** world rotation and pivot position of every part */
  frames: Record<string, { R: M3; T: V3 }>;
}

/** Sparse voxel list of a part model, cached per Vox instance. */
const sparse = new WeakMap<Vox, Int32Array>();
function voxelsOf(v: Vox): Int32Array {
  let s = sparse.get(v);
  if (s) return s;
  let n = 0;
  for (let i = 0; i < v.data.length; i++) if (v.data[i]) n++;
  s = new Int32Array(n * 4);
  n = 0;
  for (let z = 0; z < v.h; z++) for (let y = 0; y < v.d; y++) for (let x = 0; x < v.w; x++) {
    const c = v.data[x + y * v.w + z * v.w * v.d];
    if (!c) continue;
    s[n * 4] = x; s[n * 4 + 1] = y; s[n * 4 + 2] = z; s[n * 4 + 3] = c | 0;
    n++;
  }
  sparse.set(v, s);
  return s;
}

/** Reusable output grid per size. */
interface Target { vox: Vox; prio: Uint8Array; cols: Columns; mark: Uint8Array; }
const targets = new Map<string, Target>();
function targetFor(size: V3): Target {
  const key = size.join('x');
  let t = targets.get(key);
  if (!t) {
    const [W, D, H] = size;
    t = {
      vox: new Vox(W, D, H), prio: new Uint8Array(W * D * H), mark: new Uint8Array(W * D),
      cols: { list: new Int32Array(W * D), n: 0, zmin: new Int16Array(W * D).fill(-1), zmax: new Int16Array(W * D).fill(-1) },
    };
    targets.set(key, t);
  } else {
    // clear only what the previous pose wrote
    const { vox, prio, cols, mark } = t;
    const wd = vox.w * vox.d;
    for (let i = 0; i < cols.n; i++) {
      const c = cols.list[i];
      for (let z = cols.zmin[c]; z <= cols.zmax[c]; z++) { vox.data[c + z * wd] = 0; prio[c + z * wd] = 0; }
      cols.zmin[c] = -1; cols.zmax[c] = -1; mark[c] = 0;
    }
    cols.n = 0;
  }
  return t;
}

const SUB = [0.25, 0.75];

/**
 * Pose a rig into the shared grid of its size. The returned grid is valid until the next poseInto with the same
 * size (render it before posing the next frame).
 */
export function poseInto(rig: FigRig, p: Pose): Posed {
  const t = targetFor(rig.size);
  const out = t.vox, prio = t.prio, cols = t.cols, mark = t.mark;
  const W = out.w, D = out.d, H = out.h, WD = W * D;
  const world = new Map<string, { R: M3; T: V3 }>();
  const byName = new Map(rig.parts.map((q) => [q.name, q]));
  const restM = new Map<string, M3>();
  const solve = (q: FigPart): { R: M3; T: V3 } => {
    const done = world.get(q.name);
    if (done) return done;
    const j = p.j[q.joint ?? q.name] ?? [0, 0, 0];
    let local = rot(j[0], j[1], j[2]);
    if (q.rest) {
      let rm = restM.get(q.name);
      if (!rm) { rm = rot(q.rest[0], q.rest[1], q.rest[2]); restM.set(q.name, rm); }
      local = mul3(rm, local);
    }
    let R: M3, T: V3;
    if (q.parent) {
      const par = byName.get(q.parent);
      if (!par) throw new Error(`part ${q.name}: missing parent ${q.parent}`);
      const pw = solve(par);
      const at = q.socket ? par.sockets?.[q.socket] : q.at;
      if (!at) throw new Error(`part ${q.name}: parent ${q.parent} has no socket ${q.socket}`);
      const atRel: V3 = [at[0] - par.pivot[0], at[1] - par.pivot[1], at[2] - par.pivot[2]];
      const a = apply3(pw.R, atRel);
      T = [pw.T[0] + a[0], pw.T[1] + a[1], pw.T[2] + a[2]];
      R = mul3(pw.R, local);
    } else {
      const lean = p.lean ?? [0, 0, 0];
      R = mul3(rot(lean[0], lean[1], lean[2]), local);
      T = [rig.root[0], rig.root[1], rig.root[2] + (p.lift ?? 0) * ART_RES.k];
    }
    const r = { R, T };
    world.set(q.name, r);
    return r;
  };
  const points: Record<string, V3> = {};
  const frames: Record<string, { R: M3; T: V3 }> = {};
  for (const q of rig.parts) {
    const { R, T } = solve(q);
    frames[q.name] = { R, T };
    for (const [n, pt] of Object.entries(q.sockets ?? {})) {
      const g = apply3(R, [pt[0] - q.pivot[0], pt[1] - q.pivot[1], pt[2] - q.pivot[2]]);
      points[q.name + '.' + n] = [T[0] + g[0], T[1] + g[1], T[2] + g[2]];
    }
    if (q.draw === false) continue;
    const vs = voxelsOf(q.vox);
    const [r0, r1, r2, r3, r4, r5, r6, r7, r8] = R;
    const [p0, p1, p2] = q.pivot;
    const [t0, t1, t2] = T;
    const lay = (q.layer ?? 1) * 2;
    for (let k = 0; k < vs.length; k += 4) {
      const x = vs[k], y = vs[k + 1], z = vs[k + 2], c = vs[k + 3] >>> 0;
      const pri = lay + (c & GLOW ? 1 : 0);
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let e = 0; e < 2; e++) {
        // same expression order as voxel.ts pose(): l = [x + ox - pivot], g = apply3(R, l)
        const l0 = x + SUB[a] - p0, l1 = y + SUB[b] - p1, l2 = z + SUB[e] - p2;
        const gx = Math.floor(t0 + (r0 * l0 + r1 * l1 + r2 * l2));
        const gy = Math.floor(t1 + (r3 * l0 + r4 * l1 + r5 * l2));
        const gz = Math.floor(t2 + (r6 * l0 + r7 * l1 + r8 * l2));
        if (gx < 0 || gy < 0 || gz < 0 || gx >= W || gy >= D || gz >= H) continue;
        const cc = gx + gy * W, i = cc + gz * WD;
        if (pri < prio[i]) continue;
        out.data[i] = c; prio[i] = pri;
        if (!mark[cc]) { mark[cc] = 1; cols.list[cols.n++] = cc; cols.zmin[cc] = gz; cols.zmax[cc] = gz; }
        else { if (gz < cols.zmin[cc]) cols.zmin[cc] = gz; if (gz > cols.zmax[cc]) cols.zmax[cc] = gz; }
      }
    }
  }
  return { vox: out, cols, points, frames };
}

/** Grid point -> pixel offset from the ground anchor, same projection as renderStack / projectPoint. */
export function projectRel(size: V3, angle: number, p: V3, step = 1): [number, number] {
  const dx = p[0] - size[0] / 2, dy = p[1] - size[1] / 2;
  const c = Math.cos(angle), s = Math.sin(angle);
  return [dx * c - dy * s, dx * s + dy * c - p[2] * step];
}

/** Reusable mirror grid per size (Teil 2.2). */
const mirrors = new Map<string, Target>();
/**
 * Mirror a posed figure at the body's middle plane (y = D / 2, the lateral axis): the left hand becomes the right
 * one. Done after posing and before rasterising, so the light keeps its fixed direction (never a flipped image).
 * Only the occupied columns are copied; points and part frames are mirrored too (R -> M R M with M = diag(1, -1, 1)).
 * The returned grid is valid until the next mirror of the same size.
 */
export function mirrorPosed(rig: FigRig, posed: Posed): Posed {
  const key = rig.size.join('x');
  let t = mirrors.get(key);
  const [W, D, H] = rig.size, WD = W * D;
  if (!t) {
    t = { vox: new Vox(W, D, H), prio: new Uint8Array(0), mark: new Uint8Array(0), cols: { list: new Int32Array(WD), n: 0, zmin: new Int16Array(WD).fill(-1), zmax: new Int16Array(WD).fill(-1) } };
    mirrors.set(key, t);
  } else {
    const c = t.cols;
    for (let i = 0; i < c.n; i++) {
      const cc = c.list[i];
      for (let z = c.zmin[cc]; z <= c.zmax[cc]; z++) t.vox.data[cc + z * WD] = 0;
      c.zmin[cc] = -1; c.zmax[cc] = -1;
    }
    c.n = 0;
  }
  const src = posed.vox.data, dst = t.vox.data, sc = posed.cols, dc = t.cols;
  for (let i = 0; i < sc.n; i++) {
    const c = sc.list[i], x = c % W, y = (c - x) / W, m = x + (D - 1 - y) * W;
    for (let z = sc.zmin[c]; z <= sc.zmax[c]; z++) dst[m + z * WD] = src[c + z * WD];
    dc.list[dc.n++] = m; dc.zmin[m] = sc.zmin[c]; dc.zmax[m] = sc.zmax[c];
  }
  const mp = (p: V3): V3 => [p[0], D - p[1], p[2]];
  const points: Record<string, V3> = {};
  for (const n in posed.points) points[n] = mp(posed.points[n]);
  const frames: Record<string, { R: M3; T: V3 }> = {};
  for (const n in posed.frames) {
    const { R, T } = posed.frames[n];
    frames[n] = { R: [R[0], -R[1], R[2], -R[3], R[4], -R[5], R[6], -R[7], R[8]] as M3, T: mp(T) };
  }
  return { vox: t.vox, cols: dc, points, frames };
}

/**
 * Bildprobe, Fassung D (Teil 1.1, nur vom Probe-Skript benutzt): runde Rezepte fuer Kopf, Haende und Waffe und neue
 * Proportionen, im selben Gitter und mit demselben Vertrag wie die Spielrezepte (Voxel, Drehpunkt, Andockpunkte,
 * Ebene). Die Formen sind in Voxeln der heutigen Groesse beschrieben und werden direkt in der Aufloesung k gebaut,
 * damit Kugeln und Kanten wirklich rund werden. Die Faust gehoert zum Waffenbild (sie umschliesst den Griff).
 */
import { Vox, type V3 } from '../voxel';
import { paint } from './style';
import { scalePiece } from '../hires';
import { LAYER, type Piece, type PartStyle, type Side } from './types';

/** Neue Proportionen (zusaetzlich zu k): Kopf gross (Rezept), Glieder kraeftig und kurz, Gesamthoehe wie heute. */
export const ROUND_PROP: Record<string, V3> = {
  pelvis: [1.15, 1.2, 1], leg: [1.3, 1.3, 0.84], torso: [1.08, 1.12, 0.95], arm: [1.35, 1.35, 0.9], armUpper: [1.35, 1.35, 0.9], back: [1, 1, 1],
};

/** hand-held weapons without their own round recipe (forearm mounts replace the hand, they have no grip fist) */
const HAND_HELD = new Set(['hammer']);

type Fill = number | ((x: number, y: number, z: number) => number);

/** A grid of w x d x h voxels of today's size, built at resolution k (shapes in today's voxel units). */
class U {
  readonly v: Vox;
  constructor(w: number, d: number, h: number, readonly k: number) { this.v = new Vox(Math.ceil(w * k), Math.ceil(d * k), Math.ceil(h * k)); }
  /** ellipsoid; the fill gets the position in today's units */
  ell(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, c: Fill, only?: (x: number, y: number, z: number) => boolean): this {
    const k = this.k, v = this.v;
    for (let z = Math.floor((cz - rz) * k); z <= Math.ceil((cz + rz) * k); z++) for (let y = Math.floor((cy - ry) * k); y <= Math.ceil((cy + ry) * k); y++) for (let x = Math.floor((cx - rx) * k); x <= Math.ceil((cx + rx) * k); x++) {
      const ux = (x + 0.5) / k, uy = (y + 0.5) / k, uz = (z + 0.5) / k;
      const dx = (ux - cx) / rx, dy = (uy - cy) / ry, dz = (uz - cz) / rz;
      if (dx * dx + dy * dy + dz * dz > 1 || (only && !only(ux, uy, uz))) continue;
      const col = typeof c === 'number' ? c : c(ux, uy, uz);
      if (col >= 0) v.set(x, y, z, col);
    }
    return this;
  }
  /** recolour existing voxels where the test holds */
  paint(test: (x: number, y: number, z: number) => boolean, c: Fill): this {
    const k = this.k, v = this.v;
    for (let z = 0; z < v.h; z++) for (let y = 0; y < v.d; y++) for (let x = 0; x < v.w; x++) {
      if (!v.get(x, y, z)) continue;
      const ux = (x + 0.5) / k, uy = (y + 0.5) / k, uz = (z + 0.5) / k;
      if (!test(ux, uy, uz)) continue;
      const col = typeof c === 'number' ? c : c(ux, uy, uz);
      if (col >= 0) v.set(x, y, z, col);
    }
    return this;
  }
  piece(pivot: V3, sockets: Record<string, V3>, layer: number): Piece {
    const k = this.k, s: Record<string, V3> = {};
    for (const [n, p] of Object.entries(sockets)) s[n] = [p[0] * k, p[1] * k, p[2] * k];
    return { vox: this.v, pivot: [pivot[0] * k, pivot[1] * k, pivot[2] * k], sockets: s, layer };
  }
}

function head(s: PartStyle, k: number): Piece {
  const p = paint(s), { pal, C, G } = p;
  const iron = s.maker !== 'nivex';
  const u = new U(8, 8, 9.4, k);
  u.ell(4, 4, 1, 1.5, 1.5, 1.2, C(pal.joint)); // neck
  u.ell(4, 4, 5.1, 3.7, 3.6, 3.9, (_x, _y, z) => C(z >= 4.4 ? pal.base : pal.baseD)); // round helmet
  if (iron) {
    u.paint((x, _y, z) => x > 6.1 && z > 2.6 && z < 6.2, C(pal.dark)); // face plate
    u.paint((x, y, z) => x > 6.4 && z > 4.0 && z < 4.9 && Math.abs(y - 4) < 2.4, G(pal.eye)); // visor slit
    u.paint((_x, y, z) => z > 8.2 && Math.abs(y - 4) < 0.55, p.trim(pal.baseL)); // crest (no orange on Null: orange reads hostile)
    u.ell(4.2, 0.7, 4.6, 1.0, 0.6, 1.0, C(pal.joint)).ell(4.2, 7.3, 4.6, 1.0, 0.6, 1.0, C(pal.joint)); // ear bolts
  } else {
    u.paint((x, _y, z) => x > 5.2 && z > 3.5 && z < 5.4, G(pal.eye)); // wrap-around visor
    u.paint((x, y, z) => z > 8.3 && Math.abs(y - 4) < 0.5 && x < 6, p.trim(pal.baseL)); // crest
  }
  return u.piece([4, 4, 0], { center: [4, 4, 5], eye: [7.7, 4, 4.5] }, LAYER.head);
}

/** A scaled piece moved into a grid with `pad` voxels of room on every side (and below). */
function padded(sc: Piece, pad: number): { v: Vox; mv: (q: V3) => V3; sockets: Record<string, V3> } {
  const v = new Vox(sc.vox.w + 2 * pad, sc.vox.d + 2 * pad, sc.vox.h + pad);
  for (let z = 0; z < sc.vox.h; z++) for (let y = 0; y < sc.vox.d; y++) for (let x = 0; x < sc.vox.w; x++) {
    const c = sc.vox.get(x, y, z); if (c) v.set(x + pad, y + pad, z + pad, c);
  }
  const mv = (q: V3): V3 => [q[0] + pad, q[1] + pad, q[2] + pad];
  const sockets: Record<string, V3> = {};
  for (const [n, q] of Object.entries(sc.sockets)) sockets[n] = mv(q);
  return { v, mv, sockets };
}

/**
 * Leg of today's recipe, shorter and stronger (ROUND_PROP.leg), standing in a big round boot (Teil 1.2: grosse
 * Fuesse). The boot reaches forward past the shin; the sole is dark, the cap in the leg's colour.
 */
function leg(s: PartStyle, k: number, base: Piece): Piece {
  const p = paint(s), { pal, C } = p;
  const f = ROUND_PROP.leg;
  const sc = scalePiece(base, [k * f[0], k * f[1], k * f[2]], true);
  const pad = Math.ceil(1.6 * k);
  const { v, mv, sockets } = padded(sc, pad);
  // the boot stands on the ground (z = pad is today's sole), centred under the pivot, toe forward
  const pv = mv(sc.pivot);
  const cx = pv[0] + 0.9 * k, cy = pv[1], cz = pad + 0.95 * k;
  const cap = s.maker === 'nivex' ? pal.base : s.maker === 'frame' ? pal.baseD : pal.baseD;
  v.ell(cx, cy, cz, 2.8 * k, 1.85 * k, 1.35 * k, (_x, _y, z) => C(z < cz - 0.35 * k ? pal.dark : cap));
  // drop the padding below the sole again: the grid's bottom stays the ground
  const out = new Vox(v.w, v.d, v.h - pad);
  for (let z = pad; z < v.h; z++) for (let y = 0; y < v.d; y++) for (let x = 0; x < v.w; x++) { const c = v.get(x, y, z); if (c) out.set(x, y, z - pad, c); }
  const up = (q: V3): V3 => [q[0], q[1], q[2] - pad];
  const so: Record<string, V3> = {};
  for (const [n, q] of Object.entries(sockets)) so[n] = up(q);
  return { vox: out, pivot: up(pv), sockets: so, layer: base.layer };
}

/** Any hand-held weapon without its own round recipe: today's shape at k, the fist closed around the grip. */
function gripped(s: PartStyle, k: number, base: Piece): Piece {
  const sc = scalePiece(base, [k, k, k], true);
  const g = sc.sockets.grip;
  if (!g) return sc;
  const pad = Math.ceil(1.6 * k);
  const { v, mv, sockets } = padded(sc, pad);
  const { pal, C } = paint(s);
  const c = mv(g), r = 1.45 * k;
  v.ell(c[0], c[1], c[2], r, r * 1.05, r, (_x, _y, z) => C(z > c[2] + 0.3 * k ? pal.baseD : pal.joint));
  return { vox: v, pivot: mv(sc.pivot), sockets, layer: base.layer };
}

/** Arm of today's recipe, new proportions, the one-voxel hand replaced by a round fist (always visible). */
function arm(s: PartStyle, k: number, base: Piece): Piece {
  const p = paint(s), { pal, C } = p;
  const f = ROUND_PROP.arm;
  const cut = new Vox(base.vox.w, base.vox.d, base.vox.h);
  cut.data.set(base.vox.data);
  cut.data.fill(0, 0, base.vox.w * base.vox.d); // the old hand (z = 0)
  const sc = scalePiece({ ...base, vox: cut }, [k * f[0], k * f[1], k * f[2]], true);
  // room for the fist below and around the forearm
  const pad = Math.ceil(1.1 * k);
  const v = new Vox(sc.vox.w + 2 * pad, sc.vox.d + 2 * pad, sc.vox.h + pad);
  for (let z = 0; z < sc.vox.h; z++) for (let y = 0; y < sc.vox.d; y++) for (let x = 0; x < sc.vox.w; x++) {
    const c = sc.vox.get(x, y, z); if (c) v.set(x + pad, y + pad, z + pad, c);
  }
  const mv = (q: V3): V3 => [q[0] + pad, q[1] + pad, q[2] + pad];
  const sockets: Record<string, V3> = {};
  for (const [n, q] of Object.entries(sc.sockets)) sockets[n] = mv(q);
  const h = sockets.hand ?? mv([sc.vox.w / 2, sc.vox.d / 2, 0]);
  const rx = 1.25 * k, rz = 1.15 * k;
  v.ell(h[0], h[1], h[2] + 0.2 * k, rx, rx, rz, (_x, _y, z) => C(z < h[2] ? pal.joint : pal.baseD));
  return { vox: v, pivot: mv(sc.pivot), sockets, layer: base.layer };
}

/** Glove of the fist that closes around a weapon grip. */
function fist(u: U, s: PartStyle, c: V3, r = 1.45): void {
  const { pal, C } = paint(s);
  u.ell(c[0], c[1], c[2], r, r * 1.05, r, (_x, _y, z) => C(z > c[2] + 0.3 ? pal.baseD : pal.joint));
}

function blade(s: PartStyle, k: number): Piece {
  const p = paint(s), { pal, C } = p;
  const iron = s.maker !== 'nivex';
  const u = new U(27, 4.4, 5, k);
  const g: V3 = [2.2, 2.2, 2.2];
  u.ell(2.6, 2.2, 2.2, 2.6, 0.7, 0.7, C(pal.dark)); // hilt
  u.ell(0.5, 2.2, 2.2, 0.6, 0.8, 0.8, C(pal.baseL)); // pommel
  u.ell(5.1, 2.2, 2.3, 0.75, 2.0, 1.2, C(iron ? pal.baseD : pal.base)); // guard
  // blade: flat, slightly widening, then a long point; glowing edge, bright core
  for (let i = 0; i <= 38; i++) {
    const x = 6 + i * 0.5, t = i / 38;
    const half = t < 0.8 ? 1.05 + t * 0.25 : 1.25 * (1 - (t - 0.8) / 0.2) + 0.15;
    u.ell(x, 2.2, 2.4, 0.4, 0.42, half, (_x, _y, z) => (Math.abs(z - 2.4) < half * 0.45 ? p.energyCore() : p.energy()));
  }
  if (iron) u.paint((x, _y, z) => x > 6 && x < 22 && z > 3.1, C(pal.dark)); // dark spine of the iron blade
  fist(u, s, g);
  return u.piece(g, { grip: g, tip: [25.5, 2.2, 2.4] }, LAYER.weapon);
}

function pulse(s: PartStyle, k: number): Piece {
  const p = paint(s), { pal, C } = p;
  const u = new U(16, 4.4, 7, k);
  const g: V3 = [3.8, 2.2, 2.0];
  u.ell(3.8, 2.2, 2.3, 0.8, 0.75, 1.6, C(pal.dark)); // grip
  u.ell(6.8, 2.2, 4.4, 4.6, 1.55, 1.5, (_x, _y, z) => C(z > 4.9 ? pal.baseL : pal.base)); // round body
  u.paint((x, y) => x > 4.8 && x < 9 && Math.abs(y - 2.2) > 1.05 && Math.round(x * 1.5) % 2 === 0, p.energy()); // coils
  u.ell(12.6, 2.2, 4.5, 2.4, 0.75, 0.75, C(pal.dark)); // barrel
  u.ell(14.9, 2.2, 4.5, 0.4, 0.6, 0.6, p.energyCore()); // muzzle
  u.paint((x, _y, z) => x > 9.6 && x < 10.6 && z < 4, p.trim(pal.accent));
  fist(u, s, g);
  return u.piece(g, { grip: g, muzzle: [15.4, 2.2, 4.5] }, LAYER.weapon);
}

/** Recipe hook for ART_RES.recipe (Fassung D). */
export function roundRecipe(model: string, name: string, s: PartStyle, _side: Side, k: number, base: () => Piece): Piece | null {
  if (name === 'head') return head(s, k);
  if (name === 'arm') return arm(s, k, base());
  if (model === 'blade') return blade(s, k);
  if (model === 'pulse') return pulse(s, k);
  if (name === 'leg') return leg(s, k, base());
  if (name === 'weapon' && HAND_HELD.has(model)) return gripped(s, k, base());
  return null;
}

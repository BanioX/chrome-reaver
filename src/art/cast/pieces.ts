/**
 * Extra pieces of KILN units that are not items: the guard's front shield, the kamikaze charge, torn stumps.
 * Axes as the part registry: x = forward, y = right, z = up.
 */
import { Vox, col, glow, type V3 } from '../voxel';
import { P } from '../palette';
import { paint, OFF } from '../parts/style';
import { LAYER, type Piece, type PartStyle } from '../parts/types';
import { ART_RES, scalePiece } from '../hires';

const cache = new Map<string, Piece>();
/** Built once per setting; at k > 1 (Teil 1.3, Fassung D2) the piece is upscaled like every registry part. */
const once = (k: string, f: () => Piece): Piece => {
  const key = k + ART_RES.tag;
  let p = cache.get(key);
  if (!p) {
    p = f();
    if (ART_RES.k !== 1 || ART_RES.smooth) p = scalePiece(p, [ART_RES.k, ART_RES.k, ART_RES.k], ART_RES.smooth);
    cache.set(key, p);
  }
  return p;
};

/** Front shield (held at the left hand): a tall slab with a furnace slit, maker-styled face. */
export function shieldPiece(s: PartStyle): Piece {
  return once(`shield/${s.maker}/${s.off ? 1 : 0}`, () => {
    const k = paint(s);
    const { pal, C } = k;
    const iron = s.maker !== 'nivex';
    const v = new Vox(3, 15, 17);
    v.box(0, 1, 0, 1, 13, 16, k.worn(iron ? pal.base : pal.baseD, 61, iron ? 0.2 : 0.02));
    v.box(0, 0, 2, 1, 0, 14, C(pal.dark)).box(0, 14, 2, 1, 14, 14, C(pal.dark));
    v.box(2, 2, 1, 2, 12, 15, C(iron ? pal.baseL : pal.base)); // face
    // warning chevrons low on the face, a vision slit high
    for (let z = 2; z <= 5; z++) for (let y = 2; y <= 12; y++) if (((y + z) >> 1) % 2 === 0) v.set(2, y, z, col(iron ? P.hazard : pal.accent));
    v.box(2, 4, 12, 2, 10, 12, s.off ? col(OFF) : glow(P.hostile));
    v.box(2, 7, 7, 2, 7, 9, col(pal.dark)); // boss
    v.box(0, 6, 6, 0, 8, 9, col(pal.joint)); // handle
    return { vox: v, pivot: [-1.5, 7.5, 7], sockets: { center: [2, 7.5, 9] }, layer: LAYER.weapon };
  });
}

/** Kamikaze charge on the back socket: a fat canister with hazard bands, wires and a lamp on top (blinks). */
export function chargePiece(s: PartStyle): Piece {
  return once(`charge/${s.off ? 1 : 0}`, () => {
    const v = new Vox(9, 9, 12);
    v.cyl(4, 4.5, 4.2, 0, 8, (_x, _y, z) => col(z === 2 || z === 6 ? P.hazard : z % 4 === 0 ? P.graph2 : P.graph3));
    v.cyl(4, 4.5, 2, 9, 9, col(P.graph1));
    v.box(3, 3, 10, 5, 5, 11, s.off ? col(OFF) : glow(P.red)); // lamp
    v.box(8, 3, 3, 8, 6, 5, s.off ? col(OFF) : glow(P.hostile)); // timer window
    v.line(8, 1, 7, 8, 1, 1, col(P.hostileD)).line(8, 8, 7, 8, 8, 1, col(P.graph4)); // wires
    return { vox: v, pivot: [8.5, 4.5, 4], sockets: { lamp: [4, 4, 12] }, layer: LAYER.back };
  });
}

/** Torn joint: a dark socket ring with glowing cable ends. */
export function stumpPiece(off = false): Piece {
  return once(`stump/${off ? 1 : 0}`, () => {
    const v = new Vox(3, 3, 3);
    v.box(0, 0, 1, 2, 2, 2, col(P.graph1));
    v.set(1, 1, 0, off ? col(OFF) : glow(P.molten)).set(0, 1, 0, off ? col(OFF) : glow(P.hostile)).set(2, 0, 0, col(P.hostileD));
    return { vox: v, pivot: [1.5, 1.5, 2.5], sockets: {}, layer: LAYER.arm };
  });
}

export const centre = (v: Vox): V3 => [v.w / 2, v.d / 2, v.h / 2];

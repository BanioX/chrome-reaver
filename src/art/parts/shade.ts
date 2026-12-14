/**
 * Frame "shade" (Schemen): the bare skeleton and skin that shows where no part is equipped. Slim android prototype:
 * chrome skull with one coolant visor line, open joints, mismatched plates (chrome on one side, primer on the other),
 * coolant running in the open spine. Same pivots and socket layout as the maker parts, so any part fits on it.
 */
import { Vox } from '../voxel';
import { P } from '../palette';
import { cutBelow, mirrored, mirrorSockets, paint } from './style';
import { LAYER, type Piece, type PartStyle, type Side } from './types';

export function shadePiece(piece: string, s: PartStyle, side: Side): Piece {
  const k = paint({ ...s, maker: 'frame' });
  const { pal, C, G } = k;
  /** chrome on the right side, primer on the left (the plates do not match) */
  const plate = (rgbR: number, rgbL: number) => (_x: number, y: number, _z: number, d = 0) => C(y >= d ? rgbR : rgbL);
  const sideOf = (p: Piece): Piece => (side === 'L' ? { ...p, vox: mirrored(p.vox), pivot: [p.pivot[0], p.vox.d - p.pivot[1], p.pivot[2]], sockets: mirrorSockets(p.sockets, p.vox.d) } : p);
  switch (piece) {
    case 'pelvis': {
      const v = new Vox(5, 8, 3);
      v.box(1, 1, 0, 3, 6, 2, C(pal.joint));
      v.box(1, 0, 1, 3, 1, 2, C(pal.base)).box(1, 6, 1, 3, 7, 2, C(pal.accent));
      v.box(4, 3, 1, 4, 4, 1, G(pal.light));
      return { vox: v, pivot: [2.5, 4, 1.5], sockets: { hipL: [2.5, 2, 0.5], hipR: [2.5, 6, 0.5], waist: [2.5, 4, 3] }, layer: LAYER.pelvis };
    }
    case 'leg': {
      const v = new Vox(3, 3, 12);
      v.box(1, 1, 7, 1, 1, 11, C(pal.joint)); // bare strut
      v.box(0, 0, 8, 2, 2, 10, C(side === 'R' ? pal.base : pal.accent)); // thigh plate
      v.box(0, 0, 6, 2, 2, 6, C(pal.dark)); // knee joint
      v.box(1, 1, 1, 1, 1, 5, C(pal.joint));
      v.box(2, 0, 2, 2, 2, 4, C(side === 'R' ? pal.baseD : pal.accent)); // shin plate
      v.box(0, 0, 0, 2, 2, 0, C(pal.dark));
      return sideOf({ vox: v, pivot: [1.5, 1.5, 12], sockets: {}, layer: LAYER.leg });
    }
    case 'torso': {
      const v = new Vox(5, 9, 12);
      v.box(1, 3, 0, 2, 5, 3, C(pal.joint)); // open waist
      v.box(0, 4, 1, 0, 4, 9, G(P.cyanD)); // coolant spine (back)
      v.box(1, 1, 4, 4, 7, 10, (x, y, z) => plate(pal.base, pal.accent)(x, y, z, 4.5));
      v.box(4, 2, 5, 4, 3, 6, G(pal.light)); // chest core
      v.box(1, 0, 9, 3, 8, 10, C(pal.baseD)); // collar bar
      return {
        vox: v, pivot: [2.5, 4.5, 2], layer: LAYER.torso,
        sockets: { waist: [2.5, 4.5, 2], neck: [2.5, 4.5, 11], shoulderL: [2.5, -0.4, 9.5], shoulderR: [2.5, 9.4, 9.5], back: [0.5, 4.5, 7] },
      };
    }
    case 'head': {
      const v = new Vox(6, 6, 7);
      v.box(2, 2, 0, 3, 3, 1, C(pal.joint)); // neck
      v.ell(3, 3, 4, 2.6, 2.5, 2.8, C(pal.base)); // chrome skull
      v.box(5, 1, 4, 5, 4, 4, (x, y, z) => (v.get(x, y, z) ? G(pal.eye) : -1)); // visor line
      v.box(2, 0, 3, 3, 0, 5, C(pal.accent)); // primer patch
      return { vox: v, pivot: [3, 3, 0], sockets: { center: [3, 3, 4], eye: [6, 3, 4] }, layer: LAYER.head };
    }
    case 'arm':
    case 'armUpper': {
      const v = new Vox(3, 3, 11);
      v.box(0, 0, 8, 2, 2, 10, C(side === 'R' ? pal.base : pal.accent)); // shoulder plate
      v.box(1, 1, 5, 1, 1, 8, C(pal.joint)); // bare upper arm
      v.box(1, 1, 5, 1, 1, 5, C(pal.dark));
      v.box(0, 0, 1, 2, 2, 4, C(side === 'R' ? pal.baseD : pal.accent)); // forearm
      v.box(1, 1, 0, 1, 1, 0, C(pal.dark));
      const sockets = { hand: [1.5, 1.5, 0.3] as [number, number, number], elbow: [1.5, 1.5, 5] as [number, number, number] };
      return sideOf({ vox: piece === 'arm' ? v : cutBelow(v, 5), pivot: [1.5, 1.5, 9.5], sockets, layer: LAYER.arm });
    }
    case 'back': {
      const v = new Vox(2, 5, 6);
      v.box(0, 1, 0, 1, 3, 5, C(pal.joint)); // coolant pump
      v.box(0, 2, 1, 0, 2, 4, G(P.cyan));
      return { vox: v, pivot: [2, 2.5, 3], sockets: {}, layer: LAYER.back };
    }
  }
  throw new Error(`shade: unknown piece ${piece}`);
}

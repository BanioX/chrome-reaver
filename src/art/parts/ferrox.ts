/**
 * Maker "ferrox": heavy riveted industrial iron. Boxy, wide plates, rivets, rust speckles, off-white stencil bands,
 * slit visor, square pauldrons, twin exhaust stacks on the back. Silhouette: broad and angular.
 * Pieces for the frame "shade" (legs 12 high).
 */
import { Vox } from '../voxel';
import { cutBelow, mirrored, mirrorSockets, paint } from './style';
import { LAYER, type Piece, type PartStyle, type Side } from './types';
import { ART_RES } from '../hires';

const RIVET = 0xb0b5bb;

export function ferroxPiece(piece: string, s: PartStyle, side: Side): Piece {
  const k = paint(s);
  const { pal, C, G } = k;
  const sideOf = (p: Piece): Piece => (side === 'L' ? { ...p, vox: mirrored(p.vox), pivot: [p.pivot[0], p.vox.d - p.pivot[1], p.pivot[2]], sockets: mirrorSockets(p.sockets, p.vox.d) } : p);
  switch (piece) {
    case 'pelvis': {
      const v = new Vox(6, 10, 4);
      v.box(0, 0, 0, 5, 9, 2, k.worn(pal.base, 11));
      v.box(0, 0, 3, 5, 9, 3, C(pal.baseD));
      v.box(5, 3, 0, 5, 6, 2, C(pal.stencil)); // belt plate
      v.box(5, 4, 1, 5, 5, 1, C(pal.dark));
      v.set(5, 1, 1, C(RIVET)).set(5, 8, 1, C(RIVET));
      v.box(5, 0, 3, 5, 9, 3, k.trim(pal.baseL));
      v.box(0, 0, 0, 0, 9, 0, 0);
      return { vox: v, pivot: [3, 5, 1.5], sockets: { hipL: [3, 2.2, 0.5], hipR: [3, 7.8, 0.5], waist: [3, 5, 4] }, layer: LAYER.pelvis };
    }
    case 'leg': {
      const v = new Vox(6, 5, 12);
      v.box(0, 0, 7, 4, 4, 11, k.worn(pal.base, 12)); // thigh block
      v.box(0, 0, 11, 4, 4, 11, C(pal.baseD));
      v.box(0, 4, 8, 3, 4, 10, C(pal.stencil)); // outer stencil plate
      v.box(1, 1, 2, 4, 3, 6, k.worn(pal.base, 13)); // shin
      v.box(4, 0, 4, 5, 4, 7, C(pal.baseL)); // knee guard
      v.box(5, 1, 5, 5, 3, 6, k.trim(pal.stencil));
      v.box(0, 0, 0, 5, 4, 1, C(pal.dark)); // heavy boot
      v.box(5, 0, 1, 5, 4, 1, C(pal.baseD));
      v.box(2, 1, 2, 3, 3, 2, C(pal.joint));
      v.set(0, 2, 9, C(RIVET)).set(4, 2, 2, C(RIVET));
      return sideOf({ vox: v, pivot: [2.5, 2.5, 12], sockets: {}, layer: LAYER.leg });
    }
    case 'torso': {
      const v = new Vox(8, 13, 12);
      v.cyl(4, 6.5, 2.8, 0, 2, (_x, _y, z) => C(z === 1 ? pal.dark : pal.joint)); // waist band (overlaps pelvis)
      v.box(0, 1, 3, 7, 11, 9, k.worn(pal.base, 21)); // chest block
      v.box(0, 0, 6, 7, 12, 10, k.worn(pal.base, 22)); // wide shoulders
      v.box(0, 0, 10, 7, 12, 10, C(pal.baseL));
      v.box(7, 2, 4, 7, 4, 9, C(pal.stencil)); // stencil band
      v.box(7, 2, 6, 7, 4, 6, C(pal.dark));
      for (const [y, z] of [[6, 4], [10, 4], [1, 8], [11, 8]]) v.set(7, y, z, C(RIVET));
      v.set(7, 8, 7, G(pal.light)); // chest lamp
      v.box(7, 5, 9, 7, 10, 10, k.trim(pal.baseL)); // trim plate
      v.set(7, 0, 10, 0).set(7, 12, 10, 0).set(0, 0, 10, 0).set(0, 12, 10, 0);
      v.box(2, 4, 11, 6, 8, 11, C(pal.baseD)); // collar
      v.box(0, 3, 4, 0, 9, 8, C(pal.baseD)); // back plate
      return {
        vox: v, pivot: [4, 6.5, 2], layer: LAYER.torso,
        sockets: { waist: [4, 6.5, 2], neck: [4, 6.5, 11.6], shoulderL: [4, -1.2, 9.5], shoulderR: [4, 14.2, 9.5], back: [0, 6.5, 7] },
      };
    }
    case 'head': {
      const v = new Vox(7, 7, 7);
      v.box(0, 0, 0, 6, 6, 5, k.worn(pal.base, 31, 0.1));
      v.box(1, 1, 6, 5, 5, 6, C(pal.baseL));
      v.box(6, 0, 2, 6, 6, 4, C(pal.dark)); // visor frame
      v.box(6, 1, 3, 6, 5, 3, G(pal.eye)); // slit
      v.box(6, 2, 0, 6, 4, 1, (_x, y, z) => C((y + z) % 2 ? pal.dark : pal.baseD)); // chin grille
      v.set(3, 0, 4, C(RIVET)).set(3, 6, 4, C(RIVET));
      v.box(0, 3, 6, 5, 3, 6, k.trim(pal.stencil)); // ridge
      v.box(0, 0, 0, 0, 6, 1, C(pal.baseD));
      return { vox: v, pivot: [3.5, 3.5, 0], sockets: { center: [3.5, 3.5, 3.5], eye: [7, 3.5, 3] }, layer: LAYER.head };
    }
    case 'arm':
    case 'armUpper': {
      const v = new Vox(5, 5, 12);
      v.box(0, 0, 8, 4, 4, 10, k.worn(pal.base, 41)); // square pauldron
      v.box(0, 0, 11, 4, 4, 11, C(pal.baseL));
      v.box(0, 4, 8, 4, 4, 10, C(pal.stencil)); // outer stencil
      v.box(0, 4, 8, 4, 4, 8, k.trim(pal.stencil));
      v.set(2, 4, 10, C(RIVET));
      v.box(1, 1, 5, 3, 3, 7, C(pal.joint)); // upper arm
      v.box(2, 2, 5, 2, 2, 5, C(pal.dark)); // elbow
      v.box(0, 0, 1, 4, 4, 4, k.worn(pal.base, 42)); // forearm block
      v.box(0, 0, 4, 4, 4, 4, C(pal.baseD));
      v.box(4, 1, 2, 4, 3, 3, C(pal.stencil));
      v.box(1, 1, 0, 3, 3, 0, C(pal.dark)); // fist
      const sockets = { hand: [2.5, 2.5, 0.3] as [number, number, number], elbow: [2.5, 2.5, 5] as [number, number, number] };
      return sideOf({ vox: piece === 'arm' ? v : cutBelow(v, 5), pivot: [2.5, 2.5, 9.5], sockets, layer: LAYER.arm });
    }
    case 'back': {
      const v = new Vox(5, 11, 11);
      v.box(1, 1, 0, 4, 9, 6, k.worn(pal.base, 51)); // tank
      v.box(1, 1, 6, 4, 9, 6, C(pal.baseL));
      // round look (Teil 1.3, E-073): the team light glows in the stack mouths and the back plate, so a figure in iron
      // shows whom it belongs to from behind as well (Null cyan, KILN furnace orange)
      const lit = !!ART_RES.round;
      v.cyl(1.5, 2.5, 1.2, 4, 10, (_x, _y, z) => (z === 10 ? (lit ? k.team() : C(pal.dark)) : C(pal.baseD))); // exhaust stacks
      v.cyl(1.5, 8.5, 1.2, 4, 10, (_x, _y, z) => (z === 10 ? (lit ? k.team() : C(pal.dark)) : C(pal.baseD)));
      v.box(0, 4, 2, 0, 6, 3, lit ? k.team() : C(pal.stencil)); // stencil plate (round: team light)
      v.box(1, 1, 4, 1, 9, 4, k.trim(pal.dark));
      return { vox: v, pivot: [5, 5.5, 4], sockets: {}, layer: LAYER.back };
    }
  }
  throw new Error(`ferrox: unknown piece ${piece}`);
}

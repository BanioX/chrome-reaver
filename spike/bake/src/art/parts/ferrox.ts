/**
 * Maker "ferrox" (working name): heavy riveted industrial iron. Boxy plates, rivets, rust, off-white stencil bands,
 * slit visor, warm lamps. Pieces for the frame "shade" (slim android skeleton, legs 12 high).
 */
import { Vox } from '../voxel';
import { mirrored, paint } from './style';
import type { Piece, PartStyle, Side } from './types';

const RIVET = 0xa3a9b0;

export function ferroxPiece(piece: string, s: PartStyle, side: Side): Piece {
  const k = paint(s);
  const { pal, C, G } = k;
  switch (piece) {
    case 'pelvis': {
      const v = new Vox(6, 9, 4);
      v.box(0, 0, 0, 5, 8, 2, k.worn(pal.base, 11));
      v.box(0, 0, 3, 5, 8, 3, C(pal.baseL));
      v.box(5, 3, 1, 5, 5, 2, C(pal.stencil)); // belt plate
      v.set(5, 1, 2, C(RIVET)).set(5, 7, 2, C(RIVET));
      v.box(5, 0, 3, 5, 8, 3, k.trim(pal.baseL));
      v.box(0, 0, 0, 0, 8, 0, 0); // bevel back bottom
      return { vox: v, pivot: [3, 4.5, 1.5], sockets: { hipL: [3, 2, 0.5], hipR: [3, 7, 0.5], waist: [3, 4.5, 4] } };
    }
    case 'leg': {
      const v = new Vox(5, 4, 12);
      v.box(0, 0, 7, 3, 3, 11, k.worn(pal.base, 12)); // thigh
      v.box(0, 0, 11, 3, 3, 11, C(pal.baseD)); // hip joint ring
      v.box(1, 0, 2, 3, 3, 6, k.worn(pal.base, 13)); // shin
      v.box(3, 0, 5, 4, 3, 7, C(pal.stencil)); // knee plate
      v.set(4, 0, 7, 0).set(4, 3, 7, 0);
      v.box(4, 1, 7, 4, 2, 7, k.trim(pal.stencil));
      v.box(0, 0, 0, 4, 3, 1, C(pal.dark)); // boot
      v.box(4, 0, 1, 4, 3, 1, C(pal.baseD));
      v.box(1, 1, 2, 2, 2, 2, C(pal.joint)); // ankle
      v.set(0, 1, 9, C(RIVET)).set(0, 2, 9, C(RIVET));
      return { vox: side === 'L' ? mirrored(v) : v, pivot: [2, 2, 12], sockets: {} };
    }
    case 'torso': {
      const v = new Vox(7, 11, 12);
      v.cyl(3.5, 5.5, 2.7, 0, 2, (_x, _y, z) => C(z === 1 ? pal.dark : pal.joint)); // waist band (overlap with pelvis)
      v.box(0, 0, 3, 6, 10, 10, k.worn(pal.base, 21));
      v.box(0, 0, 10, 6, 10, 10, C(pal.baseL));
      v.box(6, 1, 4, 6, 2, 9, C(pal.stencil)); // stencil band
      v.box(6, 1, 6, 6, 2, 6, C(pal.dark));
      for (const [y, z] of [[4, 4], [9, 4], [4, 9], [9, 9]]) v.set(6, y, z, C(RIVET));
      v.set(6, 8, 7, G(pal.light)); // chest lamp
      v.box(6, 3, 10, 6, 8, 10, k.trim(pal.baseL));
      v.set(6, 0, 10, 0).set(6, 10, 10, 0).set(0, 0, 10, 0).set(0, 10, 10, 0); // bevel corners
      v.box(2, 3, 11, 5, 7, 11, C(pal.baseD)); // collar
      return {
        vox: v, pivot: [3.5, 5.5, 2],
        sockets: { waist: [3.5, 5.5, 2], neck: [3.5, 5.5, 11.6], shoulderL: [3.5, -1, 9.5], shoulderR: [3.5, 12, 9.5], back: [0, 5.5, 7] },
      };
    }
    case 'head': {
      const v = new Vox(7, 7, 7);
      v.box(0, 0, 0, 6, 6, 5, k.worn(pal.base, 31, 0.12));
      v.box(1, 1, 6, 5, 5, 6, C(pal.baseL));
      v.box(6, 0, 2, 6, 6, 4, C(pal.dark)); // visor frame
      v.box(6, 1, 3, 6, 5, 3, G(pal.eye)); // slit
      v.box(6, 2, 0, 6, 4, 1, (_x, y, z) => C((y + z) % 2 ? pal.dark : pal.baseD)); // chin grille
      v.set(3, 0, 4, C(RIVET)).set(3, 6, 4, C(RIVET));
      v.box(1, 3, 6, 5, 3, 6, k.trim(pal.stencil)); // ridge
      return { vox: v, pivot: [3.5, 3.5, 0], sockets: { center: [3.5, 3.5, 3.5], eye: [7, 3.5, 3.5] } };
    }
    case 'arm': {
      const v = new Vox(4, 4, 12);
      v.box(0, 0, 8, 3, 3, 10, k.worn(pal.base, 41)); // pauldron
      v.box(0, 0, 11, 3, 3, 11, C(pal.baseL));
      v.box(0, 3, 8, 3, 3, 10, C(pal.stencil)); // outer stencil (right side; mirrored for L)
      v.box(0, 3, 8, 3, 3, 8, k.trim(pal.stencil));
      v.set(1, 3, 9, C(RIVET));
      v.box(1, 1, 5, 2, 2, 7, C(pal.joint)); // upper arm
      v.box(0, 0, 1, 3, 3, 4, k.worn(pal.base, 42)); // forearm
      v.box(0, 0, 4, 3, 3, 4, C(pal.baseD));
      v.box(1, 1, 0, 2, 2, 0, C(pal.dark)); // fist
      return { vox: side === 'L' ? mirrored(v) : v, pivot: [2, 2, 9.5], sockets: { hand: [2, 2, 0.3] } };
    }
    case 'back': {
      const v = new Vox(5, 9, 10);
      v.box(1, 1, 0, 4, 7, 6, k.worn(pal.base, 51));
      v.box(1, 1, 6, 4, 7, 6, C(pal.baseL));
      v.cyl(1.5, 2, 1, 5, 9, (_x, _y, z) => C(z === 9 ? pal.dark : pal.baseD)); // exhaust stacks
      v.cyl(1.5, 7, 1, 5, 9, (_x, _y, z) => C(z === 9 ? pal.dark : pal.baseD));
      v.box(0, 3, 2, 0, 5, 3, G(pal.light)); // vent
      v.box(1, 1, 4, 1, 7, 4, k.trim(pal.stencil));
      return { vox: v, pivot: [5, 4.5, 4], sockets: {} };
    }
  }
  throw new Error(`ferrox: unknown piece ${piece}`);
}

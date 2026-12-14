/**
 * Maker "nivex": smooth white-blue ceramic shells, dark joints between the shells, thin cyan light lines, a
 * wrap-around visor band, round shoulder balls and two rising fins on the back. Silhouette: slim and rounded.
 */
import { Vox } from '../voxel';
import { cutBelow, mirrored, mirrorSockets, paint } from './style';
import { LAYER, type Piece, type PartStyle, type Side } from './types';

export function nivexPiece(piece: string, s: PartStyle, side: Side): Piece {
  const k = paint(s);
  const { pal, C, G } = k;
  const sideOf = (p: Piece): Piece => (side === 'L' ? { ...p, vox: mirrored(p.vox), pivot: [p.pivot[0], p.vox.d - p.pivot[1], p.pivot[2]], sockets: mirrorSockets(p.sockets, p.vox.d) } : p);
  /** shell colour: white on top, blue-grey underside */
  const shell = (zSplit: number) => (_x: number, _y: number, z: number) => C(z >= zSplit ? pal.base : pal.baseD);
  switch (piece) {
    case 'pelvis': {
      const v = new Vox(5, 8, 4);
      v.ell(2.5, 4, 1.8, 2.6, 4, 2.1, shell(2));
      v.box(0, 2, 0, 4, 5, 0, C(pal.joint));
      v.box(4, 2, 2, 4, 5, 2, G(pal.light));
      v.box(4, 3, 3, 4, 4, 3, k.trim(pal.accent));
      return { vox: v, pivot: [2.5, 4, 1.5], sockets: { hipL: [2.5, 2, 0.5], hipR: [2.5, 6, 0.5], waist: [2.5, 4, 3.6] }, layer: LAYER.pelvis };
    }
    case 'leg': {
      const v = new Vox(4, 3, 12);
      v.ell(2, 1.5, 9.3, 1.8, 1.6, 2.8, shell(9)); // thigh shell
      v.box(1, 0, 6, 2, 2, 6, C(pal.joint)); // knee
      v.ell(2, 1.5, 3.6, 1.6, 1.5, 2.6, shell(4)); // shin shell
      v.box(3, 1, 2, 3, 1, 5, G(pal.light)); // shin line
      v.box(3, 1, 9, 3, 1, 10, k.trim(pal.accent));
      v.box(1, 0, 0, 3, 2, 0, C(pal.accentD)); // slim foot
      v.set(3, 1, 1, C(pal.accent));
      return sideOf({ vox: v, pivot: [2, 1.5, 12], sockets: {}, layer: LAYER.leg });
    }
    case 'torso': {
      const v = new Vox(6, 9, 12);
      v.cyl(3, 4.5, 2.1, 0, 3, (_x, _y, z) => C(z === 2 ? pal.accent : pal.joint)); // segmented waist
      v.ell(3, 4.5, 7.6, 3, 4.5, 3.6, shell(7));
      // thin V-shaped light line on the front shell
      for (let z = 5; z <= 10; z++) for (const y of [Math.round(4.5 - (z - 4) * 0.55), Math.round(4.5 + (z - 4) * 0.55) - 1]) {
        for (let x = 5; x >= 3; x--) if (v.get(x, y, z)) { v.set(x, y, z, G(pal.light)); break; }
      }
      v.box(1, 2, 10, 4, 6, 11, k.trim(pal.accent)); // collar
      v.box(2, 3, 11, 4, 5, 11, C(pal.joint));
      return {
        vox: v, pivot: [3, 4.5, 2.5], layer: LAYER.torso,
        sockets: { waist: [3, 4.5, 2.5], neck: [3, 4.5, 11.5], shoulderL: [3, -0.6, 9], shoulderR: [3, 9.6, 9], back: [0.6, 4.5, 7.5] },
      };
    }
    case 'head': {
      const v = new Vox(6, 6, 8);
      v.cyl(3, 3, 1.1, 0, 1, C(pal.joint));
      v.ell(3, 3, 4.4, 2.9, 2.9, 3.2, shell(4));
      v.box(4, 0, 3, 5, 5, 4, (x, y, z) => (v.get(x, y, z) ? G(pal.eye) : -1)); // visor band
      v.box(1, 3, 7, 4, 3, 7, k.trim(pal.baseL)); // crest
      return { vox: v, pivot: [3, 3, 0], sockets: { center: [3, 3, 4], eye: [6, 3, 3.5] }, layer: LAYER.head };
    }
    case 'arm':
    case 'armUpper': {
      const v = new Vox(3, 3, 11);
      v.ell(1.5, 1.5, 9.3, 1.6, 1.6, 1.6, shell(9)); // shoulder ball
      v.box(1, 1, 5, 1, 1, 7, C(pal.joint)); // upper arm
      v.ell(1.5, 1.5, 3, 1.5, 1.5, 2.6, shell(3)); // forearm shell
      v.box(1, 2, 2, 1, 2, 4, G(pal.light)); // outer line
      v.box(0, 0, 8, 2, 0, 8, k.trim(pal.base));
      v.box(1, 1, 0, 1, 1, 0, C(pal.dark)); // hand
      const sockets = { hand: [1.5, 1.5, 0.3] as [number, number, number], elbow: [1.5, 1.5, 5.4] as [number, number, number] };
      return sideOf({ vox: piece === 'arm' ? v : cutBelow(v, 6), pivot: [1.5, 1.5, 9.4], sockets, layer: LAYER.arm });
    }
    case 'back': {
      const v = new Vox(4, 13, 11);
      v.ell(2, 6.5, 5, 1.3, 2.4, 2.4, shell(5)); // core pod
      v.box(0, 6, 4, 0, 7, 5, G(pal.light));
      for (const sgn of [-1, 1]) {
        for (let i = 0; i <= 6; i++) { // two thin fins, rising outwards
          const y = Math.round(6.5 + sgn * (1.5 + i * 0.75)), z = 5 + i;
          v.box(1, y, z - 1, 2, y, z, C(i > 4 ? pal.accent : pal.base));
          if (i === 6) v.set(1, y, z, G(pal.light));
        }
      }
      v.box(2, 6, 1, 2, 7, 1, k.trim(pal.accent));
      return { vox: v, pivot: [4, 6.5, 5], sockets: {}, layer: LAYER.back };
    }
  }
  throw new Error(`nivex: unknown piece ${piece}`);
}

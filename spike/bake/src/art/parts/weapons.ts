/**
 * Weapon models. Model front = +x, pivot = grip (where the hand socket attaches).
 * Sockets: grip, tip (melee), muzzle (ranged), grip2 (second hand on two-hand weapons).
 * The maker restyles colours (ferrox: iron and rust, nivex: white ceramic and blue); rarity colours the energy.
 */
import { Vox } from '../voxel';
import { paint } from './style';
import type { Piece, PartStyle } from './types';

export function weaponPiece(model: string, s: PartStyle): Piece {
  const k = paint(s);
  const { pal, C } = k;
  const ceramic = s.maker === 'nivex';
  switch (model) {
    case 'blade': { // one-hand energy blade: short hilt, guard, long glowing blade with a darker spine
      const v = new Vox(21, 3, 3);
      v.box(0, 1, 1, 3, 1, 1, C(pal.dark));
      v.set(0, 1, 1, C(pal.baseL));
      v.box(4, 0, 0, 4, 2, 2, C(ceramic ? pal.base : pal.baseD)); // guard
      v.box(4, 1, 1, 4, 1, 1, k.trim(pal.baseL));
      v.box(5, 1, 0, 19, 1, 1, (_x, _y, z) => (z === 0 ? C(pal.dark) : k.energy())); // spine + edge
      v.box(5, 1, 2, 17, 1, 2, (x) => (x % 3 === 0 ? k.energy() : -1));
      v.set(20, 1, 1, k.energy());
      return { vox: v, pivot: [1.5, 1.5, 1.5], sockets: { grip: [1.5, 1.5, 1.5], tip: [21, 1.5, 1.5] } };
    }
    case 'hammer': { // two-hand hammer: long shaft, heavy block head with a striking face
      const v = new Vox(25, 7, 7);
      v.box(0, 3, 3, 18, 3, 3, (x) => C(x % 4 === 0 ? pal.baseL : pal.baseD));
      v.box(0, 3, 3, 0, 3, 3, C(pal.baseL));
      v.box(18, 0, 0, 24, 6, 6, k.worn(ceramic ? pal.baseD : pal.base, 61));
      v.box(24, 1, 1, 24, 5, 5, C(ceramic ? pal.base : pal.baseL)); // face
      v.box(18, 0, 0, 18, 6, 6, C(pal.dark));
      v.box(21, 0, 3, 21, 6, 3, k.trim(pal.stencil));
      if (ceramic) v.box(20, 0, 2, 22, 0, 4, k.G(pal.light));
      return { vox: v, pivot: [2.5, 3.5, 3.5], sockets: { grip: [2.5, 3.5, 3.5], grip2: [10.5, 3.5, 3.5], tip: [24, 3.5, 3.5] } };
    }
    case 'pulse': { // pulse rifle: stock, body with energy coils, barrel; grip under the body
      const v = new Vox(19, 3, 5);
      v.box(0, 1, 2, 3, 1, 3, C(pal.dark)); // stock
      v.box(4, 0, 2, 12, 2, 4, C(ceramic ? pal.base : pal.base));
      v.box(4, 0, 4, 12, 2, 4, C(ceramic ? pal.baseL : pal.baseL));
      v.box(6, 0, 3, 11, 0, 3, (x) => (x % 2 === 0 ? k.energy() : C(pal.dark))); // coils
      v.box(6, 2, 3, 11, 2, 3, (x) => (x % 2 === 0 ? k.energy() : C(pal.dark)));
      v.box(6, 1, 0, 7, 1, 1, C(pal.dark)); // grip
      v.box(13, 1, 3, 17, 1, 3, C(pal.dark)); // barrel
      v.set(18, 1, 3, k.energy());
      v.box(12, 0, 2, 12, 2, 2, k.trim(pal.accent));
      return { vox: v, pivot: [6.5, 1.5, 1], sockets: { grip: [6.5, 1.5, 1], muzzle: [19, 1.5, 3.5] } };
    }
    case 'scatter': { // forearm-mounted scatter gun: sleeve around the forearm, three short barrels past the hand
      const v = new Vox(12, 5, 5);
      v.box(0, 0, 0, 5, 4, 4, k.worn(ceramic ? pal.base : pal.base, 71)); // sleeve (covers the forearm)
      v.box(1, 1, 1, 4, 3, 3, 0);
      v.box(5, 0, 0, 6, 4, 4, C(pal.dark)); // breech ring
      v.box(6, 1, 1, 6, 3, 3, k.trim(pal.accent));
      for (const [y, z] of [[1, 1], [3, 1], [2, 3]]) v.box(7, y, z, 11, y, z, (x) => C(x === 11 ? pal.dark : pal.baseD)); // barrels
      v.box(2, 0, 4, 4, 0, 4, k.G(pal.light));
      return { vox: v, pivot: [5.5, 2.5, 2.5], sockets: { grip: [5.5, 2.5, 2.5], muzzle: [12, 2.5, 2.5] } };
    }
  }
  throw new Error(`unknown weapon model ${model}`);
}

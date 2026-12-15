/**
 * Weapon models (rigid). Model front = +x, pivot = the `grip` socket (where the hand or the elbow attaches).
 * Sockets: grip; tip (melee); muzzle (ranged); grip2 (second hand of two-hand weapons).
 * Hand-held weapons attach at the hand; forearm mounts attach at the elbow and run along the forearm (+x = towards
 * the hand), replacing that forearm. The maker restyles shape details and colours; rarity adds trim only. Energy is
 * always the team colour (cyan on the player).
 */
import { Vox, type V3 } from '../voxel';
import { paint } from './style';
import { LAYER, type Piece, type PartStyle, type WeaponInfo } from './types';

export const WEAPON_INFO: Record<string, WeaponInfo> = {
  blade: { poseClass: '1h', mount: 'hand' },
  hammer: { poseClass: '2h', mount: 'hand' },
  shredder_fist: { poseClass: 'fist', mount: 'forearm' },
  pulse: { poseClass: 'gun1h', mount: 'hand' },
  scatter: { poseClass: 'armgun', mount: 'forearm' },
};

const P3 = (x: number, y: number, z: number): V3 => [x, y, z];

export function weaponPiece(model: string, s: PartStyle): Piece {
  const k = paint(s);
  const { pal, C } = k;
  const iron = s.maker !== 'nivex';
  switch (model) {
    case 'blade': { // one-hand energy blade: hilt, guard, long glowing edge on a dark spine
      const v = new Vox(22, 3, 4);
      v.box(0, 1, 1, 3, 1, 2, C(pal.dark)); // hilt
      v.set(0, 1, 1, C(pal.baseL));
      v.box(4, 0, 0, 4, 2, 3, C(iron ? pal.baseD : pal.base)); // guard
      v.box(4, 1, 0, 4, 1, 3, k.trim(iron ? pal.stencil : pal.accent));
      v.box(5, 1, 1, 19, 1, 1, C(iron ? pal.baseD : pal.dark)); // spine
      v.box(5, 1, 2, 18, 1, 2, k.energy()); // edge
      v.box(6, 1, 3, 15, 1, 3, (x) => (iron && x % 3 === 0 ? -1 : k.energyCore()));
      v.set(19, 1, 2, k.energy()).set(20, 1, 2, k.energyCore()).set(21, 1, 2, k.energy());
      return { vox: v, pivot: P3(1.5, 1.5, 1.5), sockets: { grip: P3(1.5, 1.5, 1.5), tip: P3(21.5, 1.5, 2.5) }, layer: LAYER.weapon };
    }
    case 'hammer': { // two-hand hammer: long shaft, heavy block head with a striking face and a back spike
      const v = new Vox(24, 7, 7);
      v.box(0, 3, 3, 16, 4, 4, (x) => C(x % 4 === 0 ? pal.stencil : x < 8 ? pal.joint : pal.baseD)); // thick shaft with grip bands
      v.box(0, 3, 3, 0, 4, 4, C(pal.baseL));
      v.box(17, 0, 0, 22, 6, 6, k.worn(iron ? pal.baseL : pal.base, 61)); // head
      v.box(23, 1, 1, 23, 5, 5, C(iron ? pal.baseL : pal.base)); // striking face
      v.box(17, 0, 0, 17, 6, 6, C(pal.dark));
      v.box(20, 0, 3, 20, 6, 3, k.trim(pal.stencil));
      if (!iron) v.box(19, 0, 2, 21, 0, 4, k.G(pal.light));
      else v.set(21, 0, 1, C(0xb0b5bb)).set(21, 6, 1, C(0xb0b5bb)).set(19, 0, 5, C(0xb0b5bb)).set(19, 6, 5, C(0xb0b5bb));
      return { vox: v, pivot: P3(2.5, 3.5, 3.5), sockets: { grip: P3(2.5, 3.5, 3.5), grip2: P3(9.5, 3.5, 3.5), tip: P3(23.5, 3.5, 3.5) }, layer: LAYER.weapon };
    }
    case 'pulse': { // pulse gun: compact body with energy coils, barrel; grip under the body
      const v = new Vox(14, 3, 5);
      v.box(0, 1, 2, 1, 1, 3, C(pal.dark)); // short stock
      v.box(2, 0, 2, 9, 2, 4, C(pal.base));
      v.box(2, 0, 4, 9, 2, 4, C(pal.baseL));
      v.box(4, 0, 3, 8, 0, 3, (x) => (x % 2 === 0 ? k.energy() : C(pal.dark))); // coils
      v.box(4, 2, 3, 8, 2, 3, (x) => (x % 2 === 0 ? k.energy() : C(pal.dark)));
      v.box(3, 1, 0, 4, 1, 1, C(pal.dark)); // grip
      v.box(10, 1, 3, 12, 1, 3, C(pal.dark)); // barrel
      v.set(13, 1, 3, k.energyCore());
      v.box(9, 0, 2, 9, 2, 2, k.trim(pal.accent));
      return { vox: v, pivot: P3(3.5, 1.5, 0.5), sockets: { grip: P3(3.5, 1.5, 0.5), muzzle: P3(14, 1.5, 3.5) }, layer: LAYER.weapon };
    }
    case 'scatter': { // forearm scatter gun: sleeve over the forearm, breech ring, three short barrels past the hand
      const v = new Vox(12, 5, 5);
      v.box(0, 0, 0, 5, 4, 4, k.worn(pal.base, 71)); // sleeve
      v.box(0, 1, 1, 0, 3, 3, C(pal.dark));
      v.box(6, 0, 0, 6, 4, 4, C(pal.dark)); // breech ring
      v.box(6, 1, 1, 6, 3, 3, k.trim(pal.accent));
      for (const [y, z] of [[1, 1], [3, 1], [2, 3]]) v.box(7, y, z, 11, y, z, (x) => C(x === 11 ? pal.dark : pal.baseD));
      v.box(2, 0, 4, 4, 0, 4, k.energy());
      return { vox: v, pivot: P3(0.5, 2.5, 2.5), sockets: { grip: P3(0.5, 2.5, 2.5), muzzle: P3(12, 2.5, 2.5) }, layer: LAYER.weapon };
    }
    case 'shredder_fist': { // signature grinding fist: armoured sleeve, then an oversized grinder drum twice as wide as the
      // sleeve, two rims of bright steel teeth (staggered, so the outline is toothed from every side), the team energy
      // glowing through a slot on top and vents at the sides, a crushing face in front. Rarity: thin ring and points only.
      const v = new Vox(15, 11, 11);
      const r = (y: number, z: number) => Math.hypot(y - 5, z - 5); // distance from the drum axis (voxel centres)
      const steel = iron ? 0xc9ced4 : pal.baseL, steelD = iron ? 0x8a9099 : pal.base, drum = iron ? 0x33363d : pal.joint;
      // sleeve over the forearm, elbow cap, side pistons that feed the drum
      v.box(0, 3, 3, 5, 7, 7, k.worn(pal.baseD, 81));
      v.box(0, 4, 4, 0, 6, 6, C(pal.dark));
      v.box(3, 3, 3, 3, 7, 7, (_x, y, z) => (y === 3 || y === 7 || z === 3 || z === 7 ? k.trim(pal.stencil) : -1)); // thin trim ring
      for (const y of [2, 8]) { v.box(1, y, 5, 5, y, 6, C(pal.joint)); v.set(5, y, 6, C(steelD)); }
      // wrist collar: dark flange with four bolts (gold points on the signature)
      v.box(6, 0, 0, 6, 10, 10, (_x, y, z) => (r(y, z) > 4.3 ? -1 : C(pal.dark)));
      for (const [y, z] of [[2, 2], [2, 8], [8, 2], [8, 8]]) v.set(6, y, z, k.accent2(pal.baseL));
      // grinder drum: soot-dark heavy steel, worn and rusty, a little narrower between the toothed rims
      v.box(7, 0, 0, 13, 10, 10, (x, y, z) => (r(y, z) <= (x <= 8 || x >= 12 ? 4.1 : 3.8) ? k.worn(drum, 83, 0.12)(x, y, z) : -1));
      // two rims of teeth, 10 each, the front rim turned half a tooth; two voxels deep, tips bright steel
      for (const [x0, off] of [[7, 0], [12, 0.5]] as const) for (let i = 0; i < 10; i++) {
        const a = ((i + off) / 10) * Math.PI * 2, y = Math.round(5 + Math.cos(a) * 5), z = Math.round(5 + Math.sin(a) * 5);
        v.set(x0, y, z, C(x0 === 7 ? steelD : steel)).set(x0 + 1, y, z, C(x0 === 7 ? steel : steelD));
      }
      // energy: a slot along the top of the drum (the core seen from above) and small vents on both sides
      v.box(9, 3, 8, 11, 7, 8, C(pal.dark));
      v.box(9, 4, 9, 11, 6, 9, (x, y) => (y === 5 && x === 10 ? k.energyCore() : y === 5 || x === 10 ? k.energy() : C(pal.dark)));
      for (const y of [1, 9]) v.box(10, y, 5, 10, y, 5, k.energy());
      // crushing face: steel ring, dark plate, glowing centre
      v.box(14, 0, 0, 14, 10, 10, (_x, y, z) => { const d = r(y, z); return d > 3.3 ? -1 : d > 2.2 ? C(steel) : d > 0.8 ? C(pal.dark) : k.energy(); });
      return { vox: v, pivot: P3(0.5, 5.5, 5.5), sockets: { grip: P3(0.5, 5.5, 5.5), tip: P3(15, 5.5, 5.5) }, layer: LAYER.weapon };
    }
    case 'trophy': { // generic torn-off limb chunk for the finisher (stand-in for the enemy's part), long axis +x
      const v = new Vox(9, 4, 4);
      v.box(2, 0, 0, 8, 3, 3, (x, y, z) => C((x + y + z) % 3 ? 0x6b7078 : 0x8a9098));
      v.box(8, 1, 1, 8, 2, 2, C(0x30333a));
      v.box(0, 1, 1, 1, 2, 2, C(0x30333a)); // torn end with wires
      v.set(0, 1, 2, k.G(0xffd08a)).set(1, 2, 1, k.G(0xff8a2a));
      return { vox: v, pivot: P3(3, 2, 2), sockets: { grip: P3(3, 2, 2), tip: P3(9, 2, 2) }, layer: LAYER.prop };
    }
  }
  throw new Error(`unknown weapon model ${model}`);
}

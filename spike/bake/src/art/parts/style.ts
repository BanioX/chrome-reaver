/** Maker palettes and rarity trims. Rarity only changes trim colour and glow, never geometry. */
import { col, glow, hash3, mix, Vox } from '../voxel';
import type { Rarity } from '../look';
import type { MakerPal, PartStyle } from './types';

export const MAKERS: Record<string, MakerPal> = {
  /** heavy riveted industrial iron: iron grey, rust, off-white stencils, warm lamps */
  ferrox: {
    base: 0x5d6269, baseD: 0x3d4147, baseL: 0x868c94, accent: 0x8e4d2d, accentD: 0x66361f,
    stencil: 0xd8d1bc, dark: 0x25272b, joint: 0x45484e, light: 0xffd98a, eye: 0xfff0c4,
  },
  /** smooth white-blue ceramic shells with thin cyan light lines */
  nivex: {
    base: 0xe4ebf1, baseD: 0xa9b8c8, baseL: 0xffffff, accent: 0x3d71ab, accentD: 0x26486f,
    stencil: 0xffffff, dark: 0x262f3c, joint: 0x3a4557, light: 0x5ef0ff, eye: 0x86f7ff,
  },
};

interface Trim { rgb: number; glow: boolean; }
const TRIMS: Record<Rarity, Trim | null> = {
  normal: null,
  reinforced: { rgb: 0xc9d1d9, glow: false },
  rare: { rgb: 0x4aa6ff, glow: true },
  legendary: { rgb: 0xff7a24, glow: true },
  signature: { rgb: 0xffd34a, glow: true },
  set: { rgb: 0x5cff8e, glow: true },
  ancient: { rgb: 0xff4062, glow: true },
};

/** Palette and voxel colour helpers for one style. */
export function paint(s: PartStyle) {
  const pal = MAKERS[s.maker];
  if (!pal) throw new Error(`unknown maker ${s.maker}`);
  const t = TRIMS[s.rarity];
  return {
    pal,
    C: (rgb: number) => col(rgb),
    G: (rgb: number) => glow(rgb),
    /** trim voxel: rarity colour, or the fallback colour for normal parts */
    trim: (fallback: number) => (t ? (t.glow ? glow(t.rgb) : col(t.rgb)) : col(fallback)),
    /** rarity energy colour for blades and coils (normal: maker light) */
    energy: () => glow(t && t.glow ? t.rgb : pal.light),
    /** weathered surface: base colour with rust / wear speckles by hash */
    worn: (rgb: number, seed: number, rust = 0.18) => (x: number, y: number, z: number) => {
      const h = hash3(x, y, z, seed);
      if (h < rust) return col(mix(rgb, pal.accent, 0.55 + h));
      if (h > 0.93) return col(mix(rgb, 0xffffff, 0.12));
      return col(rgb);
    },
  };
}

/** Copy of a voxel grid mirrored in y (left/right pieces). */
export function mirrored(v: Vox): Vox {
  const o = new Vox(v.w, v.d, v.h);
  for (let z = 0; z < v.h; z++) for (let y = 0; y < v.d; y++) for (let x = 0; x < v.w; x++) o.data[x + (v.d - 1 - y) * v.w + z * v.w * v.d] = v.data[x + y * v.w + z * v.w * v.d];
  return o;
}

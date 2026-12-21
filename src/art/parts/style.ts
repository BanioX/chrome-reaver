/**
 * Maker palettes and rarity trims (docs/ART_SPEC.md). Rarity only adds trim colour and glow, never geometry.
 * Team colour: on the player, eyes and light lines are coolant cyan; on KILN units furnace orange.
 */
import { col, glow, hash3, mix, Vox } from '../voxel';
import { P, RARITY } from '../palette';
import type { Rarity } from '../../core/types/ids';
import type { MakerPal, PartStyle } from './types';
import { ART_RES } from '../hires';

export const MAKERS: Record<string, MakerPal> = {
  /** heavy riveted industrial iron: iron grey, rust, off-white stencils */
  ferrox: {
    base: 0x8c929b, baseD: 0x5f656e, baseL: 0xb8bec6, accent: 0xb5622c, accentD: 0x6e3412,
    stencil: 0xeee6cc, dark: 0x2a2c31, joint: 0x464a52, light: 0xe8e2cc, eye: P.cyan,
  },
  /** smooth white-blue ceramic shells with thin cyan light lines */
  nivex: {
    base: 0xe8eef4, baseD: 0xa4b6c9, baseL: 0xffffff, accent: 0x3f78b8, accentD: 0x24466e,
    stencil: 0xffffff, dark: 0x232c3a, joint: 0x384457, light: P.cyan, eye: P.cyanL,
  },
  /** the bare frame (no part equipped): chrome and primer plates, open joints, coolant spine */
  frame: {
    base: P.chrome, baseD: P.chromeD, baseL: P.chromeL, accent: P.primer, accentD: 0x30352a,
    stencil: P.chromeL, dark: 0x1c1f24, joint: 0x30343b, light: P.cyan, eye: P.cyan,
  },
};
/**
 * Null's materials (Teil 1.2, ART_RES.round): dark iron like the target look (plates read by light and ink, not by
 * grain), ceramic and frame as before. Enemies keep MAKERS until Teil 1.3.
 */
export const ROUND_MAKERS: Record<string, MakerPal> = {
  ...MAKERS,
  ferrox: { ...MAKERS.ferrox, base: 0x5c626b, baseD: 0x40444b, baseL: 0x8d949e, dark: 0x1d1f23, joint: 0x2f3238, stencil: 0x8d949e },
};
/** colour of a light that is out (wrecks) */
export const OFF = 0x2e2420;
export const MAKER_IDS = ['ferrox', 'nivex'] as const;

/** Trim of a rarity: colour, glowing or not, and a second colour (signature crown, ancient core). */
export function trimOf(r: Rarity): { rgb: number; glow: boolean; accent: number } | null {
  if (r === 'normal') return null;
  const lk = RARITY[r];
  return { rgb: lk.color, glow: r !== 'reinforced', accent: lk.accent };
}

/** Palette and voxel colour helpers for one style. */
export function paint(s: PartStyle) {
  const round = !!ART_RES.round;
  const makers = round ? ROUND_MAKERS : MAKERS;
  const base = makers[s.maker] ?? makers.ferrox;
  let pal: MakerPal = s.hostile ? { ...base, light: s.maker === 'ferrox' ? base.light : P.hostile, eye: P.hostile } : base;
  // wreck: every light is out (dark ember instead of the team colour)
  if (s.off) pal = { ...pal, light: s.maker === 'ferrox' ? pal.light : OFF, eye: OFF };
  const t = trimOf(s.rarity);
  return {
    pal,
    C: (rgb: number) => col(rgb),
    G: (rgb: number) => glow(rgb),
    /** trim voxel: rarity colour, or the fallback colour for normal parts */
    trim: (fallback: number) => (t ? (t.glow ? glow(t.rgb) : col(t.rgb)) : col(fallback)),
    /** second rarity colour (crown, core) or the fallback */
    accent2: (fallback: number) => (t && t.accent ? glow(t.accent) : t ? (t.glow ? glow(t.rgb) : col(t.rgb)) : col(fallback)),
    /** energy colour of blades, coils and muzzles: team colour, never the rarity (red energy would read hostile) */
    energy: () => (s.off ? col(OFF) : glow(s.hostile ? P.hostile : P.cyan)),
    energyCore: () => (s.off ? col(OFF) : glow(s.hostile ? P.hostileL : P.cyanL)),
    /** coolant / core colour of the team (dark when off) */
    team: (dark = false) => (s.off ? col(OFF) : glow(s.hostile ? (dark ? P.hostileD : P.hostile) : dark ? P.cyanD : P.cyan)),
    /** weathered surface: base colour with rust / wear speckles by hash */
    worn: (rgb: number, seed: number, rust = 0.16) => (x: number, y: number, z: number) => {
      if (round) return col(rgb); // smooth plates (no rust grain)
      const h = hash3(x, y, z, seed);
      if (h < rust) return col(mix(rgb, pal.accent, 0.5 + h));
      if (h > 0.93) return col(mix(rgb, 0xffffff, 0.14));
      return col(rgb);
    },
  };
}
export type Paint = ReturnType<typeof paint>;

/** Copy of a voxel grid mirrored in y (left/right pieces). */
export function mirrored(v: Vox): Vox {
  const o = new Vox(v.w, v.d, v.h);
  for (let z = 0; z < v.h; z++) for (let y = 0; y < v.d; y++) for (let x = 0; x < v.w; x++) o.data[x + (v.d - 1 - y) * v.w + z * v.w * v.d] = v.data[x + y * v.w + z * v.w * v.d];
  return o;
}

/** Mirror sockets in y for the left piece. */
export function mirrorSockets(s: Record<string, [number, number, number]>, d: number): Record<string, [number, number, number]> {
  const o: Record<string, [number, number, number]> = {};
  for (const [k, p] of Object.entries(s)) o[k] = [p[0], d - p[1], p[2]];
  return o;
}

/** Remove the forearm: clear every voxel below z (the elbow), keep the rest. */
export function cutBelow(v: Vox, z: number): Vox {
  const o = new Vox(v.w, v.d, v.h);
  o.data.set(v.data);
  o.data.fill(0, 0, Math.max(0, Math.floor(z)) * v.w * v.d);
  return o;
}

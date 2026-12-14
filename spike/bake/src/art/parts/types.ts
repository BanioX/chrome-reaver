/**
 * Part registry types. A part model builds one or more voxel pieces (legs = pelvis + leg, arms = one arm that is
 * mirrored for the left side) with a pivot and named sockets in its own coordinates.
 * Axes: x = forward (model front), y = right side of the figure, z = up.
 */
import type { V3, Vox } from '../voxel';
import type { Rarity } from '../look';

export type PartSlot = 'head' | 'torso' | 'arms' | 'legs' | 'back' | 'melee' | 'ranged';
export type Side = 'L' | 'R';

export interface PartStyle { maker: string; rarity: Rarity; }

export interface Piece {
  vox: Vox;
  pivot: V3;
  sockets: Record<string, V3>;
}

export interface PartModel {
  slot: PartSlot;
  /** piece names this model builds, e.g. ['pelvis', 'leg'] */
  pieces: readonly string[];
  /** build one piece; side is given for mirrored pieces (arm, leg) */
  build(piece: string, style: PartStyle, side: Side): Piece;
  /** weapons: pose class used by the animation sets */
  weaponClass?: 'blade' | 'hammer' | 'rifle' | 'scatter';
}

/** Maker palette. All colours 0xRRGGBB. */
export interface MakerPal {
  base: number; baseD: number; baseL: number;
  accent: number; accentD: number;
  stencil: number; dark: number; joint: number;
  /** maker light line / lamp colour (glowing) */
  light: number;
  /** eye / visor colour (glowing) */
  eye: number;
}

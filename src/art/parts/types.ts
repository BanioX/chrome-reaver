/**
 * Part registry types. A part model builds one or more voxel pieces (legs = pelvis + leg, arms = one arm mirrored
 * for the left side) with a pivot, named sockets and an overlap layer.
 * Axes: x = forward (model front), y = right side of the figure, z = up.
 */
import type { V3, Vox } from '../voxel';
import type { Rarity, Species } from '../../core/types/ids';

export type PartSlot = 'head' | 'torso' | 'arms' | 'legs' | 'back' | 'melee' | 'ranged' | 'prop';
export type Side = 'L' | 'R';
/** Pieces of the body: `armUpper` is an arm without its forearm (a forearm-mounted weapon replaces it). */
export type BodyPiece = 'pelvis' | 'leg' | 'torso' | 'head' | 'arm' | 'armUpper' | 'back';

export interface PartStyle {
  maker: string;
  rarity: Rarity;
  species?: Species;
  paint?: string;
  /** worn by a KILN unit: eyes and light lines turn furnace orange (cyan belongs to Null) */
  hostile?: boolean;
  /** wreck: lights out */
  off?: boolean;
}

export interface Piece {
  vox: Vox;
  pivot: V3;
  sockets: Record<string, V3>;
  /** overlap layer: where posed pieces overlap, the higher layer wins (glow wins inside a layer) */
  layer: number;
}

/** Fixed overlap layers per piece kind. */
export const LAYER = { leg: 1, pelvis: 2, torso: 3, back: 4, head: 5, arm: 6, weapon: 7, prop: 7 } as const;

export interface WeaponInfo {
  /** melee: 1h, 2h, fist; ranged: gun1h, armgun */
  poseClass: string;
  mount: 'hand' | 'forearm';
}

export interface PartModel {
  slot: PartSlot;
  /** piece names this model builds */
  pieces: readonly string[];
  build(piece: string, style: PartStyle, side: Side): Piece;
  weapon?: WeaponInfo;
}

/** Maker palette. All colours 0xRRGGBB. `light` and `eye` are the friendly versions (team colour applied later). */
export interface MakerPal {
  base: number; baseD: number; baseL: number;
  accent: number; accentD: number;
  stencil: number; dark: number; joint: number;
  light: number; eye: number;
}

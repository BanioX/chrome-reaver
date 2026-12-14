/**
 * The cast atlas (design 3.6, 3.8, 3.9, 5): KILN units, the boss, item pictures and zone props, all baked at BUILD
 * time from the same part registry and rig as the player. Pure: no DOM, no Phaser.
 */
import type { Img } from '../voxel';

/** Atlas group: enemy frames are packed on their own pages (at most two), everything else after them. */
export type CastGroup = 'enemy' | 'boss' | 'item' | 'prop';

/** One image of the cast atlas. Anchor (ax, ay) = ground point for figures and props, centre for icons. */
export interface CastEntry {
  name: string;
  img: Img;
  ax: number;
  ay: number;
  group: CastGroup;
  /** per-frame data (points relative to the anchor), written into the manifest */
  data?: CastData;
}

export interface CastData {
  /** 5 mounts x [x, y, yaw index, pitch index, behind] (MOUNTS order), as the player frames */
  grip?: number[];
  /** USE bits: weapons in hand */
  use?: number;
  /** points [x, y] relative to the anchor */
  pt?: Record<string, [number, number]>;
  /** boss parts: [x, y, behind] of the part image anchor relative to the body anchor */
  parts?: Record<string, [number, number, number]>;
  /** weapons: tip or muzzle relative to the grip */
  tip?: [number, number];
}

export type Add = (e: Omit<CastEntry, 'group'>) => void;

export const r1 = (v: number): number => Math.round(v * 10) / 10;
export const xy = (p: [number, number]): [number, number] => [r1(p[0]), r1(p[1])];

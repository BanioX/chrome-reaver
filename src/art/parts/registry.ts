/**
 * Part registry (design 3.1): model id -> PartModel. Body models are per frame ("shade_*"); the maker in the style
 * picks the shape family. A missing part (empty slot) shows the frame's own skeleton and skin. Built pieces are
 * cached per (model, piece, style, side), so rebuilding a look is cheap.
 */
import { ferroxPiece } from './ferrox';
import { nivexPiece } from './nivex';
import { shadePiece } from './shade';
import { WEAPON_INFO, weaponPiece } from './weapons';
import type { LookPart } from '../look';
import { ART_RES, atRes } from '../hires';
import type { PartModel, PartSlot, PartStyle, Piece, Side, BodyPiece } from './types';

type MakerBuild = (piece: string, s: PartStyle, side: Side) => Piece;
const BODY_MAKERS: Record<string, MakerBuild> = { ferrox: ferroxPiece, nivex: nivexPiece, frame: shadePiece };

function body(slot: PartSlot, pieces: string[]): PartModel {
  return { slot, pieces, build: (piece, s, side) => (BODY_MAKERS[s.maker] ?? ferroxPiece)(piece, s, side) };
}
function weapon(slot: PartSlot, model: string): PartModel {
  return { slot, pieces: ['weapon'], weapon: WEAPON_INFO[model], build: (_piece, s) => weaponPiece(model, s) };
}

export const PART_MODELS: Record<string, PartModel> = {
  shade_legs: body('legs', ['pelvis', 'leg']),
  shade_torso: body('torso', ['torso']),
  shade_head: body('head', ['head']),
  shade_arms: body('arms', ['arm', 'armUpper']),
  shade_back: body('back', ['back']),
  blade: weapon('melee', 'blade'),
  hammer: weapon('melee', 'hammer'),
  shredder_fist: weapon('melee', 'shredder_fist'),
  pulse: weapon('ranged', 'pulse'),
  scatter: weapon('ranged', 'scatter'),
  trophy: weapon('prop', 'trophy'),
};
export const BODY_MODELS = ['shade_head', 'shade_torso', 'shade_arms', 'shade_legs', 'shade_back'] as const;
export const WEAPON_MODELS = ['blade', 'hammer', 'pulse', 'scatter', 'shredder_fist'] as const;

const cache = new Map<string, Piece>();
function cached(key: string, make: () => Piece): Piece {
  let p = cache.get(key);
  if (!p) { p = make(); cache.set(key, p); }
  return p;
}

/** One piece of a part model. */
export function piece(model: string, name: string, s: PartStyle, side: Side = 'R'): Piece {
  return cached(`${model}/${name}/${s.maker}/${s.rarity}/${s.hostile ? 1 : 0}${s.off ? 'x' : ''}/${side}${ART_RES.tag}`, () => {
    const m = PART_MODELS[model];
    if (!m) throw new Error(`unknown part model ${model}`);
    return atRes(model, name, s, side, () => m.build(name, s, side));
  });
}

const SLOT_OF: Record<BodyPiece, 'legs' | 'torso' | 'head' | 'arms' | 'back'> = { pelvis: 'legs', leg: 'legs', torso: 'torso', head: 'head', arm: 'arms', armUpper: 'arms', back: 'back' };

/** Body piece for a look slot: the part if equipped (unknown models fall back to the frame's model), else the skin. */
export function bodyPiece(_frame: string, ref: LookPart | null, name: BodyPiece, side: Side = 'R', hostile = false, off = false): Piece {
  if (!ref) return piece(`shade_${SLOT_OF[name]}`, name, { maker: 'frame', rarity: 'normal', hostile, off }, side);
  const model = PART_MODELS[ref.model]?.slot === SLOT_OF[name] ? ref.model : `shade_${SLOT_OF[name]}`;
  return piece(model, name, { maker: ref.maker, rarity: ref.rarity, hostile, off }, side);
}

/** Weapon piece (unknown weapon models fall back to the closest model of their pose class). */
export function weaponModelOf(ref: { model: string; poseClass?: string }): string {
  if (PART_MODELS[ref.model]?.weapon) return ref.model;
  const pc = ref.poseClass;
  return pc === '2h' || pc === 'polearm' ? 'hammer' : pc === 'fist' ? 'shredder_fist' : pc === 'armgun' || pc === 'shoulder' ? 'scatter' : pc?.startsWith('gun') ? 'pulse' : 'blade';
}
export function weaponPieceOf(ref: LookPart & { poseClass?: string }, hostile = false, off = false): Piece {
  return piece(weaponModelOf(ref), 'weapon', { maker: ref.maker, rarity: ref.rarity, hostile, off });
}

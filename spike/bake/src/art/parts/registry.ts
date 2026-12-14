/**
 * Part registry: model id -> PartModel. Body models are generic per frame ("shade_*"); the maker in the style picks
 * the shape family. Built pieces are cached per (model, piece, maker, rarity, side), so a look rebuild is cheap.
 */
import { ferroxPiece } from './ferrox';
import { nivexPiece } from './nivex';
import { weaponPiece } from './weapons';
import type { PartModel, PartSlot, PartStyle, Piece, Side } from './types';

type MakerBuild = (piece: string, s: PartStyle, side: Side) => Piece;
const BODY_MAKERS: Record<string, MakerBuild> = { ferrox: ferroxPiece, nivex: nivexPiece };

function body(slot: PartSlot, pieces: string[]): PartModel {
  return {
    slot, pieces,
    build: (piece, s, side) => {
      const fn = BODY_MAKERS[s.maker];
      if (!fn) throw new Error(`no body parts for maker ${s.maker}`);
      return fn(piece, s, side);
    },
  };
}
function weapon(slot: PartSlot, model: string, weaponClass: PartModel['weaponClass']): PartModel {
  return { slot, pieces: ['weapon'], weaponClass, build: (_piece, s) => weaponPiece(model, s) };
}

export const PART_MODELS: Record<string, PartModel> = {
  shade_legs: body('legs', ['pelvis', 'leg']),
  shade_torso: body('torso', ['torso']),
  shade_head: body('head', ['head']),
  shade_arms: body('arms', ['arm']),
  shade_back: body('back', ['back']),
  blade: weapon('melee', 'blade', 'blade'),
  hammer: weapon('melee', 'hammer', 'hammer'),
  pulse: weapon('ranged', 'pulse', 'rifle'),
  scatter: weapon('ranged', 'scatter', 'scatter'),
};

const cache = new Map<string, Piece>();
export function piece(model: string, name: string, s: PartStyle, side: Side = 'R'): Piece {
  const key = `${model}/${name}/${s.maker}/${s.rarity}/${side}`;
  let p = cache.get(key);
  if (!p) {
    const m = PART_MODELS[model];
    if (!m) throw new Error(`unknown part model ${model}`);
    p = m.build(name, s, side);
    cache.set(key, p);
  }
  return p;
}
export function weaponClassOf(model: string): NonNullable<PartModel['weaponClass']> {
  const c = PART_MODELS[model]?.weaponClass;
  if (!c) throw new Error(`${model} is not a weapon`);
  return c;
}

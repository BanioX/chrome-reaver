/**
 * Meta operations (design 1.8): pure functions `(save, input, rng?) -> save` without any world dependency
 * (the 100-hour progression model in phase 6 uses them). They return a new save object; the input stays untouched.
 * Contract stage: signatures only, the save/loot chain implements them.
 */
import type { Rng } from './rng';
import type { ItemSeed, SaveDataV2, SlotId } from './types';

/** Take a found item: assigns uid = nextUid, adds it to the stash (and the run bag) */
export function pickup(save: SaveDataV2, seed: ItemSeed): SaveDataV2 {
  void save; void seed;
  throw new Error('pickup: not implemented');
}
/** Equip item `uid` in the active build (slot from the item); uid 0 with `slot` clears the slot */
export function equip(save: SaveDataV2, uid: number, slot?: SlotId): SaveDataV2 {
  void save; void uid; void slot;
  throw new Error('equip: not implemented');
}
/** Salvage items to scrap (never locked or equipped items) */
export function salvage(save: SaveDataV2, uids: number[]): SaveDataV2 {
  void save; void uids;
  throw new Error('salvage: not implemented');
}
/** Room cleared: advance the run state (node, drop counter, pools, charge) */
export function finishRoom(save: SaveDataV2, next: number, rng: Rng): SaveDataV2 {
  void save; void next; void rng;
  throw new Error('finishRoom: not implemented');
}
/** Mission over (win or death): finds and credits stay; overflow beyond STASH_CAP auto-salvaged lowest first */
export function finishRun(save: SaveDataV2, win: boolean): SaveDataV2 {
  void save; void win;
  throw new Error('finishRun: not implemented');
}

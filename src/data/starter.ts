/**
 * Starter build of a new save (design 2.8): bare prototype at gs STARTER_GS, normal rarity, no body parts (the
 * frame skeleton shows). The items are real items in the stash and equipped in build 0.
 */
import type { FrameId, ItemSeed } from '../core/types';
import { STARTER_GS, STARTER_QUALITY } from './balance';

export const STARTER_FRAME: FrameId = 'shade';
export const STARTER_ITEMS: readonly ItemSeed[] = [
  { base: 'blade', slot: 'melee', maker: 'ferrox', rarity: 'normal', gs: STARTER_GS, quality: STARTER_QUALITY, props: [], abilities: ['whirl_cut', 'storm_thrust'] },
  { base: 'pulse', slot: 'ranged', maker: 'nivex', rarity: 'normal', gs: STARTER_GS, quality: STARTER_QUALITY, props: [], abilities: ['burst_volley', 'stasis_mine'] },
  { base: 'reactor_mk1', slot: 'core', maker: 'ferrox', rarity: 'normal', gs: STARTER_GS, quality: STARTER_QUALITY, props: [] },
];

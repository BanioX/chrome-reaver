/**
 * Kit builder (design 1.6): pure. Compiles frame, items (base stats x power(gs) x quality x rank, props, abilities,
 * effective legend = imprint ?? legend), mods and tag mods into a Kit, applies caps once at the end
 * (STAT_DEFS). Empty slots are legal (the starter body is a bare prototype). The world reads ONLY the kit.
 * Contract stage: signatures only, the loot/kit chain implements them.
 */
import type { FrameId, Kit, KitCtx } from './types';

export function buildKit(ctx: KitCtx): Kit {
  void ctx;
  throw new Error('buildKit: not implemented');
}

/** Empty context for a frame (phase 2 passes empty records for rank, cores, mastery ...) */
export function emptyKitCtx(frame: FrameId): KitCtx {
  return { frame, items: {}, rank: {}, cores: [], socketed: [], mastery: {}, calib: {}, codexBonus: {}, protocols: [], rules: [] };
}

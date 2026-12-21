/**
 * Starter build of a new save (design 2.8; Teil 3.1a: feste Einheiten): Prototyp-Klinge, Prototyp-Puls und Notreaktor,
 * no body parts (the frame skeleton shows). The items are real items in the stash and equipped in build 0.
 */
import type { FrameId, ItemSeed } from '../core/types';
import { unitItem } from '../core/units';

export const STARTER_FRAME: FrameId = 'shade';
export const STARTER_UNITS = ['proto_blade', 'proto_pulse', 'emergency_reactor'] as const;
export const STARTER_ITEMS: readonly ItemSeed[] = STARTER_UNITS.map((u) => unitItem(u));

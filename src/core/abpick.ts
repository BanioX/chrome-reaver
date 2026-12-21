/**
 * Choosing the two active abilities of a hand (Zielbild R5, R14; Teil 3.2). A weapon comes with its unit's two
 * abilities; at the workbench each of them can be swapped for another ability of the family that is unlocked:
 * carried by a unit you own or have ever found (Leitsatz: what an enemy carries, you can have). The fist knows all
 * four of its own from the start; a signature keeps its two fixed ones.
 *
 * The choice belongs to the item in the hand (`save.abPick['u<uid>']`), for an empty hand to the hand itself
 * (`handR`, `handL`). meta.kitCtxOf puts it into the kit; without a choice the unit's own abilities count.
 */
import type { HandSlot, Item, SaveDataV2 } from './types';
import { HAND_SLOTS, isWeaponSlot } from './types';
import { findBase } from '../data/bases';
import { FIST_BASE } from '../data/weapons';
import { UNITS } from '../data/units';
import { masteryUnlocks } from './mastery';

export const pickKey = (it: Pick<Item, 'uid'> | null, hand: HandSlot): string => (it ? 'u' + it.uid : hand);
/** Abilities of the family a hand fights with (null = the fist); [] for a signature: nothing to choose */
export function familyPool(it: Pick<Item, 'base'> | null): readonly string[] {
  const b = it ? findBase(it.base) : FIST_BASE;
  return !b || b.sig ? [] : b.abilityPool ?? [];
}
/** Units that carry an ability */
export const carriersOf = (ability: string): string[] => UNITS.filter((u) => u.abilities?.includes(ability)).map((u) => u.id);
/** Unlocked: a fist ability, one a found or owned unit carries, or one the family's mastery gives (Teil 3.3) */
export function abilityUnlocked(s: Pick<SaveDataV2, 'stash' | 'codex' | 'mastery'>, ability: string): boolean {
  if (FIST_BASE.abilityPool!.includes(ability) || masteryUnlocks(s, ability)) return true;
  return carriersOf(ability).some((u) => (s.codex['u:' + u] ?? 0) > 0 || s.stash.some((i) => i.unit === u));
}
const okPair = (pool: readonly string[], p: unknown): p is [string, string] =>
  Array.isArray(p) && p.length === 2 && p[0] !== p[1] && pool.includes(p[0] as string) && pool.includes(p[1] as string);

/** The stored choice of an item or an empty hand, or null */
export function pickOf(s: Pick<SaveDataV2, 'abPick'>, it: Item | null, hand: HandSlot): string[] | null {
  const p = s.abPick[pickKey(it, hand)];
  return okPair(familyPool(it), p) ? [...p] : null;
}
/** The item with the chosen abilities (the item itself without a choice) */
export function withPick(s: Pick<SaveDataV2, 'abPick'>, it: Item): Item {
  if (!isWeaponSlot(it.slot)) return it;
  const p = pickOf(s, it, 'handR');
  return p ? { ...it, abilities: p } : it;
}
/** Only valid choices of owned weapons and of the two hands stay (load) */
export function sanitizePicks(raw: unknown, stash: readonly Item[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  for (const h of HAND_SLOTS) if (okPair(FIST_BASE.abilityPool!, r[h])) out[h] = [...(r[h] as string[])];
  for (const it of stash) { const k = 'u' + it.uid; if (okPair(familyPool(it), r[k])) out[k] = [...(r[k] as string[])]; }
  return out;
}

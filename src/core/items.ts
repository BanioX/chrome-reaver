/**
 * Pure item helpers (design 1.2; Teil 3.1b, E-082): values of a found unit, its tags, its effects and validation
 * against the data. Build time only (kit, compare card, collection, wiki); never in the world step.
 *
 * Item stats = base stats of its base (x the unit's power where STAT_DEFS says `scales`) + the unit's fixed bonus.
 * Everything is read from the unit's row (src/data/units.ts), never stored in the item.
 */
import type { Item, ModDef, SlotId, StatId, Stats, Tag } from './types';
import { PRIMARY_SLOTS, SLOT_IDS } from './types';
import { statDef, isStatId } from '../data/stats';
import { findBase } from '../data/bases';
import { findAbility } from '../data/abilities';
import { isMaker } from '../data/makers';
import { findMod } from '../data/modlist';
import { findUnitFx } from '../data/units';
import { unitOf } from './units';

// --- numbers ---

/** Weapon hit / ability reference factor of an item: the power of its unit (unknown unit: 1) */
export const itemFactor = (item: Pick<Item, 'unit'>): number => unitOf(item)?.power ?? 1;

/** Base stats of an item (scaled per STAT_DEFS with the unit's power); unknown base = no stats */
export function itemBaseStats(item: Item): Partial<Stats> {
  const base = findBase(item.base);
  const out: Partial<Stats> = {};
  if (!base) return out;
  const pw = itemFactor(item);
  for (const k in base.stats) {
    if (!isStatId(k)) continue;
    const v = base.stats[k as StatId] ?? 0;
    out[k as StatId] = v * (statDef(k as StatId).scales ? pw : 1);
  }
  return out;
}

/** The fixed number effect of the item's unit */
export function itemBonusStats(item: Item): Partial<Stats> {
  return { ...(unitOf(item)?.bonus ?? {}) };
}

/** All stat contributions of an item: base stats + the unit's bonus (summed per stat id, before stacking rules) */
export function itemStats(item: Item): Partial<Stats> {
  const out = itemBaseStats(item);
  const ps = itemBonusStats(item);
  for (const k in ps) out[k as StatId] = (out[k as StatId] ?? 0) + (ps[k as StatId] ?? 0);
  return out;
}

// --- abilities, effects, tags ---

/** Ability ids of an item: signature = the base's fixed abilities, otherwise the unit's (unknown ids dropped) */
export function itemAbilities(item: Item): string[] {
  const base = findBase(item.base);
  if (base?.sig) return [...base.sig.abilities];
  return (item.abilities ?? unitOf(item)?.abilities ?? []).filter((a) => !!findAbility(a));
}

/** The acting effect of the item's unit (Teil 3.1b), if any */
export function unitFx(item: Pick<Item, 'unit'>): ModDef | null {
  const id = unitOf(item)?.fx;
  return id ? findUnitFx(id) ?? null : null;
}

/** Signature passive of the item's base (ModDef), if any */
export function sigMod(item: Item): ModDef | null {
  const m = findBase(item.base)?.sig?.mod;
  return m ? findMod(m) ?? null : null;
}

/** Union of ability tags and effect tags */
export function itemTags(item: Item): Tag[] {
  const set = new Set<Tag>();
  for (const a of itemAbilities(item)) for (const t of findAbility(a)?.tags ?? []) set.add(t);
  for (const m of [unitFx(item), sigMod(item)]) if (m) for (const t of m.tags) set.add(t);
  return [...set];
}

// --- validation ---

/** Problems of an item against the data (empty = valid). Never throws; buildKit skips what is unknown. */
export function validateItem(item: Item): string[] {
  const err: string[] = [];
  const u = unitOf(item);
  if (!u) return [`unknown unit ${item.unit}`];
  const base = findBase(item.base);
  if (!base) return [`unknown base ${item.base}`];
  if (u.base !== item.base) err.push(`base ${item.base} != unit base ${u.base}`);
  if (u.maker !== item.maker) err.push(`maker ${item.maker} != unit maker ${u.maker}`);
  if (base.slot !== item.slot) err.push(`slot ${item.slot} != base slot ${base.slot}`);
  if (!(SLOT_IDS as readonly string[]).includes(item.slot)) err.push(`unknown slot ${item.slot}`);
  if (!isMaker(item.maker)) err.push(`unknown maker ${item.maker}`);
  if (!base.sig) {
    for (const a of item.abilities ?? []) {
      if (!findAbility(a)) err.push(`unknown ability ${a}`);
      else if (!base.abilityPool?.includes(a)) err.push(`ability ${a} not in pool of ${base.id}`);
    }
    if ((item.abilities ?? []).length && !base.abilityPool) err.push(`${base.id} has no abilities`);
  }
  return err;
}

/** True for primary slots */
export const isPrimarySlot = (s: SlotId): boolean => (PRIMARY_SLOTS as readonly string[]).includes(s);

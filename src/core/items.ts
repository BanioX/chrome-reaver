/**
 * Pure item helpers (design 1.2): stats of an item, its tags, its effective legend, rarity rules and validation
 * against the data. Build time only (kit, compare card, stash, wiki); never in the world step.
 *
 * Item stats = base stats x qualityMul(quality) x (1 + RANK_BASE * rank) x power(gs) (only where STAT_DEFS says
 * `scales`) + properties (lerp(range, roll), x power(gs) where the property scales). Quality never touches
 * properties, rolls never touch base stats.
 */
import type { Item, ModDef, PropDef, Rarity, SlotId, StatId, Stats, Tag } from './types';
import { RARITIES, PRIMARY_SLOTS, SLOT_IDS } from './types';
import { LEGEND_TIERS, PROP_COUNT, RANK_BASE, power, qualityMul } from '../data/balance';
import { statDef, isStatId } from '../data/stats';
import { findBase } from '../data/bases';
import { findProp } from '../data/props';
import { findAbility } from '../data/abilities';
import { findLegend } from '../data/legends';
import { isMaker } from '../data/makers';
import { findMod } from '../data/modlist';

// --- rarity rules ---

/** Number of properties an item of this rarity carries */
export const propCount = (r: Rarity): number => PROP_COUNT[r];
/** Legendary and ancient items carry a legend */
export const hasLegendSlot = (r: Rarity): boolean => r === 'legendary' || r === 'ancient';
/** Rarity order (normal < reinforced < rare < legendary < signature < set < ancient); for "at least" checks */
export const rarityRank = (r: Rarity): number => RARITIES.indexOf(r);

// --- numbers ---

/** Multiplier of an item's base stats and weapon hit: quality x rank (gs scaling is separate: power(gs)) */
export const baseMul = (item: Pick<Item, 'quality'>, rank = 0): number => qualityMul(item.quality) * (1 + RANK_BASE * rank);
/** Weapon hit / ability reference factor of an item: power(gs) x quality x rank */
export const itemFactor = (item: Pick<Item, 'gs' | 'quality'>, rank = 0): number => power(item.gs) * baseMul(item, rank);

/** Value of one property at a roll (0..1) and item level */
export function propValue(p: PropDef, roll: number, gs: number): number {
  const r = Math.max(0, Math.min(1, roll));
  const v = p.range[0] + (p.range[1] - p.range[0]) * r;
  return p.scales ? v * power(gs) : v;
}

/** Base stats of an item (scaled per STAT_DEFS, quality, rank); unknown base = no stats */
export function itemBaseStats(item: Item, rank = 0): Partial<Stats> {
  const base = findBase(item.base);
  const out: Partial<Stats> = {};
  if (!base) return out;
  const m = baseMul(item, rank), pw = power(item.gs);
  for (const k in base.stats) {
    if (!isStatId(k)) continue;
    const v = base.stats[k as StatId] ?? 0;
    out[k as StatId] = v * m * (statDef(k as StatId).scales ? pw : 1);
  }
  return out;
}

/** Stat contributions of the properties (unknown ids skipped) */
export function itemPropStats(item: Item): Partial<Stats> {
  const out: Partial<Stats> = {};
  for (const pr of item.props) {
    const p = findProp(pr.id);
    if (!p) continue;
    out[p.stat] = (out[p.stat] ?? 0) + propValue(p, pr.roll, item.gs);
  }
  return out;
}

/** All stat contributions of an item: base stats + properties (summed per stat id, before stacking rules) */
export function itemStats(item: Item, rank = 0): Partial<Stats> {
  const out = itemBaseStats(item, rank);
  const ps = itemPropStats(item);
  for (const k in ps) out[k as StatId] = (out[k as StatId] ?? 0) + (ps[k as StatId] ?? 0);
  return out;
}

// --- abilities, legends, tags ---

/** Ability ids of an item: signature = the base's fixed abilities, otherwise the rolled ones (unknown ids dropped) */
export function itemAbilities(item: Item): string[] {
  const base = findBase(item.base);
  if (base?.sig) return [...base.sig.abilities];
  return (item.abilities ?? []).filter((a) => !!findAbility(a));
}

/** Effective legend: imprint ?? legend; an imprint only counts when the legend belongs to the item's slot */
export function effectiveLegend(item: Item): { def: ModDef; tier: number } | null {
  if (item.imprint) {
    const d = findLegend(item.imprint.id);
    if (d && d.slot === item.slot) return { def: d, tier: item.imprint.tier };
  }
  if (item.legend) {
    const d = findLegend(item.legend.id);
    if (d) return { def: d, tier: item.legend.tier };
  }
  return null;
}

/** Signature passive of the item's base (ModDef), if any */
export function sigMod(item: Item): ModDef | null {
  const m = findBase(item.base)?.sig?.mod;
  return m ? findMod(m) ?? null : null;
}

/** Union of ability tags and effective legend tags (stash filters) */
export function itemTags(item: Item): Tag[] {
  const set = new Set<Tag>();
  for (const a of itemAbilities(item)) for (const t of findAbility(a)?.tags ?? []) set.add(t);
  const leg = effectiveLegend(item);
  if (leg) for (const t of leg.def.tags) set.add(t);
  const sm = sigMod(item);
  if (sm) for (const t of sm.tags) set.add(t);
  return [...set];
}

// --- validation ---

/** Problems of an item against the data (empty = valid). Never throws; buildKit skips what is unknown. */
export function validateItem(item: Item): string[] {
  const err: string[] = [];
  const base = findBase(item.base);
  if (!base) return [`unknown base ${item.base}`];
  if (base.slot !== item.slot) err.push(`slot ${item.slot} != base slot ${base.slot}`);
  if (!(SLOT_IDS as readonly string[]).includes(item.slot)) err.push(`unknown slot ${item.slot}`);
  if (!isMaker(item.maker)) err.push(`unknown maker ${item.maker}`);
  const isPart = ['head', 'torso', 'arms', 'legs', 'back'].includes(base.slot);
  if (isPart && base.family && item.maker !== base.family) err.push(`maker ${item.maker} != part maker ${base.family}`);
  if (!RARITIES.includes(item.rarity)) err.push(`unknown rarity ${item.rarity}`);
  if (base.sig && item.rarity !== 'signature') err.push('signature base needs rarity signature');
  if (!base.sig && item.rarity === 'signature') err.push('rarity signature needs a signature base');
  if (!Number.isFinite(item.gs) || item.gs < 1) err.push(`gs ${item.gs}`);
  if (!Number.isInteger(item.quality) || item.quality < 0 || item.quality > 100) err.push(`quality ${item.quality}`);
  if (RARITIES.includes(item.rarity) && item.props.length > propCount(item.rarity)) err.push(`too many props for ${item.rarity}`);
  const seen = new Set<string>();
  for (const pr of item.props) {
    const p = findProp(pr.id);
    if (!p) { err.push(`unknown prop ${pr.id}`); continue; }
    if (!p.slots.includes(item.slot)) err.push(`prop ${pr.id} not allowed on ${item.slot}`);
    if (seen.has(pr.id)) err.push(`prop ${pr.id} twice`);
    seen.add(pr.id);
    if (!(pr.roll >= 0 && pr.roll <= 1)) err.push(`prop ${pr.id} roll ${pr.roll}`);
  }
  if (!base.sig) {
    for (const a of item.abilities ?? []) {
      if (!findAbility(a)) err.push(`unknown ability ${a}`);
      else if (!base.abilityPool?.includes(a)) err.push(`ability ${a} not in pool of ${base.id}`);
    }
    if ((item.abilities ?? []).length && !base.abilityPool) err.push(`${base.id} has no abilities`);
  }
  const legs: [string, { id: string; tier: number } | undefined][] = [['legend', item.legend], ['imprint', item.imprint]];
  for (const [what, l] of legs) {
    if (!l) continue;
    const d = findLegend(l.id);
    if (!d) err.push(`unknown ${what} ${l.id}`);
    else if (d.slot !== item.slot) err.push(`${what} ${l.id} belongs to ${d.slot}`);
    if (!(l.tier >= LEGEND_TIERS[0] && l.tier <= LEGEND_TIERS[1])) err.push(`${what} tier ${l.tier}`);
  }
  if (item.legend && !hasLegendSlot(item.rarity)) err.push(`legend on rarity ${item.rarity}`);
  return err;
}

/** True for primary slots (legends, rank) */
export const isPrimarySlot = (s: SlotId): boolean => (PRIMARY_SLOTS as readonly string[]).includes(s);

/**
 * Modifier engine at build time (design 1.3): ModDef -> compiled stats, tag mods and effects, plus the text
 * generator. Only `scaled` is final here; the rest are contract stubs for the kit chain.
 */
import type { Item, ModDef, ScaledNum, Stats, Tag, CompiledEffect, CompiledTagMod } from './types';
import type { Lang } from '../i18n';

/** Resolve a ScaledNum at tier 1..5 and rank >= 0 */
export function scaled(v: ScaledNum, tier: number, rank = 0): number {
  if (typeof v === 'number') return v;
  const ti = (arr: readonly number[]): number => arr[Math.max(0, Math.min(arr.length - 1, tier - 1))] ?? 0;
  if (Array.isArray(v)) return ti(v as readonly number[]);
  const o = v as { base: readonly number[]; perRank: number };
  return ti(o.base) + o.perRank * rank;
}

/** A mod compiled at one (tier, rank) */
export interface CompiledMod {
  stats: Partial<Stats>;
  tagMods: CompiledTagMod[];
  effects: CompiledEffect[];
}

/** Compile one mod (legend tier = potency, star core tier = stars + rank, others tier 1) */
export function compileMod(mod: ModDef, tier: number, rank = 0): CompiledMod {
  void mod; void tier; void rank;
  throw new Error('compileMod: not implemented');
}

/** Tooltip/wiki text of a mod: one i18n template per action (`mod.a.<a>`), trigger prefix `mod.on.<trigger>` */
export function describeMod(mod: ModDef, tier: number, lang: Lang): string {
  void mod; void tier; void lang;
  throw new Error('describeMod: not implemented');
}

/** Union of ability tags and effective legend tags (pure; stash filters) */
export function itemTags(item: Item): Tag[] {
  void item;
  throw new Error('itemTags: not implemented');
}

/**
 * Modifier engine at build time (design 1.3): ModDef -> compiled stats, tag mods and effects, plus the text
 * generator. Runs once per buildKit (and in tooltips/wiki); nothing here is called from the world step.
 *
 * Damage numbers of actions (`dmg` of beam, blast, bolt, shots, mine) are multipliers of a reference hit: pass
 * `dmgRef` (the carrying item's reference hit, see kit.ts) and n0 becomes absolute base damage. describeMod shows
 * them as a percentage of weapon damage.
 */
import {
  ABILITY_FLAGS, ABILITY_PARAMS, ACTIONS, ACTION_LAYOUT, COND_TARGETS, DMG_IDX, FREE_WHATS, FROM_IDX, MARK_FROMS,
  PRIMARY_IDX, STATUS_IDX, TAG_IDX, TRIGGERS, oneParams, tagBit, zeroParams,
  type AbilityFlag, type Action, type CompiledEffect, type CompiledTagMod, type Cond, type EffectDef, type ModDef,
  type NumParam, type ScaledNum, type StatId, type Stats, type TagMod,
} from './types';
import { abilityIdx } from '../data/abilities';
import { MASTERY_FAMILIES } from '../data/mastery';
import { isStatId, statDef } from '../data/stats';
import { tl, hasIn, type Lang } from '../i18n';

export { itemTags } from './items';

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

/** Action fields that are damage multipliers (scaled by dmgRef) */
const DMG_FIELDS = new Set(['dmg']);
/** Defaults of optional action fields */
const FIELD_DEFAULT: Record<string, number> = { delay: 0, jumps: 0, chance: 1, count: 1 };
const SRC_IDX: Record<string, number> = { melee: 0, ranged: 1, core: 2 };

export const flagMask = (flags: readonly AbilityFlag[] | undefined): number => {
  let m = 0;
  if (flags) for (const f of flags) m |= 1 << ABILITY_FLAGS.indexOf(f);
  return m;
};

function compileTagMod(id: string, tm: TagMod, tier: number, rank: number): CompiledTagMod {
  const add = zeroParams(), mul = oneParams();
  for (const p of ABILITY_PARAMS) {
    const a = tm.add?.[p], m = tm.mul?.[p];
    if (a !== undefined) add[p] = scaled(a, tier, rank);
    if (m !== undefined) mul[p] = scaled(m, tier, rank);
  }
  return {
    mod: id, tags: tm.tag ? tagBit(tm.tag) : 0, ability: tm.ability ? abilityIdx(tm.ability) : -1,
    src: tm.from ? SRC_IDX[tm.from] : -1, add, mul, flags: flagMask(tm.flags),
  };
}

/** Index payload of an action (ACTION_LAYOUT[a].k) */
function actionK(act: Action): number {
  switch (act.a) {
    case 'beam': case 'blast': case 'bolt': case 'shots': case 'mine': return DMG_IDX[act.type];
    case 'status': return STATUS_IDX[act.id];
    case 'mark': return MARK_FROMS.indexOf(act.from);
    case 'cdCut': return act.tag ? TAG_IDX[act.tag] : -1;
    case 'free': return FREE_WHATS.indexOf(act.what);
    default: return -1;
  }
}
function actionRef(act: Action): string {
  const f = ACTION_LAYOUT[act.a].ref;
  return f ? String((act as unknown as Record<string, unknown>)[f] ?? '') : '';
}
/** Resolved numbers n0..n3 of an action (named by ACTION_LAYOUT[a].n) */
export function actionNums(act: Action, tier: number, rank = 0, dmgRef = 1): number[] {
  const rec = act as unknown as Record<string, ScaledNum | undefined>;
  return ACTION_LAYOUT[act.a].n.map((f) => {
    const raw = rec[f];
    const v = raw === undefined ? FIELD_DEFAULT[f] ?? 0 : scaled(raw, tier, rank);
    return DMG_FIELDS.has(f) ? v * dmgRef : v;
  });
}

function condTarget(c: Cond | undefined): number {
  if (!c?.target) return -1;
  const i = (COND_TARGETS as readonly string[]).indexOf(c.target);
  return i >= 0 ? i : COND_TARGETS.length + STATUS_IDX[c.target as keyof typeof STATUS_IDX];
}

function compileEffect(id: string, e: EffectDef, tier: number, rank: number, dmgRef: number): CompiledEffect {
  const c = e.cond;
  const n = actionNums(e.do, tier, rank, dmgRef);
  return {
    mod: id, on: TRIGGERS.indexOf(e.on),
    cTags: c?.tag ? tagBit(c.tag) : 0,
    cAbility: c?.ability ? abilityIdx(c.ability) : -1,
    cSlot: c?.slot ? PRIMARY_IDX[c.slot] : -1,
    cFrom: c?.from ? FROM_IDX[c.from] : -1,
    cFam: c?.fam ? (MASTERY_FAMILIES as readonly string[]).indexOf(c.fam) : -1,
    cN: c?.n ?? 0,
    cChance: c?.chance !== undefined ? scaled(c.chance, tier, rank) : 1,
    cIcd: c?.icd ?? 0,
    cBelow: c?.below ?? 0,
    cTarget: condTarget(c),
    cChargeFull: c?.self?.chargeFull ? 1 : 0, cExo: c?.self?.exo ? 1 : 0, cAbove: c?.self?.above ?? 0,
    act: ACTIONS.indexOf(e.do.a),
    n0: n[0] ?? 0, n1: n[1] ?? 0, n2: n[2] ?? 0, n3: n[3] ?? 0,
    k: actionK(e.do), ref: actionRef(e.do),
    count: 0, icdUntil: 0,
  };
}

/**
 * Compile one mod (legend tier = potency, star core tier = stars + rank, others tier 1). `dmgRef` turns action
 * damage multipliers into absolute base damage (1 = keep the multiplier).
 */
export function compileMod(mod: ModDef, tier: number, rank = 0, dmgRef = 1): CompiledMod {
  const stats: Partial<Stats> = {};
  if (mod.stats) for (const k in mod.stats) {
    const v = mod.stats[k as StatId];
    if (v !== undefined && isStatId(k)) stats[k] = scaled(v, tier, rank);
  }
  return {
    stats,
    tagMods: (mod.tagMods ?? []).map((tm) => compileTagMod(mod.id, tm, tier, rank)),
    effects: (mod.effects ?? []).map((e) => compileEffect(mod.id, e, tier, rank, dmgRef)),
  };
}

// --- text generator ---

const trim = (v: number, d = 1): string => String(Math.round(v * 10 ** d) / 10 ** d);
const pct = (v: number): string => `${trim(v * 100, 1)} %`;
const signed = (s: string, v: number): string => (v >= 0 ? '+' : '') + s;

/** Signed display of a stat CONTRIBUTION (not a final value) */
export function fmtStatDelta(id: StatId, v: number): string {
  const d = statDef(id);
  if (d.fmt === 'pct' || d.fmt === 'mul' || d.stack === 'mul') return signed(pct(v), v);
  if (d.fmt === 'sec') return signed(`${trim(v, 2)} s`, v);
  if (d.fmt === 'perSec') return signed(`${trim(v)}/s`, v);
  if (d.fmt === 'px') return signed(`${Math.round(v)} px`, v);
  return signed(String(Math.round(v)), v);
}

const PCT_FIELDS = new Set(['dmg', 'pct', 'bonus', 'chance']);
const SEC_FIELDS = new Set(['dur', 't', 's', 'life', 'delay']);
const INT_FIELDS = new Set(['r', 'range', 'force', 'count', 'jumps', 'n']);

class Describer {
  missing: string[] = [];
  constructor(readonly lang: Lang) {}
  t(key: string, p?: Record<string, string | number>): string {
    if (!hasIn(this.lang, key)) this.missing.push(key);
    return tl(this.lang, key, p);
  }
  action(act: Action, tier: number): string {
    const lay = ACTION_LAYOUT[act.a];
    const nums = actionNums(act, tier);
    const p: Record<string, string> = {};
    lay.n.forEach((f, i) => {
      const v = nums[i];
      p[f] = PCT_FIELDS.has(f) ? pct(v) : SEC_FIELDS.has(f) ? trim(v) : INT_FIELDS.has(f) ? String(Math.round(v)) : trim(v, 2);
    });
    const rec = act as unknown as Record<string, unknown>;
    if (lay.k) {
      const v = rec[lay.k] as string | undefined;
      p[lay.k] = act.a === 'status' ? this.t(`state.${v}`)
        : act.a === 'mark' ? this.t(`mod.from.${v}`)
        : act.a === 'free' ? this.t(`mod.free.${v}`)
        : act.a === 'cdCut' ? (v ? this.t(`tag.${v}`) : this.t('mod.tag.any'))
        : this.t(`dt.${v}`);
    }
    if (lay.ref) {
      const v = rec[lay.ref] as string;
      p[lay.ref] = act.a === 'summon' ? this.t(`sum.${v}`) : this.t(`buff.${v}`);
    }
    return this.t(`mod.a.${act.a}`, p);
  }
  cond(c: Cond | undefined, tier: number): string[] {
    if (!c) return [];
    const out: string[] = [];
    if (c.n) out.push(this.t('mod.c.n', { n: c.n }));
    if (c.chance !== undefined) out.push(this.t('mod.c.chance', { chance: pct(scaled(c.chance, tier)) }));
    if (c.tag) out.push(this.t('mod.c.tag', { tag: this.t(`tag.${c.tag}`) }));
    if (c.ability) out.push(this.t('mod.c.ability', { ability: this.t(`ab.${c.ability}.name`) }));
    if (c.slot) out.push(this.t('mod.c.slot', { slot: this.t(`slot.${c.slot}`) }));
    if (c.fam) out.push(this.t(`w.${c.fam}`));
    if (c.from) out.push(this.t('mod.c.from', { from: this.t(`mod.cf.${c.from}`) }));
    if (c.below) out.push(this.t('mod.c.below', { below: pct(c.below) }));
    if (c.target) {
      const tg = (COND_TARGETS as readonly string[]).includes(c.target) ? this.t(`mod.ct.${c.target}`) : this.t(`state.${c.target}`);
      out.push(this.t('mod.c.target', { target: tg }));
    }
    if (c.self?.chargeFull) out.push(this.t('mod.c.chargeFull'));
    if (c.self?.exo) out.push(this.t('mod.c.exo'));
    if (c.self?.above) out.push(this.t('mod.c.above', { above: pct(c.self.above) }));
    if (c.icd) out.push(this.t('mod.c.icd', { icd: trim(c.icd) }));
    return out;
  }
  tagMod(tm: TagMod, tier: number): string {
    const target = tm.ability ? this.t(`ab.${tm.ability}.name`)
      : tm.tag ? this.t('mod.tm.tag', { tag: this.t(`tag.${tm.tag}`) })
      : this.t(`mod.tm.from.${tm.from ?? 'any'}`);
    const ch: string[] = [];
    for (const p of ABILITY_PARAMS) {
      const a = tm.add?.[p], m = tm.mul?.[p];
      const name = (): string => this.t(`mod.p.${p}`);
      if (a !== undefined) {
        const v = scaled(a, tier);
        const isMul = p === 'dmg' || p === 'posture' || p === 'statusChance';
        ch.push(this.t('mod.tm.add', { param: name(), v: isMul ? signed(pct(v), v) : signed(trim(v, 2), v) }));
      }
      if (m !== undefined) {
        const v = scaled(m, tier);
        ch.push(this.t('mod.tm.mul', { param: name(), v: signed(pct(v - 1), v - 1) }));
      }
    }
    for (const f of tm.flags ?? []) ch.push(this.t(`mod.flag.${f}`));
    return this.t('mod.tm', { target, changes: ch.join(', ') });
  }
  mod(mod: ModDef, tier: number): string {
    const parts: string[] = [];
    if (mod.stats) for (const k in mod.stats) {
      const v = mod.stats[k as StatId];
      if (v === undefined || !isStatId(k)) continue;
      parts.push(this.t('mod.stat', { stat: this.t(`stat.${k}`), v: fmtStatDelta(k, scaled(v, tier)) }));
    }
    for (const tm of mod.tagMods ?? []) parts.push(this.tagMod(tm, tier));
    for (const e of mod.effects ?? []) {
      const cs = this.cond(e.cond, tier);
      const on = this.t(`mod.on.${e.on}`) + (cs.length ? ` (${cs.join(', ')})` : '');
      parts.push(`${on}: ${this.action(e.do, tier)}`);
    }
    return parts.join(' ');
  }
}

/** Text of a mod plus every i18n key that was missing in that language (tests, wiki check) */
export function describeModStrict(mod: ModDef, tier: number, lang: Lang): { text: string; missing: string[] } {
  const d = new Describer(lang);
  const text = d.mod(mod, tier);
  return { text, missing: d.missing };
}

/** Tooltip/wiki text of a mod: one i18n template per action (`mod.a.<a>`), trigger prefix `mod.on.<trigger>` */
export function describeMod(mod: ModDef, tier: number, lang: Lang): string {
  return describeModStrict(mod, tier, lang).text;
}

/** Names of the numeric params (for UIs listing compiled tag mods) */
export const PARAM_KEYS: readonly string[] = ABILITY_PARAMS.map((p: NumParam) => `mod.p.${p}`);

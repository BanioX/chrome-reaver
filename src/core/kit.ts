/**
 * Kit builder (design 1.6): pure. Compiles frame, items (base stats x power(gs) x quality x rank, props, abilities,
 * effective legend = imprint ?? legend), mods and tag mods into a Kit, applies caps once at the end
 * (STAT_DEFS). Empty slots are legal (the starter body is a bare prototype). The world reads ONLY the kit.
 *
 * Stat stacking: contributions are collected per stat; 'add' stats = base + sum, 'mul' stats = base x prod(1 + c);
 * then soft cap and clamp (capStat). Applied sources: frame stats, frame passive, item base stats and properties,
 * effective legends, signature passives, codex bonus. Accepted but not applied yet (no rules defined): cores,
 * socketed, mastery, calib, protocols, rules, exo.
 *
 * Abilities: final params = ((p + sum tagMod.add) x prod tagMod.mul); dmg and posture are multipliers until the end,
 * then x the reference hit of the source weapon (melee: weapon hit / chain posture x postureMul; ranged:
 * RANGED_ABILITY_REF / POSTURE_DMG.chain; both x itemFactor). Per contract (types/kit.ts) attacker stats, cdr and
 * chargeCost are NOT applied here (world / applyDamage do that).
 */
import {
  ABILITY_KINDS, ABILITY_PARAMS, DMG_IDX, PRIMARY_IDX, SLOT_IDS, STATUS_IDX, TRIGGERS, tagMask, zeroParams,
  type AbilityParams, type BaseDef, type BodyLook, type CompiledAbility, type CompiledEffect, type CompiledTagMod,
  type FrameId, type Item, type Kit, type KitCtx, type KitGun, type KitMelee, type LookPart, type LookWeapon,
  type ModDef, type PrimarySlot, type SlotId, type StatId, type Stats, type AbilityDef,
} from './types';
import { CHARGE_GAIN, POSTURE_DMG, RANGED_ABILITY_REF, WEAPON_BASE } from '../data/balance';
import { STAT_DEFS, capStat, isStatId } from '../data/stats';
import { findBase } from '../data/bases';
import { meleeFamily } from '../data/weapons';
import { findAbility, abilityIdx } from '../data/abilities';
import { frameDef } from '../data/frames';
import { findMod } from '../data/modlist';
import { compileMod, flagMask } from './mods';
import { effectiveLegend, itemAbilities, itemFactor, itemStats, sigMod } from './items';

/** Empty context for a frame (phase 2 passes empty records for rank, cores, mastery ...) */
export function emptyKitCtx(frame: FrameId): KitCtx {
  return { frame, items: {}, rank: {}, cores: [], socketed: [], mastery: {}, calib: {}, codexBonus: {}, protocols: [], rules: [] };
}

/** Collects stat contributions, then resolves stacking and caps */
class StatSum {
  add = new Map<StatId, number>();
  mulc = new Map<StatId, number>();
  push(s: Partial<Stats>): void {
    for (const k in s) {
      const v = s[k as StatId];
      if (v === undefined || !isStatId(k)) continue;
      this.add.set(k, (this.add.get(k) ?? 0) + v);
      this.mulc.set(k, (this.mulc.get(k) ?? 1) * (1 + v));
    }
  }
  resolve(): Stats {
    const out = {} as Stats;
    for (const d of STAT_DEFS) {
      const v = d.stack === 'mul' ? d.base * (this.mulc.get(d.id) ?? 1) : d.base + (this.add.get(d.id) ?? 0);
      out[d.id] = capStat(d, v);
    }
    return out;
  }
}

const BODY = ['head', 'torso', 'arms', 'legs', 'back'] as const;
const SRC: Record<AbilityDef['from'], 0 | 1 | 2> = { melee: 0, ranged: 1, core: 2 };

/** Reference hit and posture of a weapon item for its abilities (and legend action damage) */
function weaponRef(base: BaseDef, item: Item, rank: number): { dmg: number; posture: number } {
  const f = itemFactor(item, rank);
  if (base.slot === 'melee' && base.melee) {
    const fam = meleeFamily(base);
    return { dmg: fam.dmg * f, posture: POSTURE_DMG.chain * fam.postureMul };
  }
  return { dmg: RANGED_ABILITY_REF * f, posture: POSTURE_DMG.chain };
}

function matches(tm: CompiledTagMod, a: { idx: number; tags: number; src: number }): boolean {
  if (tm.ability >= 0 && tm.ability !== a.idx) return false;
  if (tm.src >= 0 && tm.src !== a.src) return false;
  if (tm.tags !== 0 && (tm.tags & a.tags) === 0) return false;
  return tm.ability >= 0 || tm.src >= 0 || tm.tags !== 0;
}

function applyParams(p: Partial<AbilityParams>, mods: CompiledTagMod[], ref: { dmg: number; posture: number }): AbilityParams {
  const out = zeroParams();
  for (const k of ABILITY_PARAMS) {
    let v = p[k] ?? 0;
    let mul = 1;
    for (const m of mods) { v += m.add[k]; mul *= m.mul[k]; }
    v *= mul;
    if (k === 'dmg') v *= ref.dmg;
    else if (k === 'posture') v *= ref.posture;
    else if (k === 'count' || k === 'pierce') v = Math.round(v);
    out[k] = v;
  }
  return out;
}

/** Compile one ability for a button slot from its source item (tag mods already collected) */
export function compileAbility(
  def: AbilityDef, slot: number, itemUid: number, ref: { dmg: number; posture: number }, tagMods: CompiledTagMod[],
): CompiledAbility {
  const idx = abilityIdx(def.id), src = SRC[def.from], tags = tagMask(def.tags);
  const mine = tagMods.filter((m) => matches(m, { idx, tags, src }));
  let flags = flagMask(def.flags);
  for (const m of mine) flags |= m.flags;
  const gain = def.gain ?? (def.from === 'melee' ? CHARGE_GAIN.abilityPerTarget : 0);
  return {
    ...applyParams(def.p, mine, ref),
    id: def.id, idx, slot, src, kind: ABILITY_KINDS.indexOf(def.kind), tags, dmgType: DMG_IDX[def.dmgType],
    status: def.status ? STATUS_IDX[def.status] : -1, flags,
    cd: def.cd, cost: def.cost, gain, gainCap: gain > 0 ? CHARGE_GAIN.abilityCastMax : 0,
    lock: def.lock, anim: def.anim,
    then: def.then ? { ...applyParams(def.then.p, mine, ref), kind: ABILITY_KINDS.indexOf(def.then.kind), delay: def.then.delay ?? 0 } : null,
    item: itemUid,
  };
}

export function buildKit(ctx: KitCtx): Kit {
  const frame = frameDef(ctx.frame);
  const sum = new StatSum();
  sum.push(frame.stats);
  sum.push(ctx.codexBonus);

  // valid equipped items per slot (unknown base or wrong slot = empty)
  const items: Partial<Record<SlotId, { item: Item; base: BaseDef; rank: number }>> = {};
  for (const s of SLOT_IDS) {
    const it = ctx.items[s];
    const base = it ? findBase(it.base) : undefined;
    if (!it || !base || base.slot !== s) continue;
    const rank = s in PRIMARY_IDX ? ctx.rank[s as PrimarySlot] ?? 0 : 0;
    items[s] = { item: it, base, rank };
    sum.push(itemStats(it, rank));
  }

  // mods: frame passive, effective legends, signature passives
  const mods: { def: ModDef; tier: number; ref: number }[] = [];
  const fp = findMod(frame.passive);
  if (fp) mods.push({ def: fp, tier: 1, ref: RANGED_ABILITY_REF });
  for (const s of SLOT_IDS) {
    const e = items[s];
    if (!e) continue;
    const ref = weaponRef(e.base, e.item, e.rank).dmg;
    const leg = effectiveLegend(e.item);
    if (leg) mods.push({ def: leg.def, tier: leg.tier, ref });
    const sm = sigMod(e.item);
    if (sm) mods.push({ def: sm, tier: 1, ref });
  }
  const effects: CompiledEffect[][] = TRIGGERS.map(() => []);
  const tagMods: CompiledTagMod[] = [];
  for (const m of mods) {
    const c = compileMod(m.def, m.tier, 0, m.ref);
    sum.push(c.stats);
    tagMods.push(...c.tagMods);
    for (const e of c.effects) if (e.on >= 0) effects[e.on].push(e);
  }
  const stats = sum.resolve();

  // weapons
  let melee: KitMelee | null = null, gun: KitGun | null = null;
  const me = items.melee;
  if (me?.base.melee) {
    const fam = meleeFamily(me.base);
    melee = {
      base: me.base.id, item: me.item.uid, moves: me.base.melee, dmg: fam.dmg * itemFactor(me.item, me.rank),
      posture: POSTURE_DMG.chain, dmgType: DMG_IDX[fam.dmgType], speed: fam.chainT / WEAPON_BASE.blade.chainT, postureMul: fam.postureMul,
    };
  }
  const ra = items.ranged;
  if (ra?.base.gun) {
    const g = ra.base.gun;
    gun = { base: ra.base.id, item: ra.item.uid, def: g, dmg: g.dmg * itemFactor(ra.item, ra.rank), posture: g.posture, dmgType: DMG_IDX[g.dmgType] };
  }

  // abilities: melee item -> buttons 0,1; ranged item -> 2,3
  const abilities: (CompiledAbility | null)[] = [null, null, null, null];
  const fill = (e: { item: Item; base: BaseDef; rank: number } | undefined, first: number): void => {
    if (!e) return;
    const ref = weaponRef(e.base, e.item, e.rank);
    const ids = itemAbilities(e.item).slice(0, 2);
    ids.forEach((id, i) => {
      const def = findAbility(id);
      if (def) abilities[first + i] = compileAbility(def, first + i, e.item.uid, ref, tagMods);
    });
  };
  fill(items.melee, 0);
  fill(items.ranged, 2);

  const kitItems: Partial<Record<SlotId, number>> = {};
  for (const s of SLOT_IDS) if (items[s]) kitItems[s] = items[s]!.item.uid;

  const dash = { ...frame.dash, dist: frame.dash.dist * (stats.dashDist / STAT_DEFS.find((d) => d.id === 'dashDist')!.base) };

  return {
    frame: frame.id, species: frame.species, dash, stats, melee, gun, abilities, ult: null, effects, tagMods,
    mods: mods.map((m) => ({ id: m.def.id, tier: m.tier })), items: kitItems,
    look: bodyLook(ctx.frame, ctx.items),
  };
}

/** Plain look data of a body (consumed by src/art; no art imports here) */
export function bodyLook(frame: FrameId, items: Partial<Record<SlotId, Item>>): BodyLook {
  const f = frameDef(frame);
  const part = (s: SlotId): LookPart | null => {
    const it = items[s], b = it && findBase(it.base);
    return it && b && b.slot === s ? { model: b.model, maker: it.maker, rarity: it.rarity } : null;
  };
  const weapon = (s: 'melee' | 'ranged'): LookWeapon | null => {
    const it = items[s], b = it && findBase(it.base);
    if (!it || !b || b.slot !== s) return null;
    const poseClass = b.melee?.poseClass ?? b.gun?.poseClass ?? (s === 'melee' ? '1h' : 'gun1h');
    return { model: b.model, maker: it.maker, rarity: it.rarity, poseClass, mount: b.mount ?? 'hand' };
  };
  const parts = {} as BodyLook['parts'];
  for (const s of BODY) parts[s] = part(s);
  return { frame, species: f.species, parts, melee: weapon('melee'), ranged: weapon('ranged') };
}

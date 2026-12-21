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
  ABILITY_KINDS, ABILITY_PARAMS, DMG_IDX, EQUIP_SLOTS, PRIMARY_IDX, HAND_SLOTS, STATUS_IDX, TRIGGERS, fitsSlot, isWeaponSlot, tagMask, zeroParams,
  type AbilityParams, type BaseDef, type BodyLook, type CompiledAbility, type CompiledEffect, type CompiledTagMod,
  type EquipSlot, type FrameId, type Item, type Kit, type KitCtx, type KitHand, type KitMelee, type LookPart,
  type LookWeapon, type ModDef, type PrimarySlot, type StatId, type Stats, type AbilityDef,
} from './types';
import { CHARGE_GAIN, FIST_FRAME, POSTURE_DMG, RANGED_ABILITY_REF, WEAPON_BASE } from '../data/balance';
import { STAT_DEFS, capStat, isStatId } from '../data/stats';
import { findBase } from '../data/bases';
import { FIST_BASE, meleeFamily } from '../data/weapons';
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
interface Equipped { item: Item; base: BaseDef; rank: number }

/** Melee hand of a base at an item factor (fist: FIST_BASE, item 0) */
function meleeOf(base: BaseDef, item: number, f: number): KitMelee {
  const fam = meleeFamily(base);
  return {
    base: base.id, item, moves: base.melee!, dmg: fam.dmg * f,
    posture: POSTURE_DMG.chain, dmgType: DMG_IDX[fam.dmgType], speed: fam.chainT / WEAPON_BASE.blade.chainT, postureMul: fam.postureMul,
  };
}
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
  def: AbilityDef, slot: number, itemUid: number, ref: { dmg: number; posture: number }, tagMods: CompiledTagMod[], hand = -1,
): CompiledAbility {
  const idx = abilityIdx(def.id), src = SRC[def.from], tags = tagMask(def.tags);
  const mine = tagMods.filter((m) => matches(m, { idx, tags, src }));
  let flags = flagMask(def.flags);
  for (const m of mine) flags |= m.flags;
  const gain = def.gain ?? (def.from === 'melee' ? CHARGE_GAIN.abilityPerTarget : 0);
  return {
    ...applyParams(def.p, mine, ref),
    id: def.id, idx, slot, src, hand, kind: ABILITY_KINDS.indexOf(def.kind), tags, dmgType: DMG_IDX[def.dmgType],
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

  // valid equipped items per equip slot (unknown base or a slot it does not fit = empty); weapons fit either hand
  const items: Partial<Record<EquipSlot, Equipped>> = {};
  for (const s of EQUIP_SLOTS) {
    const it = ctx.items[s];
    const base = it ? findBase(it.base) : undefined;
    if (!it || !base || !fitsSlot(base.slot, s)) continue;
    const rank = base.slot in PRIMARY_IDX ? ctx.rank[base.slot as PrimarySlot] ?? 0 : 0;
    items[s] = { item: it, base, rank };
    sum.push(itemStats(it, rank));
  }

  // mods: frame passive, effective legends, signature passives
  const mods: { def: ModDef; tier: number; ref: number }[] = [];
  const fp = findMod(frame.passive);
  if (fp) mods.push({ def: fp, tier: 1, ref: RANGED_ABILITY_REF });
  for (const s of EQUIP_SLOTS) {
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

  // hands (R1, R2): a weapon item, else the fist; the fist hits with the arms part's factor (frame fist without one)
  const arms = items.arms;
  const fistF = arms ? itemFactor(arms.item, arms.rank) : itemFactor(FIST_FRAME);
  const hands = HAND_SLOTS.map((h): KitHand => {
    const e = items[h];
    if (e?.base.gun) {
      const g = e.base.gun;
      return { melee: null, gun: { base: e.base.id, item: e.item.uid, def: g, dmg: g.dmg * itemFactor(e.item, e.rank), posture: g.posture, dmgType: DMG_IDX[g.dmgType] }, fist: false };
    }
    if (e?.base.melee) return { melee: meleeOf(e.base, e.item.uid, itemFactor(e.item, e.rank)), gun: null, fist: false };
    return { melee: meleeOf(FIST_BASE, 0, fistF), gun: null, fist: true };
  }) as [KitHand, KitHand];
  const melee = hands[0].melee ?? hands[1].melee, gun = hands[1].gun ?? hands[0].gun;

  // abilities: right hand -> buttons 0,1; left hand -> 2,3. A second weapon of the same family (two blades, two fists)
  // swaps abilities the first hand already carries for unused ones of the family pool (R5: two hammers, four hammer
  // abilities); the fist takes them from its own family list.
  const abilities: (CompiledAbility | null)[] = [null, null, null, null];
  const used = new Set<string>();
  HAND_SLOTS.forEach((h, hi) => {
    const e = items[h], first = hi * 2;
    const base = e && (e.base.melee || e.base.gun) ? e.base : FIST_BASE;
    const ref = e && base !== FIST_BASE ? weaponRef(e.base, e.item, e.rank) : { dmg: WEAPON_BASE.fist.dmg * fistF, posture: POSTURE_DMG.chain * WEAPON_BASE.fist.postureMul };
    const pool = base.sig ? [] : base.abilityPool ?? [];
    let ids = e && base !== FIST_BASE ? itemAbilities(e.item).slice(0, 2) : pool.slice(0, 2);
    if (!base.sig) {
      const taken = new Set([...used, ...ids]);
      ids = ids.map((id) => {
        if (!used.has(id)) return id;
        const alt = pool.find((x) => !taken.has(x));
        if (alt) taken.add(alt);
        return alt ?? id;
      });
    }
    ids.forEach((id, i) => {
      const def = findAbility(id);
      if (def) abilities[first + i] = compileAbility(def, first + i, e && base !== FIST_BASE ? e.item.uid : 0, ref, tagMods, hi);
      used.add(id);
    });
  });

  const kitItems: Partial<Record<EquipSlot, number>> = {};
  for (const s of EQUIP_SLOTS) if (items[s]) kitItems[s] = items[s]!.item.uid;

  const dash = { ...frame.dash, dist: frame.dash.dist * (stats.dashDist / STAT_DEFS.find((d) => d.id === 'dashDist')!.base) };

  return {
    frame: frame.id, species: frame.species, dash, stats, hands, melee, gun, abilities, ult: null, effects, tagMods,
    mods: mods.map((m) => ({ id: m.def.id, tier: m.tier })), items: kitItems,
    look: bodyLook(ctx.frame, ctx.items),
  };
}

/**
 * Plain look data of a body (consumed by src/art; no art imports here). Until the mirrored sets of part 2.2 the figure
 * shows one melee weapon (the first melee hand) and one gun (the first gun hand); an empty hand shows the fist.
 */
export function bodyLook(frame: FrameId, items: Partial<Record<EquipSlot, Item>>): BodyLook {
  const f = frameDef(frame);
  const part = (s: 'head' | 'torso' | 'arms' | 'legs' | 'back'): LookPart | null => {
    const it = items[s], b = it && findBase(it.base);
    return it && b && b.slot === s ? { model: b.model, maker: it.maker, rarity: it.rarity } : null;
  };
  const weapon = (kind: 'melee' | 'ranged'): LookWeapon | null => {
    for (const h of kind === 'melee' ? HAND_SLOTS : [...HAND_SLOTS].reverse()) {
      const it = items[h], b = it && findBase(it.base);
      if (!it || !b || b.slot !== kind || !isWeaponSlot(b.slot)) continue;
      const poseClass = b.melee?.poseClass ?? b.gun?.poseClass ?? (kind === 'melee' ? '1h' : 'gun1h');
      return { model: b.model, maker: it.maker, rarity: it.rarity, poseClass, mount: b.mount ?? 'hand' };
    }
    return null;
  };
  const parts = {} as BodyLook['parts'];
  for (const s of BODY) parts[s] = part(s);
  return { frame, species: f.species, parts, melee: weapon('melee'), ranged: weapon('ranged') };
}

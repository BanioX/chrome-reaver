/**
 * Field swap core (design 4.3): the nearest item on the floor within OFFER_REACH becomes an offer with its comparison
 * (compareItems: stat deltas and the kitPower score delta). Actions on an offer: equip at once (FIELD_SWAP_IFRAMES of
 * invulnerability, kit rebuilt, world.setKit keeps charge and unchanged cooldowns, fx 'equip' for the look change),
 * or take into the bag (no salvage by hand, R7). `compareCard` gives the data of the full compare card (both items,
 * deltas, abilities, the unit's acting effect through describeMod, «wird Schrott» when the find goes over the
 * collection cap). Pure: save in, save out; no DOM.
 */
import type { World } from './world';
import type { FieldItem } from './entities';
import type { EquipSlot, Item, ItemSeed, SaveDataV2, SlotId } from './types';
import { homeSlot } from './types';
import { compareItems, type ItemCompare, type StatDelta } from './power';
import { equip, kitCtxOf, pickupItem } from './meta';
import { kitOf } from './starter';
import { itemAbilities, sigMod, unitFx } from './items';
import { wouldScrap } from './units';
import { withPick } from './abpick';
import { describeMod } from './mods';
import { hasIn, tl, type Lang } from '../i18n';
import { FIELD_SWAP_IFRAMES, OFFER_REACH, REF_DPS, WEAPON_BASE } from '../data/balance';
import { buildKit } from './kit';
import type { Kit } from './types';

/** The current offer: the field item, its seed and the comparison with what is equipped in its slot */
export interface Offer {
  item: FieldItem;
  seed: ItemSeed;
  slot: SlotId;
  cmp: ItemCompare;
  /** one-line summary: kitPower score delta and the number of better / worse stats */
  score: number; better: number; worse: number;
  /** a duplicate over the collection cap: becomes scrap at the end of the mission («wird Schrott») */
  scrap: boolean;
}

/** Equipped item of a slot in the active build, or null; an item kind (melee, ranged) means its home hand */
export function equippedIn(save: SaveDataV2, slot: SlotId | EquipSlot): Item | null {
  const b = save.builds[save.activeBuild] ?? save.builds[0];
  const uid = b?.equip[slot === 'melee' || slot === 'ranged' ? targetSlot(save, slot) : slot];
  return uid ? save.stash.find((i) => i.uid === uid) ?? null : null;
}

/** Comparison of a seed against the active build (a temporary uid 0 item), in `hand` or its default place */
export function compareSeed(save: SaveDataV2, seed: ItemSeed, hand?: EquipSlot): ItemCompare {
  return compareItems(kitCtxOf(save), { ...seed, uid: 0 }, undefined, hand ?? targetSlot(save, seed.slot));
}
/** stats where less is better */
export const LOWER_BETTER: ReadonlySet<string> = new Set(['dmgTaken', 'chargeCost', 'shieldDelay', 'dashCd', 'spread', 'recoil']);
const isBetter = (d: StatDelta): boolean => (LOWER_BETTER.has(d.stat) ? d.to < d.from : d.to > d.from);

/** Nearest field item within reach of the player, or null */
export function nearestItem(w: World, reach = OFFER_REACH): FieldItem | null {
  const p = w.player;
  let best: FieldItem | null = null, bd = reach * reach;
  for (let i = 0; i < w.fieldItems.length; i++) {
    const q = w.fieldItems[i];
    if (!q.alive || !q.seed || q.z > 2) continue;
    const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}

/** Offer of the nearest item; reuses `prev` while the same item stays nearest (compareItems only on change) */
export function findOffer(w: World, save: SaveDataV2, prev: Offer | null): Offer | null {
  const q = nearestItem(w);
  if (!q || !q.seed) return null;
  if (prev && prev.item === q && prev.seed === q.seed) return prev;
  const cmp = compareSeed(save, q.seed);
  let better = 0, worse = 0;
  for (const d of cmp.deltas) if (isBetter(d)) better++; else worse++;
  return { item: q, seed: q.seed, slot: q.seed.slot, cmp, score: cmp.scoreDelta, better, worse, scrap: wouldScrap(save, q.seed) };
}

/** Lift the item off the floor (no bag entry by the world; the save takes it) */
function lift(q: FieldItem): ItemSeed | null {
  const s = q.seed;
  if (!q.alive || !s) return null;
  q.alive = false; q.seed = null;
  return s;
}

/**
 * Hand a found weapon goes to by default (quick equip; the card and the workbench let you choose, Teil 2.2): the hand
 * that holds the same kind, else an empty hand (a fist), else its home hand. Other items: their slot.
 */
export function targetSlot(save: SaveDataV2, slot: SlotId): EquipSlot {
  if (slot !== 'melee' && slot !== 'ranged') return homeSlot(slot);
  const b = save.builds[save.activeBuild] ?? save.builds[0];
  const kind = (h: EquipSlot): SlotId | null => save.stash.find((i) => i.uid === b?.equip[h])?.slot ?? null;
  const home = homeSlot(slot), other: EquipSlot = home === 'handR' ? 'handL' : 'handR';
  if (kind(home) === slot) return home;
  if (kind(other) === slot) return other;
  if (!kind(home)) return home;
  if (!kind(other)) return other;
  return home;
}

/** Equip at once: stash + bag, equip in the active build (a weapon in the chosen hand), kit rebuilt, i-frames */
export function equipOffer(w: World, save: SaveDataV2, o: Offer, hand?: EquipSlot): SaveDataV2 {
  const s = lift(o.item);
  if (!s) return save;
  const r = pickupItem(save, s);
  const weapon = s.slot === 'melee' || s.slot === 'ranged';
  const out = equip(r.save, r.uid, weapon && (hand === 'handR' || hand === 'handL') ? hand : targetSlot(save, s.slot));
  w.setKit(kitOf(out));
  const p = w.player;
  p.iframes = Math.max(p.iframes, w.real + FIELD_SWAP_IFRAMES);
  return out;
}
/** Take into the bag (stash) without equipping */
export function takeOffer(w: World, save: SaveDataV2, o: Offer): SaveDataV2 {
  const s = lift(o.item);
  if (!s) return save;
  w.fx.emit('pickup', o.item.x, o.item.y, 0, 1, 'item');
  return pickupItem(save, s).save;
}
/** One side of the compare card: the unit, its abilities and the text of its acting effect (or the signature's) */
export interface CardItem { item: ItemSeed; abilities: string[]; fx: string | null }
/** Data of the full compare card (design 4.3) */
export interface CompareCard {
  slot: SlotId;
  /** weapons: the hand the find goes to by default (the card offers both hands); null for other slots */
  hand: EquipSlot | null;
  find: CardItem;
  equipped: CardItem | null;
  /** per stat: from (equipped kit) -> to (with the find), better = green arrow */
  deltas: (StatDelta & { better: boolean })[];
  score: number;
  /** the find goes over the collection cap: it becomes scrap at the end of the mission (shown as «wird Schrott») */
  scrap: boolean;
  /** weapon finds: the weapon's own damage lines (per hit / shot, per second, charged shot), equipped -> find, so a
   *  weapon never reads "no change" while its power differs (lead note H4); empty for other slots */
  weapon: WeaponLine[];
}
/** One damage line of a weapon: key 'hit' | 'dps' | 'shot' | 'charged' (i18n card.w.<key>) */
export interface WeaponLine { key: 'hit' | 'dps' | 'shot' | 'charged'; from: number; to: number; better: boolean }

/** damage numbers of the weapon in hand `h` (0 right, 1 left; stats applied, against no particular enemy type) */
export function weaponNums(k: Kit, h: number): { hit: number; dps: number; shot: number; shotDps: number; strong: number } {
  const s = k.stats, m = k.hands[h].melee, g = k.hands[h].gun;
  const hit = m ? m.dmg * s.meleeDmg : 0;
  const dps = m ? m.dmg * (REF_DPS / WEAPON_BASE.blade.dmg) / m.speed * s.attackSpeed * s.meleeDmg : 0;
  const shot = g ? g.dmg * g.def.pellets * s.rangedDmg : 0;
  const shotDps = g ? shot * g.def.rate * s.fireRate : 0;
  return { hit, dps, shot, shotDps, strong: g ? shot * g.def.chargedMul : 0 };
}
/** the weapon lines of a find for the melee or ranged slot (rounded lines that do not change are dropped) */
function weaponLines(save: SaveDataV2, seed: ItemSeed, hand?: EquipSlot): WeaponLine[] {
  if (seed.slot !== 'melee' && seed.slot !== 'ranged') return [];
  const ctx = kitCtxOf(save), hd = hand ?? targetSlot(save, seed.slot), h = hd === 'handL' ? 1 : 0;
  const a = weaponNums(buildKit(ctx), h), b = weaponNums(buildKit({ ...ctx, items: { ...ctx.items, [hd]: { ...seed, uid: 0 } } }), h);
  const rows: [WeaponLine['key'], number, number][] = seed.slot === 'melee'
    ? [['hit', a.hit, b.hit], ['dps', a.dps, b.dps]]
    : [['shot', a.shot, b.shot], ['dps', a.shotDps, b.shotDps], ['charged', a.strong, b.strong]];
  const out: WeaponLine[] = [];
  for (const [key, from, to] of rows) if (Math.round(from * 10) !== Math.round(to * 10)) out.push({ key, from, to, better: to > from });
  return out;
}
/**
 * What a unit does, in one sentence (or its signature), null without one. Teil 3.2: the written sentence of the unit
 * (`u.<id>.fx`), because nobody reads the exact text of describeMod in three seconds; that one stays in the wiki and
 * is the fallback.
 */
export function unitText(it: Item, lang: Lang): string | null {
  const m = unitFx(it) ?? sigMod(it);
  const key = `u.${it.unit}.fx`;
  return !m ? null : hasIn(lang, key) ? tl(lang, key) : describeMod(m, 1, lang);
}
function cardItem(it: ItemSeed, lang: Lang): CardItem {
  const full: Item = { ...it, uid: 0 };
  return { item: it, abilities: itemAbilities(full), fx: unitText(full, lang) };
}
/** Full compare card of a seed against the active build (a weapon against the weapon in `hand`, else its default hand) */
export function compareCard(save: SaveDataV2, seed: ItemSeed, lang: Lang, hand?: EquipSlot): CompareCard {
  const weapon = seed.slot === 'melee' || seed.slot === 'ranged';
  const hd = weapon ? hand ?? targetSlot(save, seed.slot) : undefined;
  const cmp = compareSeed(save, seed, hd);
  const eq = equippedIn(save, hd ?? seed.slot);
  return {
    slot: seed.slot, hand: hd ?? null,
    find: cardItem(seed, lang), equipped: eq ? cardItem(withPick(save, eq), lang) : null,
    deltas: cmp.deltas.map((d) => ({ ...d, better: isBetter(d) })), score: cmp.scoreDelta, scrap: wouldScrap(save, seed),
    weapon: weaponLines(save, seed, hd),
  };
}

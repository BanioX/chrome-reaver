/**
 * Workbench core (Zielbild R6, R14; Teil 3.2), pure: the data of the one sheet every unit is shown with, and the
 * choice of the active abilities. The sheet answers one question: what happens when I put this into this slot?
 * It compares the active build before and after (the real `equip`, so a weapon that moves from the other hand leaves
 * a fist there), with the unit's own values next to those of the unit it replaces.
 */
import type { EquipSlot, HandSlot, Item, SaveDataV2, StatId } from './types';
import { HAND_SLOTS } from './types';
import { statDef } from '../data/stats';
import type { Lang } from '../i18n';
import { equip, unequip } from './meta';
import { LOWER_BETTER, equippedIn, unitText, weaponNums, type WeaponLine } from './fieldswap';
import { itemStats } from './items';
import { kitOf } from './starter';
import { kitPower } from './power';
import { abilityUnlocked, familyPool, pickKey, withPick } from './abpick';

const isHand = (s: EquipSlot): s is HandSlot => s === 'handR' || s === 'handL';
/** One value of the sheet; `was` = the same value of the unit it replaces (null: nothing to compare) */
export interface SheetRow {
  kind: 'weapon' | 'stat';
  key: WeaponLine['key'] | StatId;
  value: number;
  was: number | null;
  /** 1 better, -1 worse, 0 same or nothing to compare */
  dir: -1 | 0 | 1;
}
export interface UnitSheet {
  /** null = the empty hand (fist) */
  item: Item | null;
  slot: EquipSlot;
  /** it is what the slot holds right now */
  equipped: boolean;
  /** the other hand holds it right now */
  otherHand: boolean;
  /** active abilities: in the hand what the kit really uses, else the unit's (or the last choice) */
  abilities: string[];
  /** name and text of the acting effect, null without one */
  fx: string | null;
  /** power of the whole build with it, in percent of now */
  pct: number;
  rows: SheetRow[];
}
const dirOf = (key: string, v: number, was: number | null): -1 | 0 | 1 => {
  if (was === null || Math.abs(v - was) < 1e-6) return 0;
  return (v > was) === !LOWER_BETTER.has(key) ? 1 : -1;
};

/** The sheet of an owned item (or null = the fist) for a slot of the active build */
export function unitSheet(save: SaveDataV2, item: Item | null, slot: EquipSlot, lang: Lang): UnitSheet {
  const cur = equippedIn(save, slot), hand = isHand(slot) ? HAND_SLOTS.indexOf(slot) : -1;
  const equipped = (item?.uid ?? 0) === (cur?.uid ?? 0);
  const a = kitOf(save), b = equipped ? a : kitOf(item ? equip(save, item.uid, slot) : unequip(save, slot));
  const pa = kitPower(a).score, pb = kitPower(b).score;
  const rows: SheetRow[] = [];
  if (hand >= 0) {
    const x = weaponNums(b, hand), y = weaponNums(a, hand);
    // the same measure on both sides, else there is nothing to compare (a blade has no shot)
    const keys: [WeaponLine['key'], number, number][] = b.hands[hand].gun
      ? [['shot', x.shot, y.shot], ['dps', x.shotDps, y.shotDps || y.dps], ['charged', x.strong, y.strong]]
      : [['hit', x.hit, y.hit], ['dps', x.dps, y.dps || y.shotDps]];
    for (const [key, value, w] of keys) { const was = equipped || w <= 0 ? null : w; rows.push({ kind: 'weapon', key, value, was, dir: dirOf(key, value, was) }); }
  }
  const mine = item ? itemStats(item) : {}, theirs = !equipped && cur ? itemStats(cur) : {};
  const ids = new Set([...Object.keys(mine), ...Object.keys(theirs)]) as Set<StatId>;
  const stats: SheetRow[] = [];
  for (const id of ids) {
    const value = mine[id] ?? 0, was = equipped ? null : theirs[id] ?? 0;
    if (Math.abs(value) < 1e-9 && !was) continue;
    stats.push({ kind: 'stat', key: id, value, was, dir: dirOf(id, value, was) });
  }
  stats.sort((p, q) => Number(q.value !== 0) - Number(p.value !== 0) || statDef(p.key as StatId).id.localeCompare(statDef(q.key as StatId).id));
  rows.push(...stats);
  const shown = item ? withPick(save, item) : null;
  const abilities = equipped && hand >= 0
    ? a.abilities.slice(hand * 2, hand * 2 + 2).flatMap((x) => (x ? [x.id] : []))
    : hand >= 0 ? b.abilities.slice(hand * 2, hand * 2 + 2).flatMap((x) => (x ? [x.id] : [])) : [];
  return {
    item, slot, equipped, otherHand: !!item && hand >= 0 && equippedIn(save, HAND_SLOTS[1 - hand])?.uid === item.uid,
    abilities, fx: shown ? unitText(shown, lang) : null, pct: pa > 0 ? Math.round((pb / pa - 1) * 100) : 0, rows,
  };
}

/** One ability of the family in the chooser of a hand */
export interface AbilityOption { id: string; unlocked: boolean; /** 0, 1 = active here; 2, 3 = in the other hand; -1 free */ at: number }
/** The family's abilities for the weapon (or fist) in a hand; [] = fixed (signature) */
export function abilityOptions(save: SaveDataV2, hand: HandSlot): AbilityOption[] {
  const hi = HAND_SLOTS.indexOf(hand), kit = kitOf(save).abilities.map((x) => x?.id ?? '');
  return familyPool(equippedIn(save, hand)).map((id) => {
    const i = kit.indexOf(id);
    return { id, unlocked: i >= 0 || abilityUnlocked(save, id), at: i < 0 ? -1 : (i >> 1) === hi ? i & 1 : 2 + (i & 1) };
  });
}
/**
 * Put ability `id` on button `idx` (0 or 1) of a hand. An ability that already lies on another button (also of the
 * other hand, two weapons of one family) swaps places with it. Locked, fixed or unknown = no change.
 */
export function chooseAbility(save: SaveDataV2, hand: HandSlot, idx: 0 | 1, id: string): SaveDataV2 {
  const o = abilityOptions(save, hand).find((x) => x.id === id);
  if (!o || !o.unlocked || o.at === idx) return save;
  const kit = kitOf(save).abilities.map((x) => x?.id ?? ''), hi = HAND_SLOTS.indexOf(hand), to = hi * 2 + idx, from = kit.indexOf(id);
  if (from >= 0) kit[from] = kit[to];
  kit[to] = id;
  const s = structuredClone(save);
  for (const h of from >= 0 && (from >> 1) !== hi ? [0, 1] : [hi]) {
    s.abPick[pickKey(equippedIn(save, HAND_SLOTS[h]), HAND_SLOTS[h])] = kit.slice(h * 2, h * 2 + 2);
  }
  return s;
}

/**
 * Id unions and their numeric index tables (design 1). Strings live in data and UI; hot paths use the indices.
 * Every *_IDS array is the single source of an index: `DMG_TYPES.indexOf('thermal')` is the thermal index, and the
 * `*_IDX` records give the same number without a search. Never reorder an array (save data and tests use names,
 * but compiled kits and bitmasks use positions); append new ids at the end.
 *
 * Status reconciliation (inherited code vs. the seven states of design 2.7):
 * - `StatusId` is ONLY the seven named states (burn, shock, frost, corrosion, concussion, hack, leak). They appear in
 *   UI, wiki, legends, combos and as `dmgVs_<StatusId>` / `statusStacks_<StatusId>` stats.
 * - `ControlId` ('stun' | 'slow') are internal control effects, never shown as a state and never rolled by items:
 *   stun = cannot act (frozen at full frost, hack on elites/bosses = short disable, ram drone on a wall, shock
 *   interrupt, parry cancel); slow = movement/action speed factor (frost build-up, stasis mine). They are timers on
 *   the actor next to the seven state fields.
 * - Marks are NOT a status: they are target fields `markT`, `markBonus`, `markFrom` (design 1.3).
 * - The inherited ids map as follows: 'stun' -> ControlId stun, 'slow' -> ControlId slow, 'shock' -> StatusId shock,
 *   'marked' -> mark fields, 'overload' -> retired (its role goes to the combos in src/data/combos.ts). The old union
 *   survives as `LegacyStatusId` in ./legacy until the chains replace status.ts.
 */
import { LAYER_TABLE } from '../../data/balance';

export const DMG_TYPES = ['energy', 'electric', 'kinetic', 'explosive', 'impact', 'thermal', 'corrosive'] as const;
export type DmgType = (typeof DMG_TYPES)[number];

export const LAYERS = ['shield', 'armor', 'structure'] as const;
export type Layer = (typeof LAYERS)[number];

export const STATUS_IDS = ['burn', 'shock', 'frost', 'corrosion', 'concussion', 'hack', 'leak'] as const;
export type StatusId = (typeof STATUS_IDS)[number];

/** Internal control effects (not one of the seven states, see header) */
export const CONTROL_IDS = ['stun', 'slow'] as const;
export type ControlId = (typeof CONTROL_IDS)[number];

export const TAGS = ['leap', 'whirl', 'thrust', 'beam', 'projectile', 'area', 'field', 'summon', 'trap', 'movement'] as const;
export type Tag = (typeof TAGS)[number];

export const PRIMARY_SLOTS = ['melee', 'ranged', 'head', 'torso', 'arms', 'legs', 'back', 'core'] as const;
export type PrimarySlot = (typeof PRIMARY_SLOTS)[number];
export const SECONDARY_SLOTS = ['chip', 'pump', 'synapse', 'coolant'] as const;
export type SecondarySlot = (typeof SECONDARY_SLOTS)[number];
export const SLOT_IDS = [...PRIMARY_SLOTS, ...SECONDARY_SLOTS] as const;
export type SlotId = PrimarySlot | SecondarySlot;
/**
 * Zwei Hände (Zielbild R1, Teil 2.1): `SlotId` bleibt die Art eines Gegenstands (`melee`, `ranged` = Nahkampf- oder
 * Fernkampfwaffe); ausgerüstet wird in Plätze (`EquipSlot`). Statt der Plätze `melee` und `ranged` gibt es zwei
 * Hand-Plätze: rechte Hand (`handR`, Taste `attack`) und linke Hand (`handL`, Taste `fire`). Jede Waffe passt in jede
 * Hand; eine leere Hand schlägt als Faust (R2). Alle anderen Plätze heissen wie die Art ihres Gegenstands.
 */
export const HAND_SLOTS = ['handR', 'handL'] as const;
export type HandSlot = (typeof HAND_SLOTS)[number];
export const BODY_EQUIP = ['head', 'torso', 'arms', 'legs', 'back', 'core'] as const;
export const EQUIP_SLOTS = [...HAND_SLOTS, ...BODY_EQUIP, ...SECONDARY_SLOTS] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];
/** Gegenstandsart einer Waffe */
export const isWeaponSlot = (s: SlotId): s is 'melee' | 'ranged' => s === 'melee' || s === 'ranged';
/** Plätze, in die ein Gegenstand dieser Art passt (Waffen: beide Hände) */
export const equipSlotsOf = (s: SlotId): readonly EquipSlot[] => (isWeaponSlot(s) ? HAND_SLOTS : [s as EquipSlot]);
/** Stammplatz einer Art: Nahkampf rechts, Fernkampf links (wie vor den zwei Händen); sonst der gleichnamige Platz */
export const homeSlot = (s: SlotId): EquipSlot => (s === 'melee' ? 'handR' : s === 'ranged' ? 'handL' : s);
/** Passt ein Gegenstand der Art `s` in den Platz `e`? */
export const fitsSlot = (s: SlotId, e: string): e is EquipSlot => (equipSlotsOf(s) as readonly string[]).includes(e);

export const RARITIES = ['normal', 'reinforced', 'rare', 'legendary', 'signature', 'set', 'ancient'] as const;
export type Rarity = (typeof RARITIES)[number];

export const FRAME_IDS = ['shade', 'breaker', 'visor', 'ember', 'weaver', 'bastion'] as const;
export type FrameId = (typeof FRAME_IDS)[number];

export const SPECIES = ['android', 'cyborg'] as const;
export type Species = (typeof SPECIES)[number];

/** Source of a hit (Hit.from, dmgBy statistics, Cond.from) */
export const FROMS = ['melee', 'ranged', 'ability', 'summon', 'status', 'reflect', 'finisher', 'env'] as const;
export type From = (typeof FROMS)[number];

export const ROOM_KINDS = ['fight', 'elite', 'cache', 'fieldshop', 'merchant', 'event', 'bounty', 'guardian', 'boss'] as const;
export type RoomKind = (typeof ROOM_KINDS)[number];

/** Build an id -> index record from a const array (build time only) */
function indexOf<T extends string>(arr: readonly T[]): Readonly<Record<T, number>> {
  const o = {} as Record<T, number>;
  for (let i = 0; i < arr.length; i++) o[arr[i]] = i;
  return o;
}
export const DMG_IDX = indexOf(DMG_TYPES);
export const LAYER_IDX = indexOf(LAYERS);
export const STATUS_IDX = indexOf(STATUS_IDS);
export const CONTROL_IDX = indexOf(CONTROL_IDS);
export const TAG_IDX = indexOf(TAGS);
export const SLOT_IDX = indexOf(SLOT_IDS);
export const PRIMARY_IDX = indexOf(PRIMARY_SLOTS);
export const RARITY_IDX = indexOf(RARITIES);
/**
 * Colour of the tear-off flash (fx 'tearoff' v, Teil 3.1b): a normal unit, an elite's part (the elite colour, not
 * the old «rare» blue), the signature
 */
export const TEAR_GLOW = { unit: 0, elite: 1, signature: 2 } as const;
export const FROM_IDX = indexOf(FROMS);
export const ROOM_IDX = indexOf(ROOM_KINDS);

// --- tags as bitmask (10 tags, fits easily into an int) ---

/** Bit of one tag */
export const tagBit = (t: Tag): number => 1 << TAG_IDX[t];
/** Bitmask of a tag list (build time) */
export function tagMask(tags: readonly Tag[] | undefined): number {
  let m = 0;
  if (tags) for (const t of tags) m |= 1 << TAG_IDX[t];
  return m;
}
/** True when the mask contains the tag (by index) */
export const hasTag = (mask: number, tagIdx: number): boolean => (mask & (1 << tagIdx)) !== 0;
/** True when two masks share at least one tag */
export const tagsMeet = (a: number, b: number): boolean => (a & b) !== 0;
/** Tag list of a mask (UI, wiki; allocates) */
export function tagsOf(mask: number): Tag[] {
  const out: Tag[] = [];
  for (let i = 0; i < TAGS.length; i++) if (mask & (1 << i)) out.push(TAGS[i]);
  return out;
}

// --- layer multipliers: flat Float32Array(7 * 3), row = damage type, column = layer ---

/** LAYER_MUL[type * 3 + layer]; values from LAYER_TABLE in src/data/balance.ts */
export const LAYER_MUL = new Float32Array(DMG_TYPES.length * LAYERS.length);
for (let t = 0; t < DMG_TYPES.length; t++) {
  const row = LAYER_TABLE[DMG_TYPES[t]];
  for (let l = 0; l < LAYERS.length; l++) LAYER_MUL[t * LAYERS.length + l] = row[l];
}
/** Multiplier of damage type index `type` against layer index `layer` (0 shield, 1 armor, 2 structure) */
export const layerMul = (type: number, layer: number): number => LAYER_MUL[type * 3 + layer];

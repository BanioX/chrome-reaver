/**
 * Quick choice of the ring menu (Teil 3.2, save version 6): which entry lies in which of the eight directions of a
 * field. Pure functions on the save; the workbench edits them, Teil 3.4 opens the ring in a fight.
 *
 * Entries are strings: a hand field holds unit ids (never uids: a second copy of the same unit is the same entry) or
 * 'fist', «Programme» holds 'ab0'..'ab3' (the ability button). null = free place.
 */
import type { Item, SaveDataV2 } from './types';
import { isWeaponSlot } from './types';
import { findUnit } from '../data/units';
import { RING_ABILITIES, RING_FIELDS, RING_FIST, RING_SIZE, ringField, type RingFieldId } from '../data/ring';

export type RingState = Record<RingFieldId, (string | null)[]>;
type WithRing = Pick<SaveDataV2, 'stash' | 'builds' | 'activeBuild'>;

const blank = (): (string | null)[] => new Array<string | null>(RING_SIZE).fill(null);
const fill = (ids: readonly string[]): (string | null)[] => { const r = blank(); ids.slice(0, RING_SIZE).forEach((x, i) => { r[i] = x; }); return r; };
const uniq = (a: string[]): string[] => [...new Set(a)];
/** owned weapon units, oldest first */
const weapons = (s: Pick<SaveDataV2, 'stash'>): string[] => uniq([...s.stash].sort((a, b) => a.uid - b.uid).filter((i) => isWeaponSlot(i.slot)).map((i) => i.unit));

/** What can be put into a field: owned weapons and the fist, or the four abilities */
export function ringOptions(s: Pick<SaveDataV2, 'stash'>, field: RingFieldId): string[] {
  const f = ringField(field);
  if (!f?.open) return [];
  return f.kind === 'weapon' ? [...weapons(s), RING_FIST] : f.kind === 'ability' ? [...RING_ABILITIES] : [];
}
/**
 * The standard ring of a save: each hand starts with what it holds, then the fist, then the other weapons, so the
 * way to the empty hand is always short; «Programme» holds the four abilities.
 */
export function defaultRing(s: WithRing): RingState {
  const eq = (s.builds[s.activeBuild] ?? s.builds[0])?.equip ?? {};
  const out = {} as RingState;
  for (const f of RING_FIELDS) {
    if (f.kind === 'weapon') {
      const held = s.stash.find((i) => i.uid === eq[f.id as 'handR' | 'handL'])?.unit;
      out[f.id] = fill(uniq([...(held ? [held] : []), RING_FIST, ...weapons(s)]));
    } else out[f.id] = f.kind === 'ability' ? fill(RING_ABILITIES) : blank();
  }
  return out;
}
/** Ring data of a save made valid: eight places per field, only known and owned entries, none twice */
export function sanitizeRing(raw: unknown, s: WithRing): RingState {
  const def = defaultRing(s);
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Record<string, unknown>, out = {} as RingState;
  for (const f of RING_FIELDS) {
    const list = r[f.id];
    if (!Array.isArray(list)) { out[f.id] = def[f.id]; continue; }
    const ok = new Set(ringOptions(s, f.id)), row = blank();
    for (let i = 0; i < RING_SIZE; i++) { const e = list[i]; if (typeof e === 'string' && ok.delete(e)) row[i] = e; }
    out[f.id] = row;
  }
  return out;
}
/** Put `entry` into place `pos` of a field (null clears it). An entry sits once per field: it swaps places. */
export function ringSet(save: SaveDataV2, field: RingFieldId, pos: number, entry: string | null): SaveDataV2 {
  if (!(pos >= 0 && pos < RING_SIZE) || !ringField(field)?.open) return save;
  if (entry !== null && !ringOptions(save, field).includes(entry)) return save;
  const row = save.ring[field];
  if (row[pos] === entry) return save;
  const s = structuredClone(save), out = s.ring[field];
  const was = entry === null ? -1 : out.indexOf(entry);
  if (was >= 0) out[was] = out[pos];
  out[pos] = entry;
  return s;
}
/** Back to the standard ring */
export function ringReset(save: SaveDataV2): SaveDataV2 {
  const s = structuredClone(save);
  s.ring = defaultRing(s);
  return s;
}
/** First find of a weapon: it takes the first free place of both hand fields (full = the player decides). In place. */
export function ringLearn(s: SaveDataV2, it: Pick<Item, 'unit' | 'slot'>): void {
  if (!isWeaponSlot(it.slot) || !findUnit(it.unit)) return;
  for (const h of ['handR', 'handL'] as const) {
    const row = s.ring[h], i = row.indexOf(null);
    if (i >= 0 && !row.includes(it.unit)) row[i] = it.unit;
  }
}

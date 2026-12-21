/**
 * The ring menu as data (docs/plan/RINGMENU.md, Teil 3.2): eight fields around the outer ring, always in the same
 * direction so the hand learns the way, and up to eight entries per field on the inner ring. Index = direction,
 * clockwise from the top. Texts: `ring.<id>` (name) and `ring.<id>.desc`.
 *
 * `open` fields can be filled today (Demo: both hands and the abilities under «Programme»); the others stand as an
 * outline until their part is built. The save keeps a list per field either way, so opening one needs no migration.
 */
export const RING_SIZE = 8;
export type RingKind = 'weapon' | 'ability' | 'none';
export interface RingField { id: RingFieldId; kind: RingKind; open: boolean; icon: string }
export const RING_FIELD_IDS = ['handR', 'handL', 'guard', 'move', 'program', 'fuel', 'vial', 'gadget'] as const;
export type RingFieldId = (typeof RING_FIELD_IDS)[number];
export const RING_FIELDS: readonly RingField[] = [
  { id: 'handR', kind: 'weapon', open: true, icon: 'melee' },
  { id: 'handL', kind: 'weapon', open: true, icon: 'fire' },
  { id: 'guard', kind: 'none', open: false, icon: 'ring-guard' },
  { id: 'move', kind: 'none', open: false, icon: 'ring-move' },
  { id: 'program', kind: 'ability', open: true, icon: 'ring-program' },
  { id: 'fuel', kind: 'none', open: false, icon: 'ring-fuel' },
  { id: 'vial', kind: 'none', open: false, icon: 'ring-vial' },
  { id: 'gadget', kind: 'none', open: false, icon: 'ring-gadget' },
];
export const ringField = (id: string): RingField | undefined => RING_FIELDS.find((f) => f.id === id);
/** Entry of the empty hand in a hand field */
export const RING_FIST = 'fist';
/** Entries of the field «Programme»: the four ability buttons (they follow the weapons in the hands) */
export const RING_ABILITIES = ['ab0', 'ab1', 'ab2', 'ab3'] as const;

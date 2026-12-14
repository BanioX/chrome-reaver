/**
 * Makers (Hersteller, A section 6): invented manufacturers with their own look. Phase 2 has two; the other four
 * come with later zones. Body part bases belong to one maker (BaseDef.family); weapons can come from any maker of
 * the zone. Texts: `mk.<id>` and `mk.<id>.desc`. Colours are look hints for the art code (0xRRGGBB).
 */
export interface MakerDef {
  id: string;
  /** look hints for the part registry: main shell, secondary, light lines */
  look: { main: number; second: number; light: number; style: 'riveted' | 'ceramic' };
}

export const MAKERS: readonly MakerDef[] = [
  /** heavy riveted industrial iron, rust and off-white stencils */
  { id: 'ferrox', look: { main: 0x6b5a4a, second: 0xd9d2c0, light: 0xff9a3c, style: 'riveted' } },
  /** smooth white-blue ceramic shells with thin cyan light lines */
  { id: 'nivex', look: { main: 0xe8eef4, second: 0x5a7fa8, light: 0x5fe8ff, style: 'ceramic' } },
];
export const MAKER_IDS: readonly string[] = MAKERS.map((m) => m.id);
export const isMaker = (id: string): boolean => MAKER_IDS.includes(id);

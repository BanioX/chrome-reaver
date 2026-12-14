/**
 * Ability ids of the slice (design 2.8). The position in ABILITY_IDS is the ability index carried in
 * CompiledAbility.idx and Hit.ability: append only, never reorder. The AbilityDef table (ABILITIES, same order)
 * is added by the combat chain; texts are `ab.<id>.name` / `ab.<id>.desc`.
 */
export const ABILITY_IDS = [
  // blade
  'whirl_cut', 'storm_thrust', 'leap_strike', 'blade_wave',
  // hammer
  'quake', 'hammer_whirl', 'leap_smash', 'shock_field',
  // pulse
  'burst_volley', 'overload_beam', 'sentry_drone', 'stasis_mine',
  // scatter
  'slug_blast', 'recoil_jump', 'shrapnel_mine', 'dragon_breath',
  // signature shredder_fist (boss mahlwerk)
  'maelstrom', 'scrap_shot',
] as const;
export type AbilityId = (typeof ABILITY_IDS)[number];

const IDX = new Map<string, number>(ABILITY_IDS.map((id, i) => [id, i]));
/** Index of an ability id, -1 if unknown (build time; never in the step) */
export const abilityIdx = (id: string): number => IDX.get(id) ?? -1;

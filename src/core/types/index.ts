/**
 * All data contracts of the core (design phase 2, section 1), split by topic:
 * ids (unions + index tables), stats, items, mods (abilities/effects), actors (frames/enemies/zones),
 * kit (compiled build), combat (ActorRef, Hit, DamageResult, Wreck), run (loot, mission, save v2).
 * ./legacy holds the inherited types until the chains replace them.
 */
export * from './ids';
export * from './stats';
export * from './items';
export * from './mods';
export * from './actors';
export * from './kit';
export * from './combat';
export * from './run';
export * from './legacy';

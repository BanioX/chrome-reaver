/**
 * Renamed ids (design 1.8): old id -> new id, read by migrate() in src/core/save.ts. Add a row whenever an id of a
 * unit, base or maker changes; unknown ids without a row are dropped from old saves (Teil 3.1b: abilities, legends
 * and properties are no longer stored in a save).
 */
export const RENAMED: { units: Record<string, string>; bases: Record<string, string>; makers: Record<string, string> } = {
  units: {},
  bases: {},
  makers: {},
};

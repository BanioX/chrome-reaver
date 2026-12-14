/**
 * Renamed ids (design 1.8): old id -> new id, read by migrate() in src/core/save.ts. Add a row whenever an id of a
 * base, ability, legend, property or maker changes; unknown ids without a row are dropped from old saves.
 */
export const RENAMED: {
  bases: Record<string, string>; abilities: Record<string, string>; legends: Record<string, string>;
  props: Record<string, string>; makers: Record<string, string>;
} = {
  bases: {},
  abilities: {},
  legends: {},
  props: {},
  makers: {},
};

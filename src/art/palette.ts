/**
 * Farbwelt der Recycling-Fabrik von KILN: Stahl, Chrom, Russ, Funken, flüssiges Metall.
 * Farbrollen (fest für das ganze Spiel, siehe docs/ART_SPEC.md):
 * - Kühlmittel-Cyan: Null und alles Freundliche (eigene Schüsse, Klinge, Fokus in Menüs).
 * - Ofen-Orange bis glühendes Rotorange mit dunklem Kern: KILN, feindliche Geschosse und Warnflächen.
 * - Chromweiss: Glanzlichter.
 * - Seltenheitsfarben (RARITY) sind reserviert und tauchen in der Oberfläche für nichts anderes auf.
 */
export const P = {
  /** fast schwarz, Umrisse */
  ink: 0x07080a,
  // Geschützmetall: kühle, dunkle Stahltöne (Böden, Hintergründe), von dunkel nach hell
  night0: 0x0a0c10,
  night1: 0x10141a,
  night2: 0x171c24,
  night3: 0x222a35,
  night4: 0x34404e,
  // Graphit: neutrale Stahltöne der Maschinen
  graph0: 0x14161a,
  graph1: 0x1e2127,
  graph2: 0x2b2f37,
  graph3: 0x3e434d,
  graph4: 0x5b616d,
  steel: 0x8d95a3,
  white: 0xeef2f6,
  // Chrom
  chrome: 0xc9d0da,
  chromeD: 0x8b939f,
  chromeL: 0xf4f8fc,
  // Kühlmittel-Cyan: Spielerfigur und Freundliches
  cyan: 0x3fe0ff,
  cyanD: 0x1590b8,
  cyanL: 0xb6f4ff,
  // Ofen: KILN und alles Feindliche
  hostile: 0xff6a1f,
  hostileD: 0x8a2a08,
  hostileL: 0xffb36b,
  /** glühendes Rotorange (heisseste Stelle, Strahlen) */
  red: 0xff4a2a,
  redD: 0x7c1a0c,
  orange: 0xff8a2a,
  /** flüssiges Metall, Funkenkern */
  molten: 0xffd08a,
  /** Schlacke, abgekühltes Metall */
  slag: 0x3a2418,
  // Warnstreifen (gedämpftes Ocker, bewusst nicht das Gelb der Seltenheit "selten")
  hazard: 0xc98f1c,
  hazardD: 0x6e4c10,
  // Werkstoffe
  rust: 0x6a3a24,
  soot: 0x0f0f11,
  concrete: 0x2a2c30,
  concreteL: 0x3a3d43,
  primer: 0x4a5040,
  // Synthetische Haut (Cyborgs): stilisiert, ohne Blut
  skin: 0xc79a82,
  skinD: 0x8e6656,
  stitch: 0x3a2a2a,
  // Zustände und Hilfsfarben (nur im Kampf, nicht für Seltenheit)
  yellow: 0xffc94a,
  yellowD: 0xa8780e,
  violet: 0x9b6cff,
  violetD: 0x4a3480,
  green: 0x5ee08a,
  greenD: 0x1f7a4a,
} as const;

/** Seltenheiten in fester Reihenfolge. Farbe und Form gehören zusammen (Farbschwäche: Form ist das zweite Merkmal). */
export type RarityId = 'normal' | 'reinforced' | 'rare' | 'legendary' | 'signature' | 'set' | 'ancient';
export interface RarityLook {
  /** Grundfarbe */
  color: number;
  /** Zweitfarbe (Krone, Kern); 0 = keine */
  accent: number;
  /** Formmerkmal als Zeichen */
  shape: string;
  /** Formmerkmal als Name (für Rahmen im Spiel) */
  frame: 'plain' | 'bar' | 'notch' | 'diamond' | 'crown' | 'link' | 'core';
}
export const RARITY: Record<RarityId, RarityLook> = {
  normal: { color: 0xe6e9ee, accent: 0, shape: '○', frame: 'plain' },
  reinforced: { color: 0x4a8cff, accent: 0, shape: '▬', frame: 'bar' },
  rare: { color: 0xffde3a, accent: 0, shape: '▲', frame: 'notch' },
  legendary: { color: 0xff2b2b, accent: 0, shape: '◆', frame: 'diamond' },
  signature: { color: 0xff2b2b, accent: 0xffc23a, shape: '♛', frame: 'crown' },
  set: { color: 0x3ee07a, accent: 0, shape: '⬡', frame: 'link' },
  ancient: { color: 0xd8202a, accent: 0x9a3cff, shape: '✦', frame: 'core' },
};
export const RARITY_IDS = Object.keys(RARITY) as RarityId[];

export const hex = (c: number): string => '#' + c.toString(16).padStart(6, '0');

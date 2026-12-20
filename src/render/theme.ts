/**
 * Bildstimmung je Umgebung: Grundlicht (multipliziert), Akzentfarbe, Nebel-Farbe, Stärke des farbigen Scheins,
 * Helligkeit des Bodens.
 * Eine Stimmung für die Fabrik von KILN: kühles, dunkles Grundlicht, warme Ofen-Akzente.
 */
export interface ThemeLook {
  amb: number; accent: number; fog: number; glow: number;
  /**
   * Boden vor der Lichtkarte: Die Bodenplatten sind fast schwarz gemalt. Die Kurve hebt dunkle Platten stärker als
   * hellen Sand (`gamma` unter 1), `gain` skaliert danach, `sat` nimmt Farbe heraus. So liest man den Raum am Handy,
   * und dunkle Gegner stehen als Umriss vor dem Boden.
   */
  floor: { gamma: number; gain: number; sat: number };
}
export const LOOKS: Record<string, ThemeLook> = {
  factory: { amb: 0xb4aea4, accent: 0xff6a1f, fog: 0x2a2016, glow: 0.3, floor: { gamma: 0.62, gain: 1.1, sat: 0.8 } },
};
export const lookOf = (theme: string): ThemeLook => LOOKS[theme] ?? LOOKS.factory;

/** Kurve des Bodens als Tabelle (0..255 auf 0..255) */
export function floorCurve(f: ThemeLook['floor']): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) lut[i] = Math.round(255 * Math.pow(i / 255, f.gamma) * f.gain);
  return lut;
}

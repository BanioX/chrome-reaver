/**
 * Bildstimmung je Umgebung: Grundlicht (multipliziert), Akzentfarbe, Nebel-Farbe, Stärke des farbigen Scheins.
 * Eine Stimmung für die Fabrik von KILN: kühles, dunkles Grundlicht, warme Ofen-Akzente.
 */
export interface ThemeLook { amb: number; accent: number; fog: number; glow: number }
export const LOOKS: Record<string, ThemeLook> = {
  factory: { amb: 0x6c7484, accent: 0xff6a1f, fog: 0x1a1612, glow: 0.34 },
};
export const lookOf = (theme: string): ThemeLook => LOOKS[theme] ?? LOOKS.factory;

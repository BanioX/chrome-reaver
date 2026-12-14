/** Bildstimmung je Umgebung: Grundlicht, Akzentfarbe für Leuchtböden, Nebel-Farbe. */
export interface ThemeLook { amb: number; accent: number; fog: number; glow: number }
export const LOOKS: Record<string, ThemeLook> = {
  factory: { amb: 0x7a8296, accent: 0x3ff0ff, fog: 0x141a24, glow: 0.36 },
  hangar: { amb: 0x8a8098, accent: 0xffd23f, fog: 0x1a1420, glow: 0.3 },
};
export const lookOf = (theme: string): ThemeLook => LOOKS[theme] ?? LOOKS.factory;

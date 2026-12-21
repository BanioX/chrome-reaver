/** Eingabe-Absicht für einen Logik-Schritt, unabhängig vom Gerät (Tastatur, Maus, Gamepad, Touch, Bot). */
export interface Intent {
  /** Bewegung in Weltkoordinaten, Länge 0..1 */
  mx: number; my: number;
  /** Zielrichtung (Welt), Länge 0 = keine */
  ax: number; ay: number;
  /** Zielpunkt (Maus) vorhanden */
  point: boolean; px: number; py: number;
  /** Hieb-Taste gehalten */
  attack: boolean;
  /** Flanken (einmalig gedrückt) */
  attackP: boolean; attackR: boolean;
  launcher: boolean; slam: boolean; dash: boolean;
  /** Ausweichen gehalten (Halten = Düsensprung, E-078) */
  dashHeld: boolean;
  /** Finisher-Taste */
  interact: boolean;
  /** Fernkampf: Feuer gehalten, Flanke (Design 2.1) */
  fire: boolean; fireP: boolean;
  /** Fähigkeiten 1..4 (Flanken) und Ult */
  ab1: boolean; ab2: boolean; ab3: boolean; ab4: boolean; ult: boolean;
  /** Fähigkeiten gehalten (Bit 0..3 = ab1..ab4; Kanalisieren endet beim Loslassen) */
  abHeld: number;
  /** Abriss-Wahl (Teil 2.4): angetipptes Teil (0..2, -1 = keins) und Schritt der Markierung (-1, 0, +1; Flanke) */
  pick: number; pickMove: number;
}
export const emptyIntent = (): Intent => ({
  mx: 0, my: 0, ax: 0, ay: 0, point: false, px: 0, py: 0, attack: false, attackP: false, attackR: false,
  launcher: false, slam: false, dash: false, dashHeld: false, interact: false, fire: false, fireP: false,
  ab1: false, ab2: false, ab3: false, ab4: false, ult: false, abHeld: 0, pick: -1, pickMove: 0,
});
export type BufferedAction = 'attack' | 'launcher' | 'slam' | 'dash' | 'interact';
export const BUFFER_TIME = 0.22;

/** Eingabepuffer: gedrückte Aktionen bleiben kurz gültig, bis der Zustand sie erlaubt */
export class InputBuffer {
  private t: Record<BufferedAction, number> = { attack: -9, launcher: -9, slam: -9, dash: -9, interact: -9 };
  push(a: BufferedAction, now: number): void { this.t[a] = now; }
  has(a: BufferedAction, now: number): boolean { return now - this.t[a] <= BUFFER_TIME; }
  take(a: BufferedAction, now: number): boolean { if (now - this.t[a] <= BUFFER_TIME) { this.t[a] = -9; return true; } return false; }
  clear(): void { for (const k in this.t) this.t[k as BufferedAction] = -9; }
  feed(i: Intent, now: number): void {
    if (i.attackP) this.push('attack', now);
    if (i.launcher) this.push('launcher', now);
    if (i.slam) this.push('slam', now);
    if (i.dash) this.push('dash', now);
    if (i.interact) this.push('interact', now);
  }
}

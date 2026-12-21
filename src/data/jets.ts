/**
 * Düsenarten (E-078, Nachtrag): Der Schubstrahl unter und hinter Null wirkt auf Gegner. Die Art kommt aus dem
 * Rückenteil (Hersteller), ohne Rückenteil thermisch. Leitsatz: Wer einem Gegner den Rücken abreisst, bekommt seine
 * Düsenart (bis zum nächsten Raum). Zustände über die vorhandenen Zustände (STATUS_IDS), Schaden über applyDamage.
 * `styled`: mit eigener Optik fertig; die anderen stehen nur in der Tabelle (schlichte Optik).
 */
import type { DmgType, StatusId } from '../core/types';

export const JET_KINDS = ['thermal', 'electric', 'kinetic', 'frost', 'corrosive'] as const;
export type JetKind = (typeof JET_KINDS)[number];

export interface JetDef {
  id: JetKind;
  /** Schadensart des Strahls und der Landung */
  type: DmgType;
  /** Zustand, den Strahl und Landung auslösen (null = keiner) */
  status: StatusId | null;
  /** Strahl: Takt (s), Radius unter Null (px), Schaden und Haltung je Takt, Zustand (s, Chance) */
  tick: number; r: number; dmg: number; posture: number; statusT: number; chance: number;
  /** Elektro: Blitzbögen je Takt zu den nächsten Gegnern in arcR (Takt >= 1/3 s: höchstens 3 Blitze je Sekunde) */
  arcs: number; arcR: number;
  /** Kinetisch: Stoss (> 0, weg von Null) oder Sog (< 0, zu Null hin) je Takt */
  push: number;
  /** Landung: Schaden, Haltung, Rückstoss, Zustand (s) */
  land: { dmg: number; posture: number; knock: number; statusT: number };
  /** Farben: Strahlkern, Rand (Rauch, Dampf) */
  core: number; edge: number;
  styled: boolean;
}

export const JETS: Readonly<Record<JetKind, JetDef>> = {
  thermal: { id: 'thermal', type: 'thermal', status: 'burn', tick: 0.2, r: 20, dmg: 1.2, posture: 0.5, statusT: 2.5, chance: 0.6, arcs: 0, arcR: 0, push: 0,
    land: { dmg: 6, posture: 14, knock: 140, statusT: 3 }, core: 0xffd27a, edge: 0x6a5d52, styled: true },
  electric: { id: 'electric', type: 'electric', status: 'shock', tick: 0.34, r: 0, dmg: 1.6, posture: 1, statusT: 2, chance: 0.7, arcs: 2, arcR: 64, push: 0,
    land: { dmg: 7, posture: 16, knock: 110, statusT: 2.5 }, core: 0xbff8ff, edge: 0x5fe8ff, styled: true },
  kinetic: { id: 'kinetic', type: 'kinetic', status: null, tick: 0.15, r: 30, dmg: 0.8, posture: 1.4, statusT: 0, chance: 0, arcs: 0, arcR: 0, push: 170,
    land: { dmg: 6, posture: 22, knock: 320, statusT: 0 }, core: 0xf2f6ff, edge: 0x9aa3ad, styled: true },
  frost: { id: 'frost', type: 'energy', status: 'frost', tick: 0.25, r: 22, dmg: 0.8, posture: 0.4, statusT: 2.5, chance: 0.6, arcs: 0, arcR: 0, push: 0,
    land: { dmg: 5, posture: 14, knock: 120, statusT: 3 }, core: 0xdff6ff, edge: 0x9fd8ff, styled: false },
  corrosive: { id: 'corrosive', type: 'corrosive', status: 'corrosion', tick: 0.25, r: 22, dmg: 0.9, posture: 0.4, statusT: 3, chance: 0.6, arcs: 0, arcR: 0, push: 0,
    land: { dmg: 5, posture: 14, knock: 120, statusT: 3.5 }, core: 0xc8ff7a, edge: 0x6f8f3a, styled: false },
};

/** Hersteller des Rückenteils → Düsenart (ohne Rückenteil oder unbekannt: thermisch) */
export const JET_BY_MAKER: Readonly<Record<string, JetKind>> = { ferrox: 'kinetic', nivex: 'electric' };
export const jetKindOf = (maker: string | null | undefined): JetKind => (maker && JET_BY_MAKER[maker]) || 'thermal';

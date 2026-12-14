/**
 * Spielstand (3 Plätze) und Einstellungen (gemeinsam): versioniert, mit Migration. Rein (keine Speicher-API) –
 * lesen/schreiben macht platform/storage.ts.
 * Neues Feld: Standardwert in fresh()/freshSettings() und, falls nötig, Umzug in migrate() mit neuer Version + Test.
 */
import { DEFAULT_KEYS, type Action } from '../input/keys';

export const SAVE_VERSION = 1;
export const SETTINGS_VERSION = 2;

export type DifficultyId = 'easy' | 'normal' | 'hard';
export interface Settings {
  version: number;
  music: number; sfx: number; voice: number;
  shake: number; hitstop: number;
  bloom: boolean; scanlines: boolean; chroma: boolean; calm: boolean; colorblind: boolean;
  dmgNumbers: boolean; textSize: number; lang: 'auto' | 'de' | 'en';
  keys: Record<Action, string[]>;
  touch: { size: number; opacity: number; left: boolean; offX: number; offY: number };
  vibration: boolean; showFps: boolean; lights: boolean;
  /** Bevorzugte Steuerungshilfe (automatisch, Tastatur, Gamepad, Touch) */
  prompts: 'auto' | 'kb' | 'pad' | 'touch';
  /** Zielhilfe-Stärke 0..1 */
  aimAssist: number;
}
/** Lebenslange Statistik des Spielstands */
export interface LifeStats {
  kills: number; finishers: number; perfects: number; counters: number; maxCombo: number; dashes: number;
  runs: number; wins: number; deaths: number; bosses: number; launches: number; airHits: number; playTime: number;
}
/** Letztes Ergebnis in der Arena (Anzeige im Hangar) */
export interface RunResult { win: boolean; time: number; kills: number; rank: string; credits: number; scrap: number; }
export interface SaveData {
  version: number;
  slot: number;
  created: string; updated: string;
  /** Name der Spielerfigur */
  name: string;
  difficulty: DifficultyId;
  credits: number; scrap: number;
  stats: LifeStats;
  last: RunResult | null;
}

export function freshSettings(): Settings {
  return {
    version: SETTINGS_VERSION, music: 0.7, sfx: 0.85, voice: 0.8, shake: 1, hitstop: 1,
    bloom: true, scanlines: true, chroma: true, calm: false, colorblind: false, dmgNumbers: true, textSize: 1, lang: 'auto',
    keys: structuredClone(DEFAULT_KEYS), touch: { size: 1, opacity: 0.75, left: false, offX: 0, offY: 0 },
    vibration: true, showFps: false, lights: true, prompts: 'auto', aimAssist: 1,
  };
}
export function freshStats(): LifeStats {
  return { kills: 0, finishers: 0, perfects: 0, counters: 0, maxCombo: 0, dashes: 0, runs: 0, wins: 0, deaths: 0, bosses: 0, launches: 0, airHits: 0, playTime: 0 };
}
export function fresh(slot = 0, difficulty: DifficultyId = 'normal'): SaveData {
  const now = new Date().toISOString();
  return {
    version: SAVE_VERSION, slot, created: now, updated: now, name: 'Null', difficulty,
    credits: 0, scrap: 0, stats: freshStats(), last: null,
  };
}

/** Alte Stände auf die aktuelle Version bringen; unbekannte/fehlende Felder bekommen Standardwerte. */
export function migrate(raw: unknown, slot = 0): SaveData {
  const base = fresh(slot);
  if (!raw || typeof raw !== 'object') return base;
  const s = { ...(raw as Record<string, unknown>) };
  const v = Number(s.version ?? 1);
  // (Zukünftige Umzüge hier: if (v < 2) { … })
  void v;
  const out = { ...base, ...s, version: SAVE_VERSION, slot } as SaveData;
  out.stats = { ...base.stats, ...(s.stats as object ?? {}) } as LifeStats;
  if (typeof out.name !== 'string' || !out.name) out.name = base.name;
  if (!['easy', 'normal', 'hard'].includes(out.difficulty)) out.difficulty = base.difficulty;
  return out;
}
export function migrateSettings(raw: unknown): Settings {
  const base = freshSettings();
  if (!raw || typeof raw !== 'object') return base;
  const s = raw as Partial<Settings>;
  const out = { ...base, ...s, version: SETTINGS_VERSION } as Settings;
  out.keys = { ...base.keys, ...(s.keys ?? {}) };
  out.touch = { ...base.touch, ...(s.touch ?? {}) };
  // Version 2: der Schalter für Regen und Nebel der Stadt-Kulisse ist weg (die Fabrik hat keinen Regen)
  delete (out as unknown as Record<string, unknown>).rain;
  return out;
}

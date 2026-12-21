/**
 * Spielstand (3 Plätze) und Einstellungen (gemeinsam): versioniert, mit Migration. Rein (keine Speicher-API) –
 * lesen/schreiben macht platform/storage.ts.
 * Neues Feld: Standardwert in fresh()/freshSettings() und, falls nötig, Umzug in migrate() mit neuer Version + Test.
 */
import { DEFAULT_KEYS, type Action } from '../input/keys';
import type { BuildDef, EquipSlot, Item, RunState, SaveDataV2 } from './types';
import { fitsSlot, homeSlot } from './types';
import { BUILD_COUNT } from '../data/balance';
import { STARTER_FRAME, STARTER_ITEMS } from '../data/starter';
import { RENAMED } from '../data/renamed';
import { findBase } from '../data/bases';
import { isMaker } from '../data/makers';
import { FRAMES } from '../data/frames';
import { UNIT_SCRAP, findUnit, startUnit, wornUnit, type UnitDef } from '../data/units';
import { validateItem } from './items';
import { scrapSurplusInto, unitSeed } from './units';
import { sanitizePicks } from './abpick';
import { defaultRing, sanitizeRing } from './ring';
import { sanitizeMastery } from './mastery';

/**
 * 3: zwei Hand-Plätze (Zielbild R1): `equip.melee` -> `equip.handR`, `equip.ranged` -> `equip.handL`.
 * 4: feste Einheiten (Zielbild R13, Teil 3.1a, E-081): jeder Fund wird zur nächsten Einheit seiner Art (`unit`),
 *    Doppelte über der Grenze, Sekundärteile und Unbekanntes werden Schrott, Rang, Sternkerne, Archiv und Pity leer,
 *    Leerkerne, Splitter und Kernstaub 1:1 in Schrott.
 * 5: alter Würfel weg (Teil 3.1b, E-082): ein Fund speichert nur noch uid und Einheit (Grundform, Platz, Hersteller,
 *    Fähigkeiten kommen aus der Tabelle), Rang, Sternkerne, Archiv, Pity, Leerkerne, Splitter, Kernstaub, höchste
 *    Stufe und die Kern-Plätze der Bauten sind aus dem Spielstand gelöscht; die Fehlversuche der Signatur heissen
 *    `sigMiss` (aus `pity['sig:<boss>']`).
 * 6: Werkbank (Teil 3.2, E-084): gewählte Fähigkeiten (`abPick`, leer = die der Einheit) und die Schnellwahl des
 *    Ringmenüs (`ring`: acht Felder mit je acht Plätzen, Standard aus den Händen, der Sammlung und den Fähigkeiten).
 * 7: Meisterschaft je Waffenfamilie (Teil 3.3, E-085): `mastery[familie] = { xp, fork? }` (fork = gewählter Zweig der
 *    Gabelung, ohne Wahl gilt A). Vorher war das Feld leer; die Stufe folgt immer aus `xp`.
 */
export const SAVE_VERSION = 7;
export const SETTINGS_VERSION = 6;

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
  /** Ziel-Linien der Gegner quer durch den Raum (Standard aus, Spieltest 21.12.2026, E-077) */
  aimLines: boolean;
  /** Bildqualitaet: automatisch (nach Geraet und Bildrate) oder fest (src/render/quality.ts) */
  quality: 'auto' | 'high' | 'medium' | 'low';
  /** Bevorzugte Steuerungshilfe (automatisch, Tastatur, Gamepad, Touch) */
  prompts: 'auto' | 'kb' | 'pad' | 'touch';
  /** Zielhilfe-Stärke 0..1 */
  aimAssist: number;
  /** Ladeschuss automatisch: volle Ladung macht Schüsse zu Ladeschüssen (Design 2.2) */
  autoCharged: boolean;
  /** Touch: Auto-Feuer auf das Hilfsziel, solange kein Hieb läuft (Design 2.3) */
  autoFire: boolean;
  /** Gamepad-Rütteln bei Treffern (Design 6) */
  rumble: boolean;
  /** Auto-Hilfsziel: Feuer und Fähigkeiten rasten auf ein Ziel ein (Standard aus, Teil 2.4: Zielen von Hand) */
  autoTarget: boolean;
  /** Blauer Wegweiser zur nächsten offenen Ausgangstür, sobald der Raum frei ist (Standard an, Teil 2.4) */
  guide: boolean;
  /** Autopilot: der Bot spielt die Figur (Standard aus, Teil 2.4) */
  autopilot: boolean;
  /** Touch: welche Fähigkeit (Platz 0..3) auf dem einen Fähigkeiten-Knopf liegt (Teil 2.4) */
  touchAbility: number;
}
/** Lebenslange Statistik des Spielstands */
export interface LifeStats {
  kills: number; finishers: number; perfects: number; counters: number; maxCombo: number; dashes: number;
  runs: number; wins: number; deaths: number; bosses: number; launches: number; airHits: number; playTime: number;
}
/** Letztes Ergebnis in der Arena (Anzeige an der Werkbank) */
export interface RunResult { win: boolean; time: number; kills: number; rank: string; credits: number; scrap: number; }
/** The save shape (design 1.8): SaveDataV2 from the contracts */
export type SaveData = SaveDataV2;

export function freshSettings(): Settings {
  return {
    version: SETTINGS_VERSION, music: 0.7, sfx: 0.85, voice: 0.8, shake: 1, hitstop: 1,
    bloom: true, scanlines: true, chroma: true, calm: false, colorblind: false, dmgNumbers: true, textSize: 1, lang: 'auto',
    keys: structuredClone(DEFAULT_KEYS), touch: { size: 1, opacity: 0.75, left: false, offX: 0, offY: 0 },
    vibration: true, showFps: false, lights: true, aimLines: false, quality: 'auto', prompts: 'auto', aimAssist: 1,
    autoCharged: true, autoFire: false, rumble: true, autoTarget: false, guide: true, autopilot: false, touchAbility: 0,
  };
}
export function freshStats(): LifeStats {
  return { kills: 0, finishers: 0, perfects: 0, counters: 0, maxCombo: 0, dashes: 0, runs: 0, wins: 0, deaths: 0, bosses: 0, launches: 0, airHits: 0, playTime: 0 };
}
/** An empty build with the starter frame */
export const emptyBuild = (): BuildDef => ({ name: '', frame: STARTER_FRAME, equip: {} });

/** New save: the starter build (design 2.8) as real items in the stash, equipped in build 0 */
export function fresh(slot = 0, difficulty: DifficultyId = 'normal'): SaveData {
  const now = new Date().toISOString();
  const stash: Item[] = STARTER_ITEMS.map((it, i) => ({ ...structuredClone(it), uid: i + 1 }));
  const builds = Array.from({ length: BUILD_COUNT }, emptyBuild);
  for (const it of stash) builds[0].equip[homeSlot(it.slot)] = it.uid;
  return {
    version: SAVE_VERSION, slot, created: now, updated: now, name: 'Null', difficulty,
    stats: freshStats(), last: null,
    stash, builds, activeBuild: 0, sigMiss: {},
    kills: {}, counters: {}, unlocked: [],
    credits: 0, scrap: 0,
    threat: { max: 1, cur: 1 },
    mastery: {}, calib: { points: 0, nodes: {} }, orders: {}, trackers: {}, weekly: { week: '', best: 0 },
    flags: { firstMission: 0 },
    nextUid: stash.length + 1, codex: {}, abPick: {}, ring: defaultRing({ stash, builds, activeBuild: 0 }), run: null,
  };
}

// --- migrate helpers ---

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/**
 * Deep merge of raw data into the defaults: keys of `base` keep their type (wrong types fall back to the default),
 * nested objects merge recursively, arrays are taken when raw has an array, keys unknown to `base` are kept (open
 * records like kills or pity; sanitised by the caller).
 */
export function deepMerge<T>(base: T, raw: unknown): T {
  if (!isObj(base) || !isObj(raw)) return base;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(raw)) {
    const b = (base as Record<string, unknown>)[k];
    if (b === undefined) out[k] = v;
    else if (b === null) out[k] = v ?? null;
    else if (Array.isArray(b)) { if (Array.isArray(v)) out[k] = v; }
    else if (isObj(b)) out[k] = deepMerge(b, v);
    else if (typeof b === typeof v && (typeof v !== 'number' || Number.isFinite(v))) out[k] = v;
  }
  return out as T;
}
/** Keep only finite numbers of an open record */
function numRecord(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (isObj(v)) for (const [k, x] of Object.entries(v)) if (typeof x === 'number' && Number.isFinite(x)) out[k] = x;
  return out;
}
const ren = (table: Record<string, string>, id: unknown): string => (typeof id === 'string' ? table[id] ?? id : '');

/**
 * The unit of an item stored before version 4 (no `unit` field): same base and maker, GS 1 = the start unit of this
 * base, otherwise the worn one (E-081).
 */
function oldUnit(base: string, maker: string, gs: number): UnitDef | undefined {
  if (gs <= 1) { const st = startUnit(base, maker); if (st) return st; }
  return wornUnit(base, maker);
}
/**
 * One stored item made valid against the data (renamed ids, unknown parts dropped); null = unusable. Only uid and
 * unit are read (and, for saves before version 4, base, maker and item level to find the unit); everything else
 * comes fresh from the unit's row.
 */
export function sanitizeItem(raw: unknown): Item | null {
  if (!isObj(raw)) return null;
  const uid = num(raw.uid, 0);
  if (uid <= 0 || !Number.isInteger(uid)) return null;
  let u = typeof raw.unit === 'string' ? findUnit(ren(RENAMED.units, raw.unit)) : undefined;
  if (!u) {
    const base = findBase(ren(RENAMED.bases, raw.base));
    if (!base) return null;
    let maker = ren(RENAMED.makers, raw.maker);
    if (base.family && isMaker(base.family) && ['head', 'torso', 'arms', 'legs', 'back'].includes(base.slot)) maker = base.family;
    if (!isMaker(maker)) maker = 'ferrox';
    u = oldUnit(base.id, maker, num(raw.gs, 1));
  }
  if (!u) return null;
  const it: Item = { ...unitSeed(u), uid };
  if (raw.seen === true) it.seen = true;
  return validateItem(it).length ? null : it;
}
/** Version 2 had one weapon slot per kind; version 3 has two hands (old melee weapon right, old ranged weapon left) */
const V2_SLOT: Record<string, EquipSlot> = { melee: 'handR', ranged: 'handL' };
function sanitizeBuild(raw: unknown, items: Map<number, Item>, version: number): BuildDef {
  const b = emptyBuild();
  if (!isObj(raw)) return b;
  if (typeof raw.name === 'string') b.name = raw.name.slice(0, 40);
  if (FRAMES.some((f) => f.id === raw.frame)) b.frame = raw.frame as BuildDef['frame'];
  if (isObj(raw.equip)) {
    const used = new Set<number>();
    for (const [key, uid] of Object.entries(raw.equip)) {
      const slot = version < 3 && Object.hasOwn(V2_SLOT, key) ? V2_SLOT[key] : key;
      const it = items.get(num(uid, 0));
      if (version < 3 && Object.hasOwn(V2_SLOT, key) && it?.slot !== key) continue;
      if (it && !used.has(it.uid) && fitsSlot(it.slot, slot)) { b.equip[slot] = it.uid; used.add(it.uid); }
    }
  }
  return b;
}
function sanitizeRun(raw: unknown): RunState | null {
  if (!isObj(raw) || !isObj(raw.spec) || !isObj(raw.graph) || !Array.isArray((raw.graph as Record<string, unknown>).nodes)) return null;
  return raw as unknown as RunState;
}

/**
 * Bring any older save to the current version (design 1.8): deep merge of every record with fresh(), ids through
 * RENAMED, unknown units and bases dropped, builds pointing only at owned items of the right slot.
 * Version 1 (scaffold) had no items: it gets the starter build of fresh() and keeps credits, scrap and stats.
 */
export function migrate(raw: unknown, slot = 0): SaveData {
  const base = fresh(slot);
  if (!isObj(raw)) return base;
  const v = num(raw.version, 1);
  const s = deepMerge(base, raw);
  s.version = SAVE_VERSION;
  s.slot = slot;
  if (typeof s.name !== 'string' || !s.name) s.name = base.name;
  if (!['easy', 'normal', 'hard'].includes(s.difficulty)) s.difficulty = base.difficulty;
  if (v >= 2) {
    const seen = new Set<number>();
    s.stash = [];
    for (const r of Array.isArray(raw.stash) ? raw.stash : []) {
      const it = sanitizeItem(r);
      if (it && !seen.has(it.uid)) { seen.add(it.uid); s.stash.push(it); }
    }
    const byUid = new Map(s.stash.map((it) => [it.uid, it]));
    const rb = Array.isArray(raw.builds) ? raw.builds : [];
    s.builds = Array.from({ length: BUILD_COUNT }, (_, i) => sanitizeBuild(rb[i], byUid, v));
  }
  s.activeBuild = Math.max(0, Math.min(BUILD_COUNT - 1, Math.round(num(s.activeBuild, 0))));
  s.sigMiss = numRecord(s.sigMiss); s.kills = numRecord(s.kills); s.counters = numRecord(s.counters);
  s.flags = { ...base.flags, ...numRecord(s.flags) };
  s.orders = numRecord(s.orders); s.trackers = numRecord(s.trackers); s.codex = numRecord(s.codex);
  s.unlocked = s.unlocked.filter((x): x is string => typeof x === 'string');
  s.stats = { ...base.stats, ...numRecord(s.stats) } as LifeStats;
  s.last = isObj(s.last) ? s.last : null;
  s.run = sanitizeRun(s.run);
  const maxUid = s.stash.reduce((m, it) => Math.max(m, it.uid), 0);
  s.nextUid = Math.max(Math.round(num(s.nextUid, 1)), maxUid + 1);
  for (const k of ['credits', 'scrap'] as const) s[k] = Math.max(0, num(s[k], 0));
  s.mastery = sanitizeMastery(v < 7 ? null : raw.mastery);
  if (v < 4) toUnits(s, raw);
  dropDice(s, raw, v);
  // last: both only keep what the collection still has
  s.abPick = sanitizePicks(raw.abPick, s.stash);
  s.ring = sanitizeRing(v < 6 ? null : raw.ring, s);
  return s;
}
/** Fields of the old dice that version 5 removes from the save (deepMerge keeps unknown keys) */
const DICE_FIELDS = ['rank', 'starcores', 'archive', 'pity', 'blanks', 'shards', 'dust', 'maxGs'] as const;
/**
 * Version 5 (Teil 3.1b): the old dice leaves the save (on every load, so stray old keys never come back). Signature
 * misses of a version 4 save move from `pity['sig:<boss>']` to `sigMiss`; the flag of the first legendary goes;
 * builds lose their core sockets.
 */
function dropDice(s: SaveData, raw: Record<string, unknown>, v: number): void {
  // version 4 had already cleared the pity of older saves; version 5 has none
  const pity = v === 4 ? numRecord(raw.pity) : {};
  for (const k of Object.keys(pity)) if (k.startsWith('sig:') && !(k in s.sigMiss)) s.sigMiss[k] = pity[k];
  const o = s as unknown as Record<string, unknown>;
  for (const k of DICE_FIELDS) delete o[k];
  delete s.flags.firstLegend;
  for (const b of s.builds) delete (b as unknown as Record<string, unknown>).cores;
}
/**
 * Umzug auf feste Einheiten (Version 4, R13). sanitizeItem hat jeden Fund schon zur nächsten Einheit gemacht; hier:
 * was dabei wegfiel (Sekundärteile, unbekannte Grundformen) wird Schrott, die Grenze der Sammlung gilt, und was nach
 * R13 wegfällt, wird geleert (Leerkerne, Splitter und Kernstaub 1:1 in Schrott).
 */
function toUnits(s: SaveData, raw: Record<string, unknown>): void {
  const kept = new Set(s.stash.map((i) => i.uid));
  const lost = (Array.isArray(raw.stash) ? raw.stash : []).filter((r) => isObj(r) && !kept.has(num(r.uid, 0))).length;
  s.scrap += lost * UNIT_SCRAP.unit + num(raw.blanks, 0) + num(raw.shards, 0) + num(raw.dust, 0);
  scrapSurplusInto(s);
}
/**
 * Key bindings across versions. Before version 3 the phase-1 layout was saved (right mouse button dashed, F
 * interacted, no fire or ability actions): own bindings stay, but every code that a new default gives to ANOTHER
 * action is dropped (right click now fires, F is ability 4), and actions left empty get their defaults.
 * From version 3 on missing actions are completed with the defaults.
 */
export function migrateKeys(raw: unknown, version: number, def: Record<Action, string[]>): Record<Action, string[]> {
  const out = structuredClone(def);
  if (!raw || typeof raw !== 'object') return out;
  const old = raw as Partial<Record<string, unknown>>;
  const owner = new Map<string, Action>();
  for (const a of Object.keys(def) as Action[]) for (const c of def[a]) owner.set(c, a);
  for (const a of Object.keys(def) as Action[]) {
    const v = old[a];
    if (!Array.isArray(v)) continue;
    let codes = v.filter((c): c is string => typeof c === 'string');
    if (version < 3) {
      codes = codes.filter((c) => !c || (owner.get(c) ?? a) === a);
      if (!codes.some((c) => c)) continue;
      for (const c of def[a]) if (!codes.includes(c) && codes.length < 2) codes.push(c);
    }
    out[a] = codes;
  }
  return out;
}
export function migrateSettings(raw: unknown): Settings {
  const base = freshSettings();
  if (!raw || typeof raw !== 'object') return base;
  const s = raw as Partial<Settings>;
  const out = { ...base, ...s, version: SETTINGS_VERSION } as Settings;
  out.keys = migrateKeys(s.keys, s.version ?? 0, base.keys);
  out.touch = { ...base.touch, ...(s.touch ?? {}) };
  // Version 2: der Schalter für Regen und Nebel der Stadt-Kulisse ist weg (die Fabrik hat keinen Regen)
  delete (out as unknown as Record<string, unknown>).rain;
  // Version 5: Ziel-Linien der Gegner sind neu und standardmaessig aus (E-077)
  if (typeof out.aimLines !== 'boolean') out.aimLines = base.aimLines;
  // Version 6 (Teil 2.4): Auto-Hilfsziel, Wegweiser, Autopilot und der eine Fähigkeiten-Knopf sind neu
  for (const k of ['autoTarget', 'guide', 'autopilot'] as const) if (typeof out[k] !== 'boolean') out[k] = base[k];
  out.touchAbility = Number.isInteger(out.touchAbility) && out.touchAbility >= 0 && out.touchAbility < 4 ? out.touchAbility : base.touchAbility;
  return out;
}

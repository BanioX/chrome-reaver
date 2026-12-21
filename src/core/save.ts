/**
 * Spielstand (3 Plätze) und Einstellungen (gemeinsam): versioniert, mit Migration. Rein (keine Speicher-API) –
 * lesen/schreiben macht platform/storage.ts.
 * Neues Feld: Standardwert in fresh()/freshSettings() und, falls nötig, Umzug in migrate() mit neuer Version + Test.
 */
import { DEFAULT_KEYS, type Action } from '../input/keys';
import type { BuildDef, EquipSlot, Item, PrimarySlot, Rarity, RunState, SaveDataV2 } from './types';
import { PRIMARY_SLOTS, RARITIES, fitsSlot, homeSlot } from './types';
import { BUILD_COUNT, LEGEND_TIERS } from '../data/balance';
import { STARTER_FRAME, STARTER_ITEMS } from '../data/starter';
import { RENAMED } from '../data/renamed';
import { findBase } from '../data/bases';
import { findAbility } from '../data/abilities';
import { findLegend } from '../data/legends';
import { findProp } from '../data/props';
import { isMaker } from '../data/makers';
import { FRAMES } from '../data/frames';
import { UNIT_SCRAP } from '../data/units';
import { validateItem } from './items';
import { scrapSurplusInto, unitOf, unitSeed } from './units';

/**
 * 3: zwei Hand-Plätze (Zielbild R1): `equip.melee` -> `equip.handR`, `equip.ranged` -> `equip.handL`.
 * 4: feste Einheiten (Zielbild R13, Teil 3.1a, E-081): jeder Fund wird zur nächsten Einheit seiner Art (`unit`),
 *    Doppelte über der Grenze, Sekundärteile und Unbekanntes werden Schrott, Rang, Sternkerne, Archiv und Pity leer,
 *    Leerkerne, Splitter und Kernstaub 1:1 in Schrott.
 */
export const SAVE_VERSION = 4;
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
/** Letztes Ergebnis in der Arena (Anzeige im Hangar) */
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
export const emptyBuild = (): BuildDef => ({ name: '', frame: STARTER_FRAME, equip: {}, cores: [] });
const zeroRank = (): Record<PrimarySlot, number> =>
  Object.fromEntries(PRIMARY_SLOTS.map((k) => [k, 0])) as Record<PrimarySlot, number>;

/** New save: the starter build (design 2.8) as real items in the stash, equipped in build 0 */
export function fresh(slot = 0, difficulty: DifficultyId = 'normal'): SaveData {
  const now = new Date().toISOString();
  const stash: Item[] = STARTER_ITEMS.map((it, i) => ({ ...structuredClone(it), uid: i + 1 }));
  const builds = Array.from({ length: BUILD_COUNT }, emptyBuild);
  for (const it of stash) builds[0].equip[homeSlot(it.slot)] = it.uid;
  return {
    version: SAVE_VERSION, slot, created: now, updated: now, name: 'Null', difficulty,
    stats: freshStats(), last: null,
    stash, builds, activeBuild: 0, rank: zeroRank(), starcores: [], archive: {}, pity: {},
    kills: {}, counters: {}, unlocked: [],
    credits: 0, scrap: 0, blanks: 0, shards: 0, dust: 0,
    maxGs: 1, threat: { max: 1, cur: 1 },
    mastery: {}, calib: { points: 0, nodes: {} }, orders: {}, trackers: {}, weekly: { week: '', best: 0 },
    flags: { firstMission: 0, firstLegend: 0 },
    nextUid: stash.length + 1, codex: {}, run: null,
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

/** One stored item made valid against the data (renamed ids, unknown parts dropped); null = unusable */
export function sanitizeItem(raw: unknown): Item | null {
  if (!isObj(raw)) return null;
  const base = findBase(ren(RENAMED.bases, raw.base));
  const uid = num(raw.uid, 0);
  if (!base || uid <= 0 || !Number.isInteger(uid)) return null;
  const rarity: Rarity = base.sig ? 'signature'
    : (RARITIES as readonly string[]).includes(raw.rarity as string) && raw.rarity !== 'signature' ? raw.rarity as Rarity : 'normal';
  let maker = ren(RENAMED.makers, raw.maker);
  if (base.family && isMaker(base.family) && ['head', 'torso', 'arms', 'legs', 'back'].includes(base.slot)) maker = base.family;
  if (!isMaker(maker)) maker = 'ferrox';
  const it: Item = {
    uid, base: base.id, slot: base.slot, maker, rarity,
    gs: Math.max(1, Math.round(num(raw.gs, 1))),
    quality: Math.max(0, Math.min(100, Math.round(num(raw.quality, 50)))),
    props: [],
  };
  const seen = new Set<string>();
  for (const p of Array.isArray(raw.props) ? raw.props : []) {
    if (!isObj(p)) continue;
    const d = findProp(ren(RENAMED.props, p.id));
    if (!d || !d.slots.includes(it.slot) || seen.has(d.id)) continue;
    seen.add(d.id);
    it.props.push({ id: d.id, roll: Math.max(0, Math.min(1, num(p.roll, 0.5))) });
  }
  if (base.sig) it.abilities = base.sig.abilities.slice();
  else if (base.abilityPool && Array.isArray(raw.abilities)) {
    const ab = raw.abilities.map((a) => ren(RENAMED.abilities, a)).filter((a) => findAbility(a) && base.abilityPool!.includes(a));
    it.abilities = [...new Set(ab)];
  }
  const leg = (v: unknown): { id: string; tier: number } | undefined => {
    if (!isObj(v)) return undefined;
    const d = findLegend(ren(RENAMED.legends, v.id));
    if (!d || d.slot !== it.slot) return undefined;
    return { id: d.id, tier: Math.max(LEGEND_TIERS[0], Math.min(LEGEND_TIERS[1], Math.round(num(v.tier, 1)))) };
  };
  if (rarity === 'legendary' || rarity === 'ancient') { const l = leg(raw.legend); if (l) it.legend = l; }
  const imp = leg(raw.imprint);
  if (imp) it.imprint = imp;
  if (raw.locked === true) it.locked = true;
  if (raw.seen === true) it.seen = true;
  if (typeof raw.reforged === 'number') it.reforged = num(raw.reforged, 0);
  if (typeof raw.set === 'string') it.set = raw.set;
  if (Array.isArray(raw.sockets)) it.sockets = raw.sockets.map((x) => num(x, 0));
  // feste Einheit (Version 4): Werte, Effekt und Fähigkeiten kommen immer frisch aus der Tabelle
  const u = unitOf({ base: it.base, maker: it.maker, gs: it.gs, unit: typeof raw.unit === 'string' ? raw.unit : undefined });
  if (!u) return null;
  const fixed: Item = { ...unitSeed(u), uid };
  if (raw.seen === true) fixed.seen = true;
  return validateItem(fixed).length ? null : fixed;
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
  if (Array.isArray(raw.cores)) b.cores = raw.cores.map((x) => num(x, 0));
  return b;
}
function sanitizeRun(raw: unknown): RunState | null {
  if (!isObj(raw) || !isObj(raw.spec) || !isObj(raw.graph) || !Array.isArray((raw.graph as Record<string, unknown>).nodes)) return null;
  return raw as unknown as RunState;
}

/**
 * Bring any older save to the current version (design 1.8): deep merge of every record with fresh(), ids through
 * RENAMED, unknown bases/abilities/legends/props dropped, builds pointing only at owned items of the right slot.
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
  for (const k of PRIMARY_SLOTS) s.rank[k] = Math.max(0, Math.round(num(s.rank[k], 0)));
  for (const k of Object.keys(s.rank)) if (!(PRIMARY_SLOTS as readonly string[]).includes(k)) delete (s.rank as Record<string, number>)[k];
  s.archive = numRecord(s.archive);
  for (const k of Object.keys(s.archive)) { const n = RENAMED.legends[k]; if (n) { s.archive[n] = Math.max(s.archive[n] ?? 0, s.archive[k]); delete s.archive[k]; } }
  for (const k of Object.keys(s.archive)) if (!findLegend(k)) delete s.archive[k];
  s.pity = numRecord(s.pity); s.kills = numRecord(s.kills); s.counters = numRecord(s.counters);
  s.flags = { ...base.flags, ...numRecord(s.flags) };
  s.orders = numRecord(s.orders); s.trackers = numRecord(s.trackers); s.codex = numRecord(s.codex);
  s.unlocked = s.unlocked.filter((x): x is string => typeof x === 'string');
  s.starcores = s.starcores.filter((c) => isObj(c) && num(c.uid, 0) > 0 && typeof c.id === 'string');
  s.stats = { ...base.stats, ...numRecord(s.stats) } as LifeStats;
  s.last = isObj(s.last) ? s.last : null;
  s.run = sanitizeRun(s.run);
  const maxUid = s.stash.reduce((m, it) => Math.max(m, it.uid), 0);
  s.nextUid = Math.max(Math.round(num(s.nextUid, 1)), maxUid + 1);
  for (const k of ['credits', 'scrap', 'blanks', 'shards', 'dust'] as const) s[k] = Math.max(0, num(s[k], 0));
  if (v < 4) toUnits(s, raw);
  return s;
}
/**
 * Umzug auf feste Einheiten (Version 4, R13). sanitizeItem hat jeden Fund schon zur nächsten Einheit gemacht; hier:
 * was dabei wegfiel (Sekundärteile, unbekannte Grundformen) wird Schrott, die Grenze der Sammlung gilt, und was nach
 * R13 wegfällt, wird geleert (Leerkerne, Splitter und Kernstaub 1:1 in Schrott).
 */
function toUnits(s: SaveData, raw: Record<string, unknown>): void {
  const kept = new Set(s.stash.map((i) => i.uid));
  const lost = (Array.isArray(raw.stash) ? raw.stash : []).filter((r) => isObj(r) && !kept.has(num(r.uid, 0))).length;
  s.scrap += lost * UNIT_SCRAP.unit + s.blanks + s.shards + s.dust;
  s.blanks = 0; s.shards = 0; s.dust = 0;
  for (const k of PRIMARY_SLOTS) s.rank[k] = 0;
  s.starcores = []; s.archive = {}; s.pity = {};
  for (const b of s.builds) b.cores = [];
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

/**
 * Tables of the slice for docs/DESIGN.md and the wiki (both languages): weapons with abilities, body parts and
 * makers, properties, legends, the signature, elite properties, drop tables, rooms and the first mission.
 * Names come from src/i18n, numbers from src/data (no own numbers here).
 */
import { T, x, num, pct, table, type Lang } from './doclib';
import { BASES } from '../src/data/bases';
import { FIST_BASE } from '../src/data/weapons';
import { ABILITIES, findAbility } from '../src/data/abilities';
import { MAKERS } from '../src/data/makers';
import { PROPS } from '../src/data/props';
import { LEGENDS } from '../src/data/legends';
import { findMod } from '../src/data/modlist';
import { AFFIX_IDS } from '../src/data/elites';
import { DROP_TABLES } from '../src/data/drops';
import { FIRST_MISSION, FIRST_FIGHT, FIRST_ELITE, WAVE_MIX, ELITE_KINDS, KIND_WEIGHTS } from '../src/data/missions';
import { describeMod } from '../src/core/mods';
import { UNITS, unitCap } from '../src/data/units';
import { findProp } from '../src/data/props';
import { propValue } from '../src/core/items';
import { ROOM_BUDGET, ROOM_GEN, DROP, LEGEND_PITY, PROP_COUNT, MAHLWERK, MAHLWERK_WEAK } from '../src/data/balance';
import type { BaseDef, Rarity, Stats } from '../src/core/types';

const STAT_PCT = new Set(['meleeDmg', 'rangedDmg', 'abilityDmg', 'critChance', 'critDmg', 'attackSpeed', 'postureDmg', 'cdr', 'chargeGain', 'res_kinetic', 'res_energy', 'speed']);
const statText = (lang: Lang, id: string, v: number): string => `${T(lang, `stat.${id}`)} ${STAT_PCT.has(id) && Math.abs(v) < 3 ? pct(v, lang) : num(v, lang, 1)}`;
const stats = (lang: Lang, s: Partial<Stats>): string => Object.entries(s).filter(([, v]) => typeof v === 'number' && v !== 0).map(([k, v]) => statText(lang, k, v as number)).join(', ') || '–';
const abName = (lang: Lang, id: string): string => T(lang, `ab.${id}.name`);
const rar = (lang: Lang, r: Rarity): string => T(lang, `rar.${r}`);
/** Weapons with the fist of the empty hand (Zielbild R2: a family like any other, never a find) */
const weapons = (): BaseDef[] => [...BASES.filter((b) => b.slot === 'melee' || b.slot === 'ranged'), FIST_BASE];

/** Weapons: slot, hit numbers, ability pool (or the fixed signature abilities) */
export function weaponTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Waffe', 'Weapon'), x(lang, 'Platz', 'Slot'), x(lang, 'Werte', 'Stats'), x(lang, 'Fähigkeiten', 'Abilities'), x(lang, 'Beschreibung', 'Description')],
    weapons().map((b) => [T(lang, `w.${b.id}`), T(lang, `slot.${b.slot}`), stats(lang, b.stats),
      (b.sig ? b.sig.abilities : b.abilityPool ?? []).map((a) => abName(lang, a)).join(', ') + (b.sig ? x(lang, ' (fest, Signatur)', ' (fixed, signature)') : ''),
      T(lang, `w.${b.id}.desc`)]),
  );
}

/** Abilities: source, cooldown, charge cost, description */
export function abilityTable(lang: Lang): string[] {
  const src = (f: string): string => (f === 'melee' ? x(lang, 'Nahkampf', 'Melee') : f === 'ranged' ? x(lang, 'Fernkampf', 'Ranged') : x(lang, 'Kern', 'Core'));
  const used = new Set(weapons().flatMap((b) => (b.sig ? b.sig.abilities : b.abilityPool ?? [])));
  return table(
    [x(lang, 'Fähigkeit', 'Ability'), x(lang, 'Quelle', 'Source'), x(lang, 'Merkmale', 'Traits'), x(lang, 'Abklingzeit (s)', 'Cooldown (s)'), x(lang, 'Ladung', 'Charge'), x(lang, 'Beschreibung', 'Description')],
    ABILITIES.filter((a) => used.has(a.id)).map((a) => [abName(lang, a.id), src(a.from), a.tags.map((g) => T(lang, `tag.${g}`)).join(', '), num(a.cd, lang, 1), a.cost || '–', T(lang, `ab.${a.id}.desc`)]),
  );
}

/** Makers and their body parts */
export function makerTable(lang: Lang): string[] {
  return table([x(lang, 'Hersteller', 'Maker'), x(lang, 'Beschreibung', 'Description')], MAKERS.map((m) => [T(lang, `mk.${m.id}`), T(lang, `mk.${m.id}.desc`)]));
}
export function partTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Teil', 'Part'), x(lang, 'Platz', 'Slot'), x(lang, 'Hersteller', 'Maker'), x(lang, 'Grundwerte', 'Base stats'), x(lang, 'Beschreibung', 'Description')],
    BASES.filter((b) => b.slot !== 'melee' && b.slot !== 'ranged').map((b) => [T(lang, `w.${b.id}`), T(lang, `slot.${b.slot}`),
      b.family && MAKERS.some((m) => m.id === b.family) ? T(lang, `mk.${b.family}`) : '–', stats(lang, b.stats), T(lang, `w.${b.id}.desc`)]),
  );
}

/** Properties: stat, range at gs 1, slots */
export function propTable(lang: Lang): string[] {
  const v = (id: string, a: number): string => (STAT_PCT.has(id) ? pct(a, lang) : num(a, lang, 1));
  return [
    ...table([x(lang, 'Eigenschaft', 'Property'), x(lang, 'Spanne (GS 1)', 'Range (IL 1)'), x(lang, 'wächst mit GS', 'grows with IL'), x(lang, 'Plätze', 'Slots')],
      PROPS.map((p) => [T(lang, `stat.${p.stat}`), `${v(p.stat, p.range[0])} – ${v(p.stat, p.range[1])}`, p.scales ? x(lang, 'ja', 'yes') : x(lang, 'nein', 'no'), p.slots.map((s) => T(lang, `slot.${s}`)).join(', ')])),
    '',
    x(lang, 'Eigenschaften je Seltenheit: ', 'Properties per rarity: ') + (Object.entries(PROP_COUNT) as [Rarity, number][]).map(([r, n]) => `${rar(lang, r)} ${n}`).join(', ') + '.',
  ];
}

/** Legendary properties with their effect at potency 1 and 5 */
export function legendTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Legende', 'Legend'), x(lang, 'Platz', 'Slot'), x(lang, 'Wirkstufe 1', 'Potency 1'), x(lang, 'Wirkstufe 5', 'Potency 5')],
    LEGENDS.map((m) => [T(lang, `leg.${m.id}`), m.slot ? T(lang, `slot.${m.slot}`) : '–', describeMod(m, 1, lang), describeMod(m, 5, lang)]),
  );
}
/** Signature bases: where they come from, fixed abilities, passive */
export function signatureTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Signatur', 'Signature'), x(lang, 'Quelle', 'Source'), x(lang, 'Fähigkeiten', 'Abilities'), x(lang, 'Passiv', 'Passive')],
    BASES.filter((b) => b.sig).map((b) => {
      const mod = b.sig!.mod ? findMod(b.sig!.mod) : undefined;
      return [T(lang, `w.${b.id}`), T(lang, `b.${b.sig!.from}.name`), b.sig!.abilities.map((a) => (findAbility(a) ? abName(lang, a) : a)).join(', '), mod ? describeMod(mod, 1, lang) : '–'];
    }),
  );
}

/**
 * Feste Einheiten (Teil 3.1a, R13): Name, Platz, Hersteller, Fähigkeiten, Effekt, woher. Keine Seltenheit, keine
 * Stufe: jede Einheit hat immer dieselben Werte.
 */
export function unitTable(lang: Lang): string[] {
  const from: Record<string, [string, string]> = { start: ['Start', 'Start'], worn: ['von Gegnern getragen', 'worn by enemies'], boss: ['Boss', 'Boss'] };
  const fx = (u: (typeof UNITS)[number]): string => u.effect.map((e) => {
    const d = findProp(e.prop);
    return d ? `${statText(lang, d.stat, propValue(d, e.roll, u.power))}` : '';
  }).filter(Boolean).join(', ') || '–';
  const rows = UNITS.map((u) => {
    const b = BASES.find((x) => x.id === u.base)!;
    const kind = b.slot === 'melee' || b.slot === 'ranged' ? T(lang, `w.${b.id}`) : T(lang, `slot.${b.slot}`);
    const abs = b.sig ? b.sig.abilities : u.abilities ?? [];
    return [T(lang, `u.${u.id}`), kind, T(lang, `mk.${u.maker}`), abs.map((a) => abName(lang, a)).join(', ') || '–', fx(u), x(lang, ...from[u.from])];
  });
  return [
    ...table([x(lang, 'Einheit', 'Unit'), x(lang, 'Art', 'Kind'), x(lang, 'Hersteller', 'Maker'), x(lang, 'Fähigkeiten', 'Abilities'), x(lang, 'Effekt', 'Effect'), x(lang, 'Woher', 'Source')], rows),
    '',
    x(lang, `Jeder Fund ist eine feste Einheit mit immer denselben Werten. Von jeder Waffe darfst du ${unitCap('melee')} Stück besitzen (eine je Hand), von allem anderen ${unitCap('head')}. Was darüber hinausgeht, wird nach dem Einsatz von selbst Schrott.`,
      `Every find is a fixed unit with always the same values. You may own ${unitCap('melee')} of each weapon (one per hand) and ${unitCap('head')} of everything else. Anything beyond that turns into scrap after the mission by itself.`),
  ];
}

/** Elite properties */
export function affixTable(lang: Lang): string[] {
  return table([x(lang, 'Elite-Eigenschaft', 'Elite property'), x(lang, 'Wirkung', 'Effect')], AFFIX_IDS.map((a) => [T(lang, `affix.${a}`), T(lang, `affix.${a}.desc`)]));
}

/** Drop tables: per source rarity weights, minimum, items, worn gear */
export function dropTable(lang: Lang): string[] {
  const name: Record<string, [string, string]> = {
    enemy: ['Gegner besiegt', 'Enemy killed'], tear: ['Abriss', 'Tear'], eliteDeath: ['Elite besiegt', 'Elite killed'],
    cache: ['Vorrats-Container', 'Cache container'], bossTear: ['Abriss am Boss', 'Boss tear'], boss: ['Boss besiegt', 'Boss killed'],
  };
  const rows = Object.values(DROP_TABLES).map((d) => {
    const all = Object.values(d.weights).reduce((a, b) => a + (b ?? 0), 0) || 1;
    return [x(lang, ...(name[d.kind] ?? [d.kind, d.kind])), (Object.entries(d.weights) as [Rarity, number][]).map(([r, w]) => `${rar(lang, r)} ${pct(w / all, lang)}`).join(', '),
      rar(lang, d.minRarity), d.kind === 'enemy' ? pct(DROP.normalItemChance, lang) : String(d.items), d.worn ? x(lang, 'ja', 'yes') : x(lang, 'nein', 'no')];
  });
  return [
    ...table([x(lang, 'Quelle', 'Source'), x(lang, 'Seltenheiten', 'Rarities'), x(lang, 'Mindestens', 'At least'), x(lang, 'Gegenstände', 'Items'), x(lang, 'Was er trug', 'What it wore')], rows),
    '',
    x(lang, `Ein Abriss lässt immer das abgerissene Teil fallen. Garantie: spätestens nach ${LEGEND_PITY} seltenen oder besseren Funden ohne Legende kommt eine Legende. Die Signatur des Bosses fällt beim ersten Sieg sicher, danach mit Garantie nach ${DROP.sigPity} Fehlversuchen.`,
      `A tear always drops the torn part. Guarantee: at the latest after ${LEGEND_PITY} rare or better finds without a legendary, a legendary drops. The boss signature drops for sure on the first win, later guaranteed after ${DROP.sigPity} misses.`),
  ];
}

/** Boss weak points and phases */
export function bossPartTable(lang: Lang): string[] {
  const parts = Object.entries(MAHLWERK_WEAK).map(([id, w]) => [T(lang, `boss.part.${id}`), num(w.posture, lang, 0), pct(w.growth, lang)]);
  return [
    ...table([x(lang, 'Schwachpunkt', 'Weak point'), x(lang, 'Haltung', 'Posture'), x(lang, 'mehr je Taumel', 'more per stagger')], parts),
    '',
    x(lang, `Phasen bei 100, 66 und 33 % Struktur, keine wird übersprungen. Taumel ${MAHLWERK.stagger} s. Phase 1: ${T(lang, 'b.mahlwerk.p1')} Phase 2: ${T(lang, 'b.mahlwerk.p2')}`,
      `Phases at 100, 66 and 33 % structure, none is skipped. Stagger ${MAHLWERK.stagger} s. Phase 1: ${T(lang, 'b.mahlwerk.p1')} Phase 2: ${T(lang, 'b.mahlwerk.p2')}`),
  ];
}

/** Room kinds: size, waves, cover and hazards */
export function roomTable(lang: Lang): string[] {
  const rng = (r: readonly [number, number]): string => (r[0] === r[1] ? String(r[0]) : `${r[0]}–${r[1]}`);
  const waves = (k: string): string => {
    if (k === 'fight') return `${ROOM_BUDGET.fight.waves} × ${rng(ROOM_BUDGET.fight.perWave)}`;
    if (k === 'elite') return `1 Elite + ${ROOM_BUDGET.elite.waves} × ${rng(ROOM_BUDGET.elite.perWave)}`;
    return '–';
  };
  return [
    ...table([x(lang, 'Raum', 'Room'), x(lang, 'Grösse (Kacheln)', 'Size (tiles)'), x(lang, 'Wellen', 'Waves'), x(lang, 'Kisten', 'Crates'), x(lang, 'Kühltanks', 'Coolant tanks'), x(lang, 'Bänder', 'Conveyors'), x(lang, 'Pressen', 'Presses'), x(lang, 'Gewicht', 'Weight')],
      (Object.keys(ROOM_GEN) as (keyof typeof ROOM_GEN)[]).map((k) => { const g = ROOM_GEN[k]; return [T(lang, `room.${k}`), `${rng(g.cols)} × ${rng(g.rows)}`, waves(k), rng(g.crates), rng(g.tanks), rng(g.conveyors), rng(g.presses), KIND_WEIGHTS[k] ?? '–']; })),
    '',
    x(lang, 'Gegner in den Wellen (Gewicht): ', 'Enemies in the waves (weight): ') + Object.entries(WAVE_MIX).map(([id, w]) => `${T(lang, `e.${id}.name`)} ${w}`).join(', ') + '. ' +
      x(lang, 'Eliten: ', 'Elites: ') + ELITE_KINDS.map((id) => T(lang, `e.${id}.name`)).join(', ') + '.',
  ];
}

/** The fixed first mission */
export function firstMissionTable(lang: Lang): string[] {
  const script = (s?: string): string => s === 'first_fight' ? FIRST_FIGHT.map((w, i) => `${x(lang, 'Welle', 'Wave')} ${i + 1}: ${w.map(([id, n]) => `${n} × ${T(lang, `e.${id}.name`)}`).join(', ')}`).join('; ')
    : s === 'first_elite' ? `${T(lang, `e.${FIRST_ELITE.kind}.name`)}, ${T(lang, `affix.${FIRST_ELITE.affix}`)}` : '–';
  return table([x(lang, 'Schritt', 'Step'), x(lang, 'Raum', 'Room'), x(lang, 'Belohnung', 'Reward'), x(lang, 'Ablauf', 'Script')],
    FIRST_MISSION.map((r) => [r.layer + 1, T(lang, `room.${r.kind}`), T(lang, `reward.${r.reward.kind}`), script(r.script)]));
}

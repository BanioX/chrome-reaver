/**
 * Tables of the slice for docs/DESIGN.md and the wiki (both languages): weapons with abilities, body parts and
 * makers, fixed units with their effects, the signature, elite properties, drop sources, rooms and the first mission.
 * Names come from src/i18n, numbers from src/data (no own numbers here).
 */
import { T, x, num, pct, table, type Lang } from './doclib';
import { BASES } from '../src/data/bases';
import { FIST_BASE } from '../src/data/weapons';
import { ABILITIES, findAbility } from '../src/data/abilities';
import { MAKERS } from '../src/data/makers';
import { findMod } from '../src/data/modlist';
import { AFFIX_IDS } from '../src/data/elites';
import { FIRST_MISSION, FIRST_FIGHT, FIRST_ELITE, WAVE_MIX, ELITE_KINDS, KIND_WEIGHTS } from '../src/data/missions';
import { describeMod } from '../src/core/mods';
import { UNITS, findUnitFx, unitCap } from '../src/data/units';
import { MASTERY_XP, ROOM_BUDGET, ROOM_GEN, DROP, ITEM_CHANCE, MAHLWERK, MAHLWERK_WEAK } from '../src/data/balance';
import { MASTERY, type MasteryReward } from '../src/data/mastery';
import type { BaseDef, Stats } from '../src/core/types';

const STAT_PCT = new Set(['meleeDmg', 'rangedDmg', 'abilityDmg', 'critChance', 'critDmg', 'attackSpeed', 'postureDmg', 'cdr', 'chargeGain', 'res_kinetic', 'res_energy', 'speed']);
const statText = (lang: Lang, id: string, v: number): string => `${T(lang, `stat.${id}`)} ${STAT_PCT.has(id) && Math.abs(v) < 3 ? pct(v, lang) : num(v, lang, 1)}`;
const stats = (lang: Lang, s: Partial<Stats>): string => Object.entries(s).filter(([, v]) => typeof v === 'number' && v !== 0).map(([k, v]) => statText(lang, k, v as number)).join(', ') || '–';
const abName = (lang: Lang, id: string): string => T(lang, `ab.${id}.name`);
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

/** Mastery of the weapon families (Teil 3.3): what each level gives, the fork with both branches */
export function masteryTable(lang: Lang): string[] {
  const n = (id: string): string => `**${T(lang, 'ms.' + id)}:** ${T(lang, `ms.${id}.d`)}`;
  const cell = (r: MasteryReward): string => (r.t === 'ability' ? `${T(lang, 'ms.ability')} ${abName(lang, r.id)}` : r.t === 'mod' ? n(r.mod.id) : r.t === 'fork' ? `A ${n(r.a.id)} B ${n(r.b.id)}` : n(r.id));
  return table(
    [x(lang, 'Familie', 'Family'), x(lang, 'Je Stufe', 'Per level'), ...[2, 3, 4, 5].map((l) => `${x(lang, 'Stufe', 'Level')} ${l}`)],
    MASTERY.map((m) => [T(lang, 'w.' + m.id), T(lang, 'ms.grow.' + m.grow.k).replace('{v}', String(Math.round(m.grow.v * 100))), ...m.at.map(cell)]),
  );
}
export const masteryXp = (lang: Lang): string => MASTERY_XP.slice(1).map((v, i) => `${x(lang, 'Stufe', 'Level')} ${i + 2}: ${v}`).join(', ');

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
 * Feste Einheiten (Teil 3.1a, R13; Wirkung Teil 3.1b): Name, Platz, Hersteller, Fähigkeiten, Effekt (Zahl und
 * Wirkung), woher. Keine Seltenheit, keine Stufe: jede Einheit hat immer dieselben Werte.
 */
export function unitTable(lang: Lang): string[] {
  const from: Record<string, [string, string]> = { start: ['Start', 'Start'], worn: ['von Gegnern getragen', 'worn by enemies'], boss: ['Boss', 'Boss'] };
  const fx = (u: (typeof UNITS)[number]): string => {
    const m = u.fx ? findUnitFx(u.fx) : undefined;
    return [stats(lang, u.bonus), m ? describeMod(m, 1, lang) : ''].filter((t) => t && t !== '–').join('. ') || '–';
  };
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

/** Drop sources: what each one gives (always fixed units, no rarity roll) */
export function dropTable(lang: Lang): string[] {
  const rows: [string, string, string][] = [
    [x(lang, 'Gegner besiegt', 'Enemy killed'), pct(ITEM_CHANCE.normal, lang) + x(lang, ' (zäh ', ' (tough ') + pct(ITEM_CHANCE.tough, lang) + ')', x(lang, 'meist was er trug', 'mostly what it wore')],
    [x(lang, 'Abriss', 'Tear'), '1', x(lang, 'genau das abgerissene Teil', 'exactly the torn part')],
    [x(lang, 'Elite besiegt', 'Elite killed'), '1', x(lang, 'ein Teil, das sie noch trug', 'a part it still wore')],
    [x(lang, 'Vorrats-Container', 'Cache container'), String(DROP.cacheItems), x(lang, 'aus der Tragetabelle der Zone', 'from the zone\'s wear table')],
    [x(lang, 'Abriss am Boss', 'Boss tear'), '1', x(lang, 'das Teil der Schwachstelle; an der Faust die Signatur', 'the weak point\'s part; the signature at the fist')],
    [x(lang, 'Boss besiegt', 'Boss killed'), String(DROP.bossItems), x(lang, 'aus der Tragetabelle der Zone', 'from the zone\'s wear table')],
  ];
  return [
    ...table([x(lang, 'Quelle', 'Source'), x(lang, 'Funde', 'Finds'), x(lang, 'Welche Einheit', 'Which unit')], rows),
    '',
    x(lang, `Ein Abriss lässt immer das abgerissene Teil fallen. Die Signatur des Bosses fällt beim ersten Sieg sicher, danach mit ${pct(DROP.sigChance, lang)} und spätestens nach ${DROP.sigPity} Fehlversuchen.`,
      `A tear always drops the torn part. The boss signature drops for sure on the first win, later with ${pct(DROP.sigChance, lang)} and at the latest after ${DROP.sigPity} misses.`),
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

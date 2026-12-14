/**
 * Gemeinsame Bausteine für docs/DESIGN.md (scripts/design-doc.ts) und das Wiki (scripts/wiki.ts):
 * Pfad zum Repo, Zahlenformat, Tabellen aus den Spieldaten. Grundform; wächst mit den Inhalten.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setLang, t, has } from '../src/i18n';
import { ENEMIES } from '../src/data/enemies';
import { BOSSES } from '../src/data/bosses';
import { MELEE } from '../src/data/melee';
import { DIFFICULTIES } from '../src/core/world';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export type Lang = 'de' | 'en';
export const num = (v: number, lang: Lang = 'de', d = 2): string => {
  const s = (Math.round(v * 10 ** d) / 10 ** d).toString();
  return lang === 'de' ? s.replace('.', ',') : s;
};
export const pct = (v: number, lang: Lang = 'de'): string => `${num(v * 100, lang, 1)}${lang === 'de' ? ' %' : '%'}`;
export const mmss = (s: number): string => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
export const hex6 = (c: number): string => '#' + c.toString(16).padStart(6, '0');

/** Spieltext in einer Sprache; fehlt der Schlüssel, bricht die Erzeugung ab */
export function T(lang: Lang, key: string): string {
  setLang(lang);
  if (!has(key)) throw new Error(`Text fehlt in src/i18n: ${key}`);
  return t(key);
}

const x = (lang: Lang, de: string, en: string): string => (lang === 'de' ? de : en);
const table = (head: string[], rows: (string | number)[][]): string[] => [
  '| ' + head.join(' | ') + ' |',
  '|' + head.map(() => '---').join('|') + '|',
  ...rows.map((r) => '| ' + r.map((c) => String(c).replace(/\|/g, '\\|')).join(' | ') + ' |'),
];

export function enemyTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Gegner', 'Enemy'), 'KI', x(lang, 'Leben', 'Health'), x(lang, 'Tempo', 'Speed'), x(lang, 'Panzer', 'Armor'), x(lang, 'Angriffe', 'Attacks'), 'Credits', x(lang, 'Beschreibung', 'Description')],
    ENEMIES.map((e) => [T(lang, `e.${e.id}.name`), e.ai, e.hp, e.speed, pct(e.armor, lang), e.attacks.map((a) => a.kind).join(', ') || '–', e.credits, T(lang, `e.${e.id}.desc`)]),
  );
}

export function bossTable(lang: Lang): string[] {
  return table(
    ['Boss', x(lang, 'Leben', 'Health'), x(lang, 'Panzer', 'Armor'), x(lang, 'Phasen', 'Phases'), x(lang, 'Angriffe', 'Attacks'), 'Credits', x(lang, 'Schrott', 'Scrap')],
    BOSSES.map((b) => [T(lang, `b.${b.id}.name`), b.hp, pct(b.armor, lang), b.phases.length, [...new Set(b.phases.flatMap((p) => p.attacks.map((a) => a.kind)))].join(', '), b.credits, b.scrap]),
  );
}

export function meleeTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Nahkampfwaffe', 'Melee weapon'), x(lang, 'Schaden', 'Damage'), x(lang, 'Kritisch', 'Crit'), x(lang, 'Kombo-Schläge', 'Combo hits'), x(lang, 'Beschreibung', 'Description')],
    MELEE.map((m) => [T(lang, `melee.${m.id}.name`), m.dmg, pct(m.crit, lang), m.chain.length, T(lang, `melee.${m.id}.desc`)]),
  );
}

export function difficultyTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Stufe', 'Level'), x(lang, 'Gegner-Leben', 'Enemy health'), x(lang, 'Gegner-Schaden', 'Enemy damage'), x(lang, 'Eigener Schaden', 'Own damage')],
    DIFFICULTIES.map((d) => [T(lang, `diff.${d.id}`), '×' + num(d.enemyHp, lang), '×' + num(d.enemyDmg, lang), '×' + num(d.playerDmg, lang)]),
  );
}

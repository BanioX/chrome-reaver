/**
 * Gemeinsame Bausteine für docs/DESIGN.md (scripts/design-doc.ts) und das Wiki (scripts/wiki.ts):
 * Pfad zum Repo, Zahlenformat, Tabellen aus den Spieldaten. Grundform; wächst mit den Inhalten.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setLang, t, has } from '../src/i18n';
import { COMBAT_ENEMIES, ENEMIES, variantsOf } from '../src/data/enemies';
import { ATK_NEEDS, BOSSES, bossEnemyDef, type BossAtkId } from '../src/data/bosses';
import { MELEE } from '../src/data/melee';
import { DIFFICULTIES } from '../src/core/world';
import { ARENAS, ARENA_WAVES, TEST_RUN } from '../src/data/arenas';
import { baseStats } from '../src/data/stats';
import { RANKS, RANK_AT } from '../src/core/damage';
import { FINISHER_RANGE, COMBO_KEEP, PERFECT_SLOWMO, MAHLWERK_ATK } from '../src/data/balance';
import { DEFAULT_KEYS, PAD, ACTIONS, keyLabel } from '../src/input/keys';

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

export const x = (lang: Lang, de: string, en: string): string => (lang === 'de' ? de : en);
export const table = (head: string[], rows: (string | number)[][]): string[] => [
  '| ' + head.join(' | ') + ' |',
  '|' + head.map(() => '---').join('|') + '|',
  ...rows.map((r) => '| ' + r.map((c) => String(c).replace(/\|/g, '\\|')).join(' | ') + ' |'),
];

export function enemyTable(lang: Lang): string[] {
  const lay = (e: (typeof ENEMIES)[number]): string => `${pct(e.layers.shield, lang)} / ${pct(e.layers.armor, lang)} / ${pct(e.layers.structure, lang)}`;
  const atk = (e: (typeof ENEMIES)[number]): string => [...new Set(variantsOf(e.id, false).flatMap((v) => v.attacks.map((a) => a.id ?? a.kind)))].join(', ') || '–';
  return table(
    [x(lang, 'Gegner', 'Enemy'), 'KI', x(lang, 'Klasse', 'Class'), x(lang, 'Schild / Panzer / Struktur', 'Shield / Armor / Structure'), x(lang, 'Tempo', 'Speed'), x(lang, 'Angriffe', 'Attacks'), x(lang, 'Teile', 'Parts'), x(lang, 'Beschreibung', 'Description')],
    COMBAT_ENEMIES.map((e) => [T(lang, `e.${e.id}.name`), e.ai, e.ttk, lay(e), e.speed, atk(e), (e.parts ?? []).join(', ') || '–', T(lang, `e.${e.id}.desc`)]),
  );
}

export function bossTable(lang: Lang): string[] {
  return table(
    ['Boss', x(lang, 'Schild / Panzer / Struktur', 'Shield / Armor / Structure'), x(lang, 'Phasen ab', 'Phases from'), x(lang, 'Angriffe je Phase', 'Attacks per phase'), x(lang, 'Schwachpunkte', 'Weak points'), x(lang, 'Signatur', 'Signature')],
    BOSSES.map((b) => {
      const d = bossEnemyDef(b);
      return [T(lang, `b.${b.id}.name`), `${pct(d.layers.shield, lang)} / ${pct(d.layers.armor, lang)} / ${pct(d.layers.structure, lang)}`, b.phases.map((p) => pct(p.at, lang)).join(' / '),
        b.phases.map((p, i) => `P${i + 1}: ${[...new Set([...p.attacks, ...(p.abilities ?? [])])].map((a) => T(lang, `boss.atk.${a}`)).join(', ')}`).join('; '),
        b.parts.map((p) => T(lang, `boss.part.${p}`)).join(', '), T(lang, `w.${b.sig}`)];
    }),
  );
}

/** Boss attacks: telegraph time and damage (learnable numbers) */
export function bossAttackTable(lang: Lang): string[] {
  const rows = Object.entries(MAHLWERK_ATK).map(([id, a]) => {
    const dmg = 'dmg' in a ? String(a.dmg) : id === 'suction' ? `${MAHLWERK_ATK.suction.grindDmg} / ${MAHLWERK_ATK.suction.tick} s` : id === 'maelstrom' ? x(lang, 'Wirbel', 'Whirl') : '–';
    const need = ATK_NEEDS[id as BossAtkId];
    return [T(lang, `boss.atk.${id}`), `${a.windup} s`, dmg, need ? T(lang, `boss.part.${need}`) : '–'];
  });
  return table([x(lang, 'Angriff', 'Attack'), x(lang, 'Warnzeit', 'Telegraph'), x(lang, 'Schaden', 'Damage'), x(lang, 'Braucht', 'Needs')], rows);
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

/** Namen der Hiebe einer Nahkampfwaffe (Kette 1 bis 5 und Sonderhiebe) */
const STEP_NAMES: Record<string, [string, string]> = {
  atk1: ['Kette 1', 'Chain 1'], atk2: ['Kette 2', 'Chain 2'], atk3: ['Kette 3', 'Chain 3'], atk4: ['Kette 4 (Vorstoss)', 'Chain 4 (lunge)'],
  atk5: ['Kette 5 (Wirbel)', 'Chain 5 (whirl)'], heavy: ['Schwerer Hieb (halten)', 'Heavy strike (hold)'], launch: ['Aufwärtsschlag', 'Launcher'],
  air: ['Luftschlag', 'Air strike'], slam: ['Stampfer', 'Slam'],
};

export function stepTable(lang: Lang, m: (typeof MELEE)[number]): string[] {
  const steps = [...m.chain, m.heavy, m.launcher, m.air, m.slam];
  return table(
    [x(lang, 'Hieb', 'Strike'), x(lang, 'Dauer (s)', 'Duration (s)'), x(lang, 'Schadensfaktor', 'Damage factor'), x(lang, 'Schaden', 'Damage'), x(lang, 'Reichweite', 'Range'), x(lang, 'Winkel', 'Arc'), x(lang, 'Taumeln (s)', 'Stagger (s)')],
    steps.map((s) => [(STEP_NAMES[s.anim] ?? [s.anim, s.anim])[lang === 'de' ? 0 : 1], num(s.dur, lang), '×' + num(s.dmg, lang), num(m.dmg * s.dmg, lang, 1), s.range, s.arc + '°', num(s.stagger, lang)]),
  );
}

export function controlsTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Aktion', 'Action'), x(lang, 'Tastatur und Maus', 'Keyboard and mouse'), x(lang, 'Gamepad (Knopf)', 'Gamepad (button)')],
    ACTIONS.filter((a) => a !== 'debug').map((a) => [
      T(lang, `ac.${a}`),
      DEFAULT_KEYS[a].map((c) => (c.startsWith('Mouse') ? [x(lang, 'Linke Maustaste', 'Left mouse'), x(lang, 'Mittlere Maustaste', 'Middle mouse'), x(lang, 'Rechte Maustaste', 'Right mouse')][Number(c.slice(5))] : keyLabel(c))).join(', '),
      (PAD[a] ?? []).join(', ') || '–',
    ]),
  );
}

export function rankTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Stil-Rang', 'Style rank'), x(lang, 'Ab Stilpunkten', 'From style points')],
    RANKS.map((r, i) => [r, RANK_AT[i]]),
  );
}

export function statsTable(lang: Lang): string[] {
  const b = baseStats();
  return table(
    [x(lang, 'Wert', 'Stat'), x(lang, 'Grundwert', 'Base value')],
    [
      [x(lang, 'Struktur', 'Structure'), b.structure],
      [x(lang, 'Schild', 'Shield'), b.shield],
      [x(lang, 'Panzer', 'Armor'), b.armor],
      [x(lang, 'Tempo', 'Speed'), b.speed],
      [x(lang, 'Kritische Chance', 'Crit chance'), pct(b.critChance, lang)],
      [x(lang, 'Kritischer Schaden', 'Crit damage'), '×' + num(b.critDmg, lang)],
      [x(lang, 'Dashes in Folge', 'Dashes in a row'), b.dashCharges],
      [x(lang, 'Dash-Abklingzeit (s)', 'Dash cooldown (s)'), num(b.dashCd, lang)],
      [x(lang, 'Dash-Weite', 'Dash distance'), b.dashDist],
      [x(lang, 'Perfekt-Ausweichen: Zeitfenster (s)', 'Perfect dodge window (s)'), num(b.perfectWindow, lang)],
      [x(lang, 'Overclock-Dauer (s)', 'Overclock duration (s)'), num(PERFECT_SLOWMO.t, lang)],
      [x(lang, 'Finisher-Reichweite (px, nur im Taumel)', 'Finisher range (px, staggered only)'), FINISHER_RANGE],
      [x(lang, 'Kombo bleibt (s)', 'Combo window (s)'), num(COMBO_KEEP, lang)],
    ],
  );
}

export function arenaTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Arena', 'Arena'), x(lang, 'Grösse (Kacheln)', 'Size (tiles)'), x(lang, 'Deckungen', 'Cover'), x(lang, 'Säulen', 'Pillars'), x(lang, 'Spawn-Punkte', 'Spawn points')],
    ARENAS.map((a) => [a.id, `${a.cols} × ${a.rows}`, a.coverCount, a.pillars ? x(lang, 'ja', 'yes') : x(lang, 'nein', 'no'), a.spawns]),
  );
}

export function waveTable(lang: Lang): string[] {
  return table(
    [x(lang, 'Welle', 'Wave'), x(lang, 'Gegner', 'Enemies'), x(lang, 'Elite-Chance', 'Elite chance')],
    [
      ...ARENA_WAVES.map((w, i) => [i + 1, w.groups.map(([id, n]) => `${n} × ${T(lang, `e.${id}.name`)}`).join(', '), pct(w.elite ?? 0, lang)]),
      [x(lang, 'Boss', 'Boss'), `1 × ${T(lang, `b.${TEST_RUN.boss}.name`)}`, '–'],
    ],
  );
}

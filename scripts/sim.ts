/**
 * Balance-Simulation: der Bot spielt die Testarena mit der echten Spiellogik, ohne Darstellung.
 *   npm run sim -- [--runs 8] [--skill 0.8] [--diff normal] [--out docs/BALANCE.md]
 * Gleiche Parameter ergeben dasselbe Ergebnis (fester Tick, Seed-Zufall), keine Zeitstempel.
 *
 * Aufbau für spätere Phasen: PROFILES sind Bau-Profile (Nahkampfwaffe, später Fernkampf, Rahmen, Teile),
 * SCENARIOS sind Einsätze (heute nur die Testarena). Beute-Statistik kommt in LOOT_STATS dazu, sobald es Beute gibt.
 */
import { writeFileSync } from 'node:fs';
import { World, DIFFICULTIES } from '../src/core/world';
import { generateLevel } from '../src/core/levelgen';
import { ArenaRun, type ArenaResult } from '../src/core/arena';
import { Bot } from '../src/core/bot';
import { MELEE } from '../src/data/melee';
import { TEST_RUN } from '../src/data/arenas';
import type { MeleeDef } from '../src/core/types';

const STEP = 1 / 60;
const args = process.argv.slice(2);
const arg = (k: string, d: string): string => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const RUNS = Number(arg('runs', '8'));
const SKILL = Number(arg('skill', '0.8'));
const DIFF = arg('diff', 'normal');
const OUT = arg('out', '');

/** Bau-Profil eines Laufs. Phase 1: nur die Klinge, spätere Phasen ergänzen Fernkampf, Rahmen und Teile. */
interface Profile { id: string; name: string; melee: MeleeDef }
const PROFILES: Profile[] = MELEE.map((m) => ({ id: m.id, name: m.id, melee: m }));

/** Einsatz, den der Bot spielt. Phase 1: nur die Testarena. */
interface Scenario { id: string; name: string; run: typeof TEST_RUN }
const SCENARIOS: Scenario[] = [{ id: 'test_hall', name: 'Testarena', run: TEST_RUN }];

export interface SimRow extends ArenaResult { dealt: number; deaths: number }

function play(sc: Scenario, pr: Profile, seed: number): SimRow {
  const level = generateLevel({ seed: seed % 9973, arena: sc.run.arena });
  const diff = DIFFICULTIES.find((d) => d.id === DIFF) ?? DIFFICULTIES[1];
  const w = new World(level, { seed, diff, melee: pr.melee });
  let dealt = 0;
  const orig = w.hitEnemy.bind(w);
  w.hitEnemy = (e, h) => { const d = orig(e, h); dealt += d; return d; };
  const run = new ArenaRun(w, { waves: sc.run.waves, boss: sc.run.boss, par: sc.run.par });
  const bot = new Bot(SKILL, seed * 31 + 7);
  const limit = Math.max(600, sc.run.par * 4);
  const done = (win: boolean): SimRow => { const r = run.result(win); return { ...r, dealt, deaths: win ? 0 : 1 }; };
  for (let t = 0; ; t += STEP) {
    w.step(STEP, bot.think(w, STEP));
    run.update(STEP * w.slow);
    const end = run.ended();
    if (end) return done(end === 'win');
    if (t > limit) return done(false);
  }
}

const avg = (rows: SimRow[], f: (r: SimRow) => number): number => rows.reduce((s, r) => s + f(r), 0) / Math.max(1, rows.length);
const n0 = (v: number): string => String(Math.round(v));
const n1 = (v: number): string => (Math.round(v * 10) / 10).toString().replace('.', ',');

const L: string[] = [
  '<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->',
  '# Balance: Simulation',
  '',
  '**Stand Phase 1: nur Testarena.** Der Bot spielt die Arena mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung.',
  `Läufe je Profil: ${RUNS}, Bot-Geschick ${SKILL}, Schwierigkeit ${DIFF}. Gleiche Parameter ergeben dasselbe Ergebnis.`,
  '',
];
for (const sc of SCENARIOS) {
  for (const pr of PROFILES) {
    const rows: SimRow[] = [];
    for (let i = 0; i < RUNS; i++) rows.push(play(sc, pr, 1000 + i * 7919));
    const wins = rows.filter((r) => r.win).length;
    const mins = avg(rows, (r) => r.time) / 60;
    L.push(
      `## ${sc.name}, Profil ${pr.name}`, '',
      '| Lauf | Ergebnis | Zeit (s) | Welle | Abschüsse | Schaden verteilt | Schaden erlitten | Tode | Wertung |',
      '|---|---|---|---|---|---|---|---|---|',
      ...rows.map((r, i) => `| ${i + 1} | ${r.win ? 'Sieg' : 'verloren'} | ${n0(r.time)} | ${r.wave} | ${r.kills} | ${n0(r.dealt)} | ${n0(r.dmgTaken)} | ${r.deaths} | ${r.rank} |`),
      '',
      '| Kennzahl | Wert |', '|---|---|',
      `| Siege | ${wins} von ${RUNS} |`,
      `| Mittlere Dauer bis zum Ende | ${n0(avg(rows, (r) => r.time))} s |`,
      `| Mittlere Zeit der Siege | ${wins ? n0(rows.filter((r) => r.win).reduce((s, r) => s + r.time, 0) / wins) + ' s' : '–'} |`,
      `| Tode je Lauf | ${n1(avg(rows, (r) => r.deaths))} |`,
      `| Schaden verteilt je Lauf | ${n0(avg(rows, (r) => r.dealt))} |`,
      `| Schaden erlitten je Lauf | ${n0(avg(rows, (r) => r.dmgTaken))} |`,
      `| Abschüsse je Minute | ${n1(avg(rows, (r) => r.kills) / Math.max(0.01, mins))} |`,
      `| Boss erreicht und besiegt | ${rows.filter((r) => r.boss).length} von ${RUNS} |`,
      '',
    );
  }
}
L.push(
  '## Später',
  '',
  '- Bau-Profile (Nahkampf, Fernkampf, Rahmen, Teile) als weitere Einträge in `PROFILES`.',
  '- Beute-Statistik (Funde je Raum, Seltenheiten, Pity) in einem eigenen Abschnitt, sobald es Beute gibt.',
  '',
);
const text = L.join('\n');
console.log(text);
if (OUT) writeFileSync(OUT, text);

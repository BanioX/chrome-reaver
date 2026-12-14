/**
 * Balance-Simulation (Grundform): der Bot spielt die Testarena mit der echten Spiellogik, ohne Darstellung.
 *   npm run sim -- [--runs 8] [--skill 0.8] [--diff normal] [--out datei.md]
 * Gleiche Parameter ergeben dasselbe Ergebnis (fester Tick, Seed-Zufall).
 */
import { writeFileSync } from 'node:fs';
import { World, DIFFICULTIES } from '../src/core/world';
import { generateLevel } from '../src/core/levelgen';
import { ArenaRun, type ArenaResult } from '../src/core/arena';
import { Bot } from '../src/core/bot';
import { MELEE } from '../src/data/melee';
import { TEST_RUN } from '../src/data/arenas';

const STEP = 1 / 60;
const args = process.argv.slice(2);
const arg = (k: string, d: string): string => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const RUNS = Number(arg('runs', '8'));
const SKILL = Number(arg('skill', '0.8'));
const DIFF = arg('diff', 'normal');
const OUT = arg('out', '');

function play(seed: number): ArenaResult {
  const level = generateLevel({ seed: seed % 9973, arena: TEST_RUN.arena });
  const diff = DIFFICULTIES.find((d) => d.id === DIFF) ?? DIFFICULTIES[1];
  const w = new World(level, { seed, diff, melee: MELEE[0] });
  const run = new ArenaRun(w, { waves: TEST_RUN.waves, boss: TEST_RUN.boss, par: TEST_RUN.par });
  const bot = new Bot(SKILL, seed * 31 + 7);
  const limit = Math.max(600, TEST_RUN.par * 4);
  for (let t = 0; ; t += STEP) {
    w.step(STEP, bot.think(w, STEP));
    run.update(STEP * w.slow);
    const end = run.ended();
    if (end) return run.result(end === 'win');
    if (t > limit) return run.result(false);
  }
}

const rows: ArenaResult[] = [];
for (let i = 0; i < RUNS; i++) rows.push(play(1000 + i * 7919));
const wins = rows.filter((r) => r.win).length;
const avg = (f: (r: ArenaResult) => number): number => rows.reduce((s, r) => s + f(r), 0) / Math.max(1, rows.length);
const lines = [
  `# Simulation Testarena (${RUNS} Läufe, Bot ${SKILL}, ${DIFF})`,
  '',
  '| Lauf | Ergebnis | Zeit (s) | Welle | Abschüsse | Wertung | Schaden erlitten |',
  '|---|---|---|---|---|---|---|',
  ...rows.map((r, i) => `| ${i + 1} | ${r.win ? 'Sieg' : 'verloren'} | ${Math.round(r.time)} | ${r.wave} | ${r.kills} | ${r.rank} | ${Math.round(r.dmgTaken)} |`),
  '',
  `Siege: ${wins} / ${RUNS} · mittlere Zeit ${Math.round(avg((r) => r.time))} s · mittlere Abschüsse ${Math.round(avg((r) => r.kills))}`,
  '',
];
console.log(lines.join('\n'));
if (OUT) writeFileSync(OUT, lines.join('\n'));

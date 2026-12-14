/**
 * Balance-Simulation: der Bot spielt die Testarena mit der echten Spiellogik, ohne Darstellung.
 *   npm run sim -- [--runs 8] [--skill 0.8] [--diff normal] [--out docs/BALANCE.md]
 * Gleiche Parameter ergeben dasselbe Ergebnis (fester Tick, Seed-Zufall), keine Zeitstempel.
 *
 * Aufbau für spätere Phasen: PROFILES sind Bau-Profile (Nahkampfwaffe, später Fernkampf, Rahmen, Teile),
 * SCENARIOS sind Einsätze (heute nur die Testarena). Die Beute-Schicht (FieldLoot) würfelt die Funde wie im Spiel.
 */
import { starterKit } from '../src/core/starter';
import { FieldLoot } from '../src/core/fieldloot';
import { lootCtx } from '../src/core/loot';
import { DEFAULT_ZONE } from '../src/data/zones';
import { FROMS, type Kit, type Rarity } from '../src/core/types';
import { writeFileSync } from 'node:fs';
import { World, DIFFICULTIES } from '../src/core/world';
import { generateLevel } from '../src/core/levelgen';
import { ArenaRun, type ArenaResult } from '../src/core/arena';
import { Bot } from '../src/core/bot';
import { TEST_RUN } from '../src/data/arenas';
import { emptyIntent } from '../src/core/intent';
import { ENEMY_IDS, canBeElite, enemyById } from '../src/data/enemies';
import { TTK_TARGET } from '../src/data/balance';

const STEP = 1 / 60;
const args = process.argv.slice(2);
const arg = (k: string, d: string): string => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const RUNS = Number(arg('runs', '8'));
const SKILL = Number(arg('skill', '0.8'));
const DIFF = arg('diff', 'normal');
const OUT = arg('out', '');

/** Bau-Profil eines Laufs: das Kit kommt aus buildKit. Phase 2: der Starter-Build eines neuen Spielstands. */
interface Profile { id: string; name: string; kit: () => Kit }
const PROFILES: Profile[] = [{ id: 'starter', name: 'Starter-Build', kit: starterKit }];

/** Einsatz, den der Bot spielt. Phase 1: nur die Testarena. */
interface Scenario { id: string; name: string; run: typeof TEST_RUN }
const SCENARIOS: Scenario[] = [{ id: 'test_hall', name: 'Testarena', run: TEST_RUN }];

export interface SimRow extends ArenaResult {
  dealt: number; deaths: number; tears: number; rarities: Partial<Record<Rarity, number>>;
  /** damage per source (FROMS order), charge per source (melee, perfect, counter, finisher, ability) */
  dmgBy: number[]; chargeBy: number[];
  /** seconds to the first tear / first legendary (-1: none), mean seconds between reward events (drops with items, tears) */
  firstTear: number; firstLegend: number; rewardGap: number;
}
const CHARGE_SRC = ['Nahkampf', 'Perfekt-Ausweichen', 'Konter', 'Finisher', 'Fähigkeit'];

function play(sc: Scenario, pr: Profile, seed: number): SimRow {
  const level = generateLevel({ seed: seed % 9973, arena: sc.run.arena });
  const diff = DIFFICULTIES.find((d) => d.id === DIFF) ?? DIFFICULTIES[1];
  const w = new World(level, { seed, diff, kit: pr.kit() });
  const loot = new FieldLoot(lootCtx(DEFAULT_ZONE, 1, 1), {}, { runSeed: seed, room: 0, drops: 0 });
  const run = new ArenaRun(w, { waves: sc.run.waves, boss: sc.run.boss, par: sc.run.par }, loot);
  const bot = new Bot(SKILL, seed * 31 + 7);
  const limit = Math.max(600, sc.run.par * 4);
  let firstTear = -1, firstLegend = -1, tears = 0, now = 0;
  const rewards: number[] = [];
  loot.onDrop = (_src, drop) => {
    if (!drop.items.length) return;
    rewards.push(now);
    if (firstLegend < 0 && drop.items.some((i) => i.rarity === 'legendary')) firstLegend = now;
  };
  const done = (win: boolean): SimRow => {
    const r = run.result(win);
    const rarities: SimRow['rarities'] = {};
    for (const it of r.items ?? []) rarities[it.rarity] = (rarities[it.rarity] ?? 0) + 1;
    rewards.sort((a, b) => a - b);
    const rewardGap = rewards.length > 1 ? (rewards[rewards.length - 1] - rewards[0]) / (rewards.length - 1) : -1;
    return {
      ...r, dealt: w.dmgBy.reduce((s, v) => s + v, 0), deaths: win ? 0 : 1, tears: w.player.tears, rarities,
      dmgBy: Array.from(w.dmgBy), chargeBy: Array.from(w.player.chargeBy), firstTear, firstLegend, rewardGap,
    };
  };
  for (let t = 0; ; t += STEP) {
    w.step(STEP, bot.think(w, STEP));
    run.update(STEP * w.slow);
    now = t;
    if (w.player.tears > tears) { tears = w.player.tears; rewards.push(t); if (firstTear < 0) firstTear = t; }
    const end = run.ended();
    if (end) return done(end === 'win');
    if (t > limit) return done(false);
  }
}

const avg = (rows: SimRow[], f: (r: SimRow) => number): number => rows.reduce((s, r) => s + f(r), 0) / Math.max(1, rows.length);
const n0 = (v: number): string => String(Math.round(v));
const n1 = (v: number): string => (Math.round(v * 10) / 10).toString().replace('.', ',');

/** shares in percent of summed vectors, by label */
function shares(vs: number[][], labels: readonly string[]): string {
  const sum = labels.map((_, i) => vs.reduce((s, v) => s + (v[i] ?? 0), 0));
  const all = sum.reduce((s, v) => s + v, 0) || 1;
  return labels.map((l, i) => [l, sum[i]] as const).filter(([, v]) => v > 0).map(([l, v]) => `${l} ${n0((v / all) * 100)} %`).join(', ');
}
/** mean of the values >= 0 in seconds, with the number of runs that reached it */
function secs(v: number[]): string {
  const ok = v.filter((x) => x >= 0);
  return ok.length ? `${n0(ok.reduce((s, x) => s + x, 0) / ok.length)} s (${ok.length} von ${v.length})` : '–';
}

const L: string[] = [
  '<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->',
  '# Balance: Simulation',
  '',
  '**Stand Phase 2 (Gegner und Eliten): Testarena mit dem Starter-Build aus buildKit und echter Beute-Schicht.** Der Bot spielt die Arena mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung.',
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
      `| Abrisse je Lauf | ${n1(avg(rows, (r) => r.tears))} |`,
      `| Gegenstände je Lauf (aufgehoben) | ${n1(avg(rows, (r) => r.items?.length ?? 0))} |`,
      `| Schaden nach Quelle | ${shares(rows.map((r) => r.dmgBy), FROMS)} |`,
      `| Ladung nach Quelle | ${shares(rows.map((r) => r.chargeBy), CHARGE_SRC)} |`,
      `| Zeit bis zum ersten Abriss | ${secs(rows.map((r) => r.firstTear))} |`,
      `| Zeit bis zur ersten Legende | ${secs(rows.map((r) => r.firstLegend))} |`,
      `| Sekunden zwischen Belohnungen | ${secs(rows.map((r) => r.rewardGap))} |`,
      `| Seltenheiten gesamt | ${(['normal', 'reinforced', 'rare', 'legendary', 'signature'] as Rarity[]).map((k) => `${k} ${rows.reduce((s, r) => s + (r.rarities[k] ?? 0), 0)}`).join(', ')} |`,
      '',
    );
  }
}
/** Kill time of one enemy that stands still and does not fight back: starter kit, blade chain or heavies */
function duel(id: string, heavy: boolean, elite: boolean): { t: number; staggers: number } {
  const level = generateLevel({ seed: 3, arena: TEST_RUN.arena });
  const w = new World(level, { seed: 1, kit: starterKit() }), p = w.player;
  for (let i = 0; i < 30; i++) w.step(STEP, emptyIntent());
  p.structure = p.structureMax = 1e7;
  const e = w.spawnEnemy(id, p.x + 16, p.y, { spawnT: 0, elite })!;
  let t = 0;
  for (; t < 60 && e.alive; t += STEP) {
    e.atkCd = 99; e.x = p.x + 16; e.y = p.y; e.z = 0; e.face = Math.PI; e.vx = e.vy = 0; e.state = 'idle';
    const k = Math.round(t / STEP), i = emptyIntent();
    i.point = true; i.px = p.x + 40; i.py = p.y;
    if (heavy) { i.attack = k % 40 < 30; i.attackP = k % 40 === 0; } else { i.attack = k % 2 === 0; i.attackP = k % 6 === 0; }
    w.step(STEP, i);
  }
  return { t, staggers: e.staggers };
}
L.push(
  '## Toetungszeiten je Gegnerart (Starter-Build, Ziel steht still)', '',
  `Ziele: normal ${TTK_TARGET.normal.join(' bis ')} s, zaeh ${TTK_TARGET.tough.join(' bis ')} s, Elite ${TTK_TARGET.elite.join(' bis ')} s. Eine reine Klingenkette toetet normale Gegner vor dem Taumel, schwere Hiebe bringen sie zum Taumeln.`, '',
  '| Gegner | Klasse | Klinge (s) | Taumel | Schwere Hiebe (s) | Taumel | Elite, Klinge (s) | Taumel |', '|---|---|---|---|---|---|---|---|',
  ...ENEMY_IDS.map((id) => {
    const d = enemyById(id), b = duel(id, false, false), h = duel(id, true, false), el = canBeElite(d) ? duel(id, false, true) : null;
    return `| ${id} | ${d.ttk} | ${n1(b.t)} | ${b.staggers} | ${n1(h.t)} | ${h.staggers} | ${el ? n1(el.t) : '–'} | ${el ? el.staggers : '–'} |`;
  }),
  '',
);
L.push(
  '## Später',
  '',
  '- Bau-Profile (Nahkampf, Fernkampf, Rahmen, Teile) als weitere Einträge in `PROFILES`.',
  '- Weitere Kennzahlen aus Abschnitt 9 des Designs: Ladeschüsse getrennt von normalen Schüssen, Zeit bis zur ersten Signatur, Kampfzeit des Bosses.',
  '',
);
const text = L.join('\n');
console.log(text);
if (OUT) writeFileSync(OUT, text);

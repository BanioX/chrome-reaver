/**
 * Balance simulation (design 9): the bot plays whole missions through the Session with the real game logic, without
 * any rendering. Each run is a fresh save that plays the fixed first mission and then seeded later missions.
 *   npm run sim -- [--runs 4] [--missions 2] [--out docs/BALANCE.md]
 * Same arguments give the same result (fixed tick, seeded randomness, no time stamps in the output).
 */
import { writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { promisify } from 'node:util';
import { campaign, type CampaignStats, type KillClass } from '../src/core/simrun';
import { starterKit } from '../src/core/starter';
import { World } from '../src/core/world';
import { generateLevel } from '../src/core/levelgen';
import { emptyIntent } from '../src/core/intent';
import { TEST_RUN } from '../src/data/arenas';
import { ENEMY_IDS, canBeElite, enemyById } from '../src/data/enemies';
import { BOT_BUILDS, BOT_PROFILE_IDS, BOT_SKILL_IDS, type BotProfileId, type BotSkillId } from '../src/data/bot';
import { BUILD_TIME_RATIO, DUAL_FIRE, HAND_SWAP, CHARGE_R4, CYCLE_TARGET, TTK_TARGET, ROOM_TIME_TARGET, REWARD_GAP_TARGET, FIRST_TEAR_TARGET, PROFILE_TIME_RATIO, TEARS_TARGET, FINDS_TARGET, PERFECT_SHARE_MAX } from '../src/data/balance';

const STEP = 1 / 60;
const args = process.argv.slice(2);
const arg = (k: string, d: string): string => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const RUNS = Number(arg('runs', '16'));
const MISSIONS = Number(arg('missions', '2'));
const OUT = arg('out', '');

const SKILL_DE: Record<BotSkillId, string> = { novice: 'Anfänger', average: 'Durchschnitt', good: 'Gut' };
const PROF_DE: Record<BotProfileId, string> = { melee: 'Nahkampf', ranged: 'Fernkampf', mixed: 'Gemischt', both: 'Beide Tasten' };
const CHARGE_SRC = ['Nahkampf', 'Perfekt-Ausweichen', 'Konter', 'Finisher', 'Fähigkeit', 'Schüsse'];

const n0 = (v: number): string => (Number.isFinite(v) && v >= 0 ? String(Math.round(v)) : '–');
const n1 = (v: number): string => (Number.isFinite(v) && v >= 0 ? (Math.round(v * 10) / 10).toString().replace('.', ',') : '–');
const median = (v: number[]): number => { if (!v.length) return -1; const s = [...v].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mean = (v: number[]): number => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : -1);
const pct = (a: number, all: number): string => (all > 0 ? `${Math.round((a / all) * 100)} %` : '–');
/** the charge cycle in a duel (s), see duelCycle() */
const DUEL_CYCLE = duelCycle();
const within = (v: number, r: readonly [number, number]): boolean => v >= r[0] && v <= r[1];

/** Everything a cell (skill x profile) reports */
interface Cell {
  skill: BotSkillId; profile: BotProfileId; runs: CampaignStats[];
  wins: number; missions: number; firstWins: number; deaths: number;
  kills: Record<KillClass, number>; roomFight: number; roomElite: number; roomAll: number; finPerRoom: number;
  tearsPerElite: number; boss: number; bossN: number; rewardGap: number;
  firstTear: number; firstEquip: number; firstSig: number;
  dmg: { melee: number; heavyCharged: number; shot: number; charged: number; ability: number; rangedAb: number; finisher: number; other: number; all: number };
  handSwaps: number; heaviesCharged: number;
  charge: number[]; perfectShare: number; meleeShare: number; dodges: number; perfects: number; missionTime: number;
  dashes: number; firstElite: number; firstTears: number; firstFinds: number; sigFirstBoss: number;
  /** charge cycle (E-048): share of fight time with the bar at 95 % or more, mean cycle (s), cues per cycle */
  fullShare: number; cycle: number; cues: [number, number, number];
}

function cell(skill: BotSkillId, profile: BotProfileId, hands?: readonly string[]): Cell {
  const runs: CampaignStats[] = [];
  for (let i = 0; i < RUNS; i++) runs.push(campaign(skill, profile, 1000 + i * 7919, MISSIONS, hands));
  const ms = runs.flatMap((r) => r.missions);
  const rooms = ms.flatMap((m) => m.rooms).filter((r) => r.kind !== 'cache');
  const kills = (c: KillClass): number => median(ms.flatMap((m) => m.kills[c]));
  const gaps = runs.flatMap((r) => r.rewards.slice(1).map((t, k) => t - r.rewards[k]));
  const sum = (f: (r: CampaignStats) => number): number => runs.reduce((s, r) => s + f(r), 0);
  const d = (k: number): number => sum((r) => r.dmgBy[k]);
  const charged = sum((r) => r.dmgCharged), rangedAb = sum((r) => r.dmgRangedAb), heavyCharged = sum((r) => r.dmgHeavyCharged);
  const all = sum((r) => r.dmgBy.reduce((a, b) => a + b, 0));
  const charge = CHARGE_SRC.map((_, k) => sum((r) => r.chargeBy[k]));
  const cAll = charge.reduce((a, b) => a + b, 0) || 1;
  const bosses = ms.map((m) => m.boss).filter((b) => b >= 0);
  const firstOf = (f: (r: CampaignStats) => number): number => median(runs.map(f).filter((v) => v >= 0));
  return {
    skill, profile, runs, wins: ms.filter((m) => m.win).length, missions: ms.length,
    firstWins: ms.filter((m) => m.first && m.win).length, deaths: sum((r) => r.deaths),
    kills: { normal: kills('normal'), tough: kills('tough'), elite: kills('elite'), boss: kills('boss') },
    roomFight: median(rooms.filter((r) => r.kind === 'fight').map((r) => r.time)),
    roomElite: median(rooms.filter((r) => r.kind === 'elite').map((r) => r.time)),
    roomAll: median(rooms.filter((r) => r.kind !== 'boss').map((r) => r.time)),
    finPerRoom: mean(rooms.map((r) => r.finishers)),
    tearsPerElite: mean(ms.flatMap((m) => m.eliteTears)),
    boss: median(bosses), bossN: bosses.length, rewardGap: median(gaps),
    firstTear: firstOf((r) => r.firstTear), firstEquip: firstOf((r) => r.firstEquip),
    firstSig: firstOf((r) => r.firstSig),
    handSwaps: sum((r) => r.handSwaps), heaviesCharged: sum((r) => r.heaviesCharged),
    dmg: { melee: d(0) - heavyCharged, heavyCharged, shot: d(1) - charged, charged, ability: d(2) - rangedAb, rangedAb, finisher: d(6), other: d(3) + d(4) + d(5) + d(7), all },
    charge, perfectShare: charge[1] / cAll, meleeShare: charge[0] / cAll,
    dodges: sum((r) => r.dodges), perfects: sum((r) => r.perfects), missionTime: mean((ms.some((m) => m.win) ? ms.filter((m) => m.win) : ms).map((m) => m.time)),
    dashes: sum((r) => r.dashes), firstElite: median(runs.map((r) => r.missions[0].firstElite).filter((v) => v >= 0)),
    firstTears: mean(runs.map((r) => r.missions[0].tears)), firstFinds: mean(runs.map((r) => r.missions[0].finds)),
    // the signature came out of the first boss kill: within the first mission, which was won
    sigFirstBoss: runs.filter((r) => r.missions[0].win && r.firstSig >= 0 && r.firstSig <= r.missions[0].time).length,
    fullShare: sum((r) => r.fullT) / Math.max(1e-9, sum((r) => r.fightT)), cycle: mean(runs.flatMap((r) => r.cycles)),
    cues: [sum((r) => r.cues[0]), sum((r) => r.cues[1]), sum((r) => r.cues[2])],
  };
}

// every cell is independent and seeded: one process per cell, as many at once as the computer has cores
const CELL = arg('cell', '');
if (CELL) {
  const [sk, pr, ...hands] = CELL.split(',');
  process.stdout.write(JSON.stringify({ ...cell(sk as BotSkillId, pr as BotProfileId, hands.length ? hands : undefined), runs: [] }));
  process.exit(0);
}
const jobs = [
  ...BOT_SKILL_IDS.flatMap((sk) => BOT_PROFILE_IDS.map((pr) => `${sk},${pr}`)),
  ...BOT_BUILDS.flatMap((b) => ['mixed', 'both'].map((pr) => `average,${pr},${b.join(',')}`)),
];
const done = new Map<string, Cell>(), queue = [...jobs];
await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, async () => {
  for (let j = queue.shift(); j; j = queue.shift()) {
    const { stdout } = await promisify(execFile)(process.execPath, [...process.execArgv, process.argv[1], '--cell', j, '--runs', String(RUNS), '--missions', String(MISSIONS)], { maxBuffer: 1 << 26 });
    done.set(j, JSON.parse(stdout) as Cell);
    console.error(`sim ${j} done`);
  }
}));
const cells: Cell[] = BOT_SKILL_IDS.flatMap((sk) => BOT_PROFILE_IDS.map((pr) => done.get(`${sk},${pr}`)!));
const at = (sk: BotSkillId, pr: BotProfileId): Cell => cells.find((c) => c.skill === sk && c.profile === pr)!;

const L: string[] = [
  '<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->',
  '# Balance: Simulation',
  '',
  'Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.',
  `Läufe je Stufe und Profil: ${RUNS}, Einsätze je Lauf: ${MISSIONS}. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.`,
  '',
  '## Ziele (Stufe Durchschnitt)',
  '',
  '| Ziel | Soll | Ist | Erfüllt |', '|---|---|---|---|',
];
const avgMixed = at('average', 'mixed'), avgMelee = at('average', 'melee'), avgRanged = at('average', 'ranged'), avgBoth = at('average', 'both');
const avgCells = [avgMelee, avgRanged, avgMixed];
const row = (name: string, soll: string, ist: string, ok: boolean): string => `| ${name} | ${soll} | ${ist} | ${ok ? 'ja' : 'nein'} |`;
const rangeOk = (v: number, r: readonly [number, number]): boolean => v >= 0 && within(v, r);
const sh = (c: Cell): number => (c.dmg.charged + c.dmg.rangedAb) / (c.dmg.all || 1);
const ratio = (a: number, b: number): number => Math.max(a, b) / Math.max(1e-9, Math.min(a, b));
const profRatio = ratio(avgMelee.missionTime, avgRanged.missionTime);
L.push(
  row('Tötungszeit normaler Gegner (Median, gemischt)', `${TTK_TARGET.normal.join(' bis ')} s`, `${n1(avgMixed.kills.normal)} s`, rangeOk(avgMixed.kills.normal, TTK_TARGET.normal)),
  row('Tötungszeit Elite (Median, gemischt)', `${TTK_TARGET.elite.join(' bis ')} s`, `${n1(avgMixed.kills.elite)} s`, rangeOk(avgMixed.kills.elite, TTK_TARGET.elite)),
  row('Elite des ersten Einsatzes (Median, gemischt)', 'unter der Elite-Tötungszeit', `${n1(avgMixed.firstElite)} s`, avgMixed.firstElite >= 0 && avgMixed.firstElite < TTK_TARGET.elite[1]),
  row('Bosskampf (Median, gemischt)', `${TTK_TARGET.boss.join(' bis ')} s`, `${n0(avgMixed.boss)} s`, rangeOk(avgMixed.boss, TTK_TARGET.boss)),
  row('Raumzeit Kampf und Elite (Median, gemischt)', `${ROOM_TIME_TARGET.join(' bis ')} s`, `${n0(avgMixed.roomAll)} s`, rangeOk(avgMixed.roomAll, ROOM_TIME_TARGET)),
  row('Sekunden zwischen Belohnungen (Median, gemischt)', `höchstens ${REWARD_GAP_TARGET} s`, `${n1(avgMixed.rewardGap)} s`, avgMixed.rewardGap >= 0 && avgMixed.rewardGap <= REWARD_GAP_TARGET),
  row('Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median)', `höchstens ${FIRST_TEAR_TARGET} s`, `${n0(Math.max(...avgCells.map((c) => Math.max(c.firstTear, c.firstEquip))))} s`, avgCells.every((c) => c.firstTear >= 0 && c.firstEquip >= 0 && Math.max(c.firstTear, c.firstEquip) <= FIRST_TEAR_TARGET)),
  row('Abrisse im ersten Einsatz (Mittel, gemischt)', `${TEARS_TARGET.join(' bis ')}`, n1(avgMixed.firstTears), within(avgMixed.firstTears, TEARS_TARGET)),
  row('Funde im Lager nach dem ersten Einsatz (Mittel, gemischt)', `${FINDS_TARGET.join(' bis ')}`, n1(avgMixed.firstFinds), within(avgMixed.firstFinds, FINDS_TARGET)),
  row('Signatur aus dem ersten Bosssieg (gemischt)', 'jeder Lauf', `${avgMixed.sigFirstBoss} von ${RUNS}`, avgMixed.sigFirstBoss === RUNS),
  row('Perfekt-Ausweichen je Ausweichversuch (gemischt)', `höchstens ${Math.round(PERFECT_SHARE_MAX * 100)} %`, pct(avgMixed.perfects, avgMixed.dodges), avgMixed.perfects <= PERFECT_SHARE_MAX * avgMixed.dodges),
  row('Gemischt gewinnt den ersten Einsatz', 'die meisten Seeds', `${avgMixed.firstWins} von ${RUNS}`, avgMixed.firstWins * 2 > RUNS),
  row('Ladung aus Perfekt-Ausweichen (gemischt)', 'unter 35 %', pct(avgMixed.charge[1], avgMixed.charge.reduce((a, b) => a + b, 0)), avgMixed.perfectShare < 0.35),
  row('Ladung aus Perfekt-Ausweichen (Fernkampf)', 'unter 35 %', pct(avgRanged.charge[1], avgRanged.charge.reduce((a, b) => a + b, 0)), avgRanged.perfectShare < 0.35),
  row('Nahkampf ist die grösste Ladungsquelle (gemischt)', 'ja', pct(avgMixed.charge[0], avgMixed.charge.reduce((a, b) => a + b, 0)), avgMixed.charge[0] >= Math.max(...avgMixed.charge.slice(1))),
  row('Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt)', '25 bis 40 %', `${Math.round(sh(avgMixed) * 100)} %`, within(sh(avgMixed), [0.25, 0.4])),
  row('Nahkampf und Fernkampf beide tragfähig (Einsatzzeit)', `Faktor höchstens ${n1(PROFILE_TIME_RATIO)}`, `Faktor ${n1(profRatio)}`, profRatio <= PROFILE_TIME_RATIO),
  row('Kampfzeit mit Ladung ab 95 % (gemischt)', `unter ${Math.round(CYCLE_TARGET.fullShare * 100)} %`, pct(avgMixed.fullShare, 1), avgMixed.fullShare < CYCLE_TARGET.fullShare),
  row('Länge eines Lade-Zyklus im Raum, GELADEN bis GELADEN (Mittel, gemischt)', `${CYCLE_TARGET.cycle.join(' bis ')} s`, `${n1(avgMixed.cycle)} s (im Duell ${n1(DUEL_CYCLE)} s)`, rangeOk(avgMixed.cycle, CYCLE_TARGET.cycle)),
  row('Gemischt schneller als reiner Nahkampf (Einsatzzeit)', `mindestens ${Math.round(CYCLE_TARGET.faster * 100)} %`, pct(1 - avgMixed.missionTime / avgMelee.missionTime, 1), Math.round((1 - avgMixed.missionTime / avgMelee.missionTime) * 100) >= Math.round(CYCLE_TARGET.faster * 100)),
  row('Gemischt schneller als reiner Fernkampf (Einsatzzeit)', `mindestens ${Math.round(CYCLE_TARGET.faster * 100)} %`, pct(1 - avgMixed.missionTime / avgRanged.missionTime, 1), Math.round((1 - avgMixed.missionTime / avgRanged.missionTime) * 100) >= Math.round(CYCLE_TARGET.faster * 100)),
  row('Beide Tasten halten ist langsamer als der Zyklus (Einsatzzeit)', 'ja', `${n0(avgBoth.missionTime)} s gegen ${n0(avgMixed.missionTime)} s`, avgBoth.missionTime > avgMixed.missionTime),
  row('Anfänger gewinnt den ersten Einsatz (gemischt)', 'die meisten Seeds', `${at('novice', 'mixed').firstWins} von ${RUNS}`, at('novice', 'mixed').firstWins * 2 > RUNS),
  '',
  '## Alle Stufen und Profile',
  '',
  `| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Signatur (s) |`,
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ...cells.map((c) => `| ${SKILL_DE[c.skill]} | ${PROF_DE[c.profile]} | ${c.wins} von ${c.missions} | ${c.deaths} | ${n0(c.missionTime)} | ${n1(c.kills.normal)} | ${n1(c.kills.tough)} | ${n1(c.kills.elite)} | ${n0(c.boss)} | ${n0(c.roomFight)} | ${n0(c.roomElite)} | ${n1(c.finPerRoom)} | ${n1(c.tearsPerElite)} | ${n1(c.rewardGap)} | ${n0(c.firstTear)} | ${n0(c.firstEquip)} | ${n0(c.firstSig)} |`),
  '',
  'Einsatzzeit: Mittel der gewonnenen Einsätze (ein Tod beendet den Einsatz früh und zählt nie als schneller, E-082). Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.',
  '',
  '## Schaden und Ladung nach Quelle',
  '',
  '| Stufe | Profil | Nahkampf | Geladene schwere Hiebe | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: ' + CHARGE_SRC.join(' / ') + ' | Dashes | Ausweichversuche | Perfekt |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ...cells.map((c) => {
    const a = c.dmg.all, cAll = c.charge.reduce((x, y) => x + y, 0);
    return `| ${SKILL_DE[c.skill]} | ${PROF_DE[c.profile]} | ${pct(c.dmg.melee, a)} | ${pct(c.dmg.heavyCharged, a)} | ${pct(c.dmg.shot, a)} | ${pct(c.dmg.charged, a)} | ${pct(c.dmg.ability, a)} | ${pct(c.dmg.rangedAb, a)} | ${pct(c.dmg.finisher, a)} | ${pct(c.dmg.other, a)} | ${c.charge.map((v) => pct(v, cAll)).join(' / ')} | ${c.dashes} | ${c.dodges} | ${c.perfects} |`;
  }),
  '',
  '## Lade-Zyklus (E-048)',
  '',
  '| Stufe | Profil | Kampfzeit mit Ladung ab 95 % | Zyklus (s) | GELADEN | ENTLADEN | LEER |',
  '|---|---|---|---|---|---|---|',
  ...cells.map((c) => `| ${SKILL_DE[c.skill]} | ${PROF_DE[c.profile]} | ${pct(c.fullShare, 1)} | ${n1(c.cycle)} | ${c.cues[0]} | ${c.cues[1]} | ${c.cues[2]} |`),
  '',
  `Zyklus: Sekunden von einem GELADEN (Ladung voll) bis zum nächsten im selben Raum, solange der Raum kämpft; das schliesst Wege und Wellen ein. Im Duell (Starter-Build an einer stehenden Puppe: Klingenkette bis GELADEN, dann Feuer bis LEER) dauert ein Zyklus ${n1(DUEL_CYCLE)} s. GELADEN, ENTLADEN (erste starke Kugel einer Entladung) und LEER (die Entladung findet die Ladung leer): Anzahl der Signale über alle Läufe. Beide Tasten: Nahkampfkette mit dauernd gehaltener Feuertaste, ohne je hinauszutreten.`,
  '',
  'Sonstiges: Beschwörungen, Zustände, reflektierte Geschosse, Umgebung. Fähigkeiten des Rahmens und des Kerns zählen zu den Nahkampf-Fähigkeiten. Dashes: alle Dashes der Spielerfigur. Ausweichversuche: Dashes, die der Bot gegen einen angekündigten Angriff plant. Perfekt: Perfekt-Ausweichen, höchstens eines je Dash (auch aus Dashes ohne Plan, etwa aus Bossflächen).',
  '',
);

// ---------------------------------------------------------------- the five builds (Teil 2.3, Zielbild R1 to R4)
const BUILD_DE: Record<string, string> = { fist: 'Faust', blade: 'Klinge', hammer: 'Hammer', pulse: 'Pulsgewehr', scatter: 'Schrotarm' };
const buildName = (b: readonly string[]): string => (b[0] === b[1] && b[0] !== 'fist' ? `zweimal ${BUILD_DE[b[0]]}` : `${BUILD_DE[b[0]]} und ${BUILD_DE[b[1]]}`);
const builds = BOT_BUILDS.map((b) => {
  const cyc = done.get(`average,mixed,${b.join(',')}`)!, both = done.get(`average,both,${b.join(',')}`)!;
  return { b, cyc, both };
});
const bestT = Math.min(...builds.map((x) => x.cyc.missionTime)), worstT = Math.max(...builds.map((x) => x.cyc.missionTime));
const buildRatio = worstT / Math.max(1e-9, bestT);
const bothOk = builds.every((x) => x.both.missionTime >= x.cyc.missionTime);
L.splice(L.indexOf('## Alle Stufen und Profile') - 1, 0,
  row('Fünf Bauten tragfähig: langsamster gegen schnellsten (Einsatzzeit, Zyklus)', `Faktor höchstens ${n1(BUILD_TIME_RATIO)}`, `Faktor ${n1(buildRatio)}`, buildRatio <= BUILD_TIME_RATIO),
  row('Beide Tasten halten ist in keinem der fünf Bauten schneller als der Zyklus (Einsatzzeit)', 'ja', builds.filter((x) => x.both.missionTime < x.cyc.missionTime).map((x) => buildName(x.b)).join(', ') || 'in keinem', bothOk),
);
L.push(
  '## Fünf Bauten (Teil 2.3, Stufe Durchschnitt)', '',
  `Der Bot spielt jeden Bau ab einem neuen Spielstand, rechte Hand zuerst («Faust» ist die leere Hand). Er behält den Bau: eine gefundene Waffe nimmt er nur in die Hand, die schon dieselbe Familie trägt (als Verbesserung). Zyklus: Profil «Gemischt» mit diesen Händen (mit Fernkampfwaffe: laden im Nahkampf, entladen auf Abstand; ohne Fernkampfwaffe: entladen mit geladenen schweren Hieben; zwei Nahkampfwaffen: jeder Hieb aus der anderen Hand; zwei Fernkampfwaffen: der Schrotarm nah, sonst die andere Waffe). Beide Tasten: beide Hand-Tasten dauernd gehalten (im Bau Klinge und Pulsgewehr wie oben: Kette mit gehaltener Feuertaste). Zahlen: Handwechsel ${n1(HAND_SWAP.tempo)}-fache Schrittzeit, Schüsse laden ${n1(CHARGE_R4.shotPerSec)} je Sekunde Feuer, geladener schwerer Hieb kostet ${CHARGE_R4.heavyCost} und trifft ${n1(CHARGE_R4.heavyMul)}-fach, zwei Fernkampfwaffen zugleich je ${n1(DUAL_FIRE.rate)}-faches Tempo.`, '',
  '| Bau | Siege | Einsatz Zyklus (s) | Faktor zum schnellsten | Einsatz beide Tasten (s) | Boss (s) | Elite (s) | Nahkampf | Geladene schwere Hiebe | Schüsse | Ladeschüsse | Fähigkeiten | Finisher | Ladung aus Schüssen | Handwechsel je Einsatz | Geladene schwere Hiebe je Einsatz |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ...builds.map(({ b, cyc: c, both }) => {
    const a = c.dmg.all, cAll = c.charge.reduce((x, y) => x + y, 0);
    return `| ${buildName(b)} | ${c.wins} von ${c.missions} | ${n0(c.missionTime)} | ${n1(c.missionTime / bestT)} | ${n0(both.missionTime)} | ${n0(c.boss)} | ${n1(c.kills.elite)} | ${pct(c.dmg.melee, a)} | ${pct(c.dmg.heavyCharged, a)} | ${pct(c.dmg.shot, a)} | ${pct(c.dmg.charged, a)} | ${pct(c.dmg.ability + c.dmg.rangedAb, a)} | ${pct(c.dmg.finisher, a)} | ${pct(c.charge[5], cAll)} | ${n0(c.handSwaps / c.missions)} | ${n0(c.heaviesCharged / c.missions)} |`;
  }),
  '',
);

/**
 * Charge cycle in a duel (E-048): the starter kit at a dummy that stands still, blade chain until GELADEN, then fire held
 * in ranged stance until LEER, again; mean seconds from one GELADEN to the next (no walking, no waves)
 */
function duelCycle(): number {
  const level = generateLevel({ seed: 3, arena: TEST_RUN.arena });
  const w = new World(level, { seed: 1, kit: starterKit() }), p = w.player;
  for (let i = 0; i < 30; i++) w.step(STEP, emptyIntent());
  p.structure = p.structureMax = 1e7; p.charge = 0;
  const e = w.spawnEnemy('dummy', p.x + 16, p.y, { spawnT: 0 })!;
  const at: number[] = [];
  let k = 0, was = false;
  for (let t = 0; t < 120 && at.length < 4; t += STEP, k++) {
    e.structure = e.structureMax; e.x = p.x + 16; e.y = p.y; e.vx = e.vy = 0;
    if (p.loaded && !was) at.push(t);
    was = p.loaded;
    const i = emptyIntent();
    i.point = true; i.px = p.x + 40; i.py = p.y;
    if (p.loaded) i.fire = true; else { i.attack = k % 2 === 0; i.attackP = k % 6 === 0; }
    w.step(STEP, i);
  }
  return at.length > 1 ? (at[at.length - 1] - at[0]) / (at.length - 1) : -1;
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
  '## Tötungszeiten je Gegnerart im Stand (Starter-Build, Ziel wehrt sich nicht)', '',
  `Ziele: normal ${TTK_TARGET.normal.join(' bis ')} s, zäh ${TTK_TARGET.tough.join(' bis ')} s, Elite ${TTK_TARGET.elite.join(' bis ')} s. Reine Klingenkette gegen schwere Hiebe.`, '',
  '| Gegner | Klasse | Klinge (s) | Taumel | Schwere Hiebe (s) | Taumel | Elite, Klinge (s) | Taumel |', '|---|---|---|---|---|---|---|---|',
  ...ENEMY_IDS.map((id) => {
    const d = enemyById(id), b = duel(id, false, false), h = duel(id, true, false), el = canBeElite(d) ? duel(id, false, true) : null;
    return `| ${id} | ${d.ttk} | ${n1(b.t)} | ${b.staggers} | ${n1(h.t)} | ${h.staggers} | ${el ? n1(el.t) : '–'} | ${el ? el.staggers : '–'} |`;
  }),
  '',
);
const text = L.join('\n');
console.log(text);
if (OUT) writeFileSync(OUT, text);

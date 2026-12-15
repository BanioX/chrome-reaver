/**
 * Design-Dokument aus den Spieldaten: docs/DESIGN.md (Deutsch). Zahlen aus src/data und src/core, Namen aus src/i18n.
 * Keine Zeitstempel. Stand Phase 1: Nahkampfwaffe, Gegner, Boss, Testarena, Kampf-Konstanten; wächst mit den Inhalten.
 *   npm run docs [-- --out datei.md]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT, enemyTable, bossTable, bossAttackTable, meleeTable, stepTable, difficultyTable, statsTable, rankTable, controlsTable, arenaTable, waveTable } from './doclib';
import { MELEE } from '../src/data/melee';
import { TEST_RUN } from '../src/data/arenas';
import { SAVE_VERSION } from '../src/core/save';
import { starterKit } from '../src/core/starter';
import { COMBAT_ENEMIES } from '../src/data/enemies';

/** Starter build of a new save as the world reads it (buildKit) */
function starterTable(): string[] {
  const k = starterKit();
  const r = (v: number): string => String(Math.round(v * 10) / 10).replace('.', ',');
  return [
    `Rahmen ${k.frame}, Nahkampfwaffe ${k.melee?.base ?? '-'} (Treffer ${r(k.melee?.dmg ?? 0)}), Fernkampfwaffe ${k.gun?.base ?? '-'} (Treffer ${r(k.gun?.dmg ?? 0)}), Struktur ${r(k.stats.structure)}, Schild ${r(k.stats.shield)}, Panzer ${r(k.stats.armor)}, Ladung ${r(k.stats.chargeMax)}.`, '',
    '| Platz | Fähigkeit | Schaden | Haltung | Abklingzeit (s) | Ladung |', '|---|---|---|---|---|---|',
    ...k.abilities.map((a, i) => (a ? `| ${i + 1} | ${a.id} | ${r(a.dmg)} | ${r(a.posture)} | ${r(a.cd)} | ${r(a.cost)} |` : `| ${i + 1} | - | | | | |`)),
  ];
}
/** What each enemy kind wears (drop source of the worn-gear rule) */
function wearTable(): string[] {
  return ['| Gegner | trägt |', '|---|---|',
    ...COMBAT_ENEMIES.filter((p) => p.wears.length).map((p) => `| ${p.id} | ${p.wears.map((w) => `${w.slot}: ${w.pool.join(', ')}`).join('; ')} |`)];
}

const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const OUT = oi >= 0 ? args[oi + 1] : join(ROOT, 'docs', 'DESIGN.md');

const L: string[] = [
  '<!-- Automatisch erzeugt aus den Spieldaten (npm run docs). Nicht von Hand bearbeiten. -->',
  '# Chrome Reaver: Werte (Stand Phase 2)', '',
  'Alle Zahlen stammen aus `src/data` und `src/core`. Rahmen, Teile, Beute und Fernkampf kommen in späteren Phasen dazu.', '',
  '## Spielerfigur', '', ...statsTable('de'), '',
  '## Stil-Ränge', '', ...rankTable('de'), '',
  '## Steuerung', '', ...controlsTable('de'), '',
  '## Nahkampfwaffen', '', ...meleeTable('de'), '',
  ...MELEE.flatMap((m) => [`### Hiebe: ${m.id}`, '', ...stepTable('de', m), '']),
  '## Starter-Build (aus buildKit)', '', ...starterTable(), '',
  '## Gegner', '', ...enemyTable('de'), '',
  '### Getragene Ausrüstung', '', ...wearTable(), '',
  '## Bosse', '', ...bossTable('de'), '', ...bossAttackTable('de'), '',
  '## Schwierigkeit', '', ...difficultyTable('de'), '',
  '## Testarena', '', ...arenaTable('de'), '', ...waveTable('de'), '',
  `Richtzeit für die Wertung: ${TEST_RUN.par} s.`, '',
  '## Spielstand', '', `- Version ${SAVE_VERSION}, 3 Plätze`, '',
];
const out = L.join('\n');
if (out.includes(String.fromCharCode(223))) throw new Error('Scharfes s im Design-Dokument');
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, out);
console.log('Geschrieben: ' + OUT);

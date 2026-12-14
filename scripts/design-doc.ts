/**
 * Design-Dokument aus den Spieldaten: docs/DESIGN.md (Deutsch). Zahlen aus src/data und src/core, Namen aus src/i18n.
 * Keine Zeitstempel. Stand Phase 1: Nahkampfwaffe, Gegner, Boss, Testarena, Kampf-Konstanten; wächst mit den Inhalten.
 *   npm run docs [-- --out datei.md]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT, enemyTable, bossTable, meleeTable, stepTable, difficultyTable, statsTable, rankTable, controlsTable, arenaTable, waveTable } from './doclib';
import { MELEE } from '../src/data/melee';
import { TEST_RUN } from '../src/data/arenas';
import { SAVE_VERSION } from '../src/core/save';

const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const OUT = oi >= 0 ? args[oi + 1] : join(ROOT, 'docs', 'DESIGN.md');

const L: string[] = [
  '<!-- Automatisch erzeugt aus den Spieldaten (npm run docs). Nicht von Hand bearbeiten. -->',
  '# Chrome Reaver: Werte (Stand Phase 1)', '',
  'Alle Zahlen stammen aus `src/data` und `src/core`. Rahmen, Teile, Beute und Fernkampf kommen in späteren Phasen dazu.', '',
  '## Spielerfigur', '', ...statsTable('de'), '',
  '## Stil-Ränge', '', ...rankTable('de'), '',
  '## Steuerung', '', ...controlsTable('de'), '',
  '## Nahkampfwaffen', '', ...meleeTable('de'), '',
  ...MELEE.flatMap((m) => [`### Hiebe: ${m.id}`, '', ...stepTable('de', m), '']),
  '## Gegner', '', ...enemyTable('de'), '',
  '## Bosse', '', ...bossTable('de'), '',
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

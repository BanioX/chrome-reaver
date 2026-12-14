/**
 * Design-Dokument aus den Spieldaten: docs/DESIGN.md (Deutsch). Zahlen aus src/data und src/core, Namen aus src/i18n.
 * Keine Zeitstempel. Grundform; wächst mit den Inhalten.
 *   npm run docs [-- --out datei.md]
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, enemyTable, bossTable, meleeTable, difficultyTable } from './doclib';
import { ARENAS, ARENA_WAVES, TEST_RUN } from '../src/data/arenas';
import { SAVE_VERSION } from '../src/core/save';

const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const OUT = oi >= 0 ? args[oi + 1] : join(ROOT, 'docs', 'DESIGN.md');

const L: string[] = [
  '<!-- Automatisch erzeugt aus den Spieldaten (npm run docs). Nicht von Hand bearbeiten. -->',
  '# Chrome Reaver: Werte', '',
  '## Nahkampfwaffen', '', ...meleeTable('de'), '',
  '## Gegner', '', ...enemyTable('de'), '',
  '## Bosse', '', ...bossTable('de'), '',
  '## Schwierigkeit', '', ...difficultyTable('de'), '',
  '## Testarena', '',
  ...ARENAS.map((a) => `- ${a.id}: ${a.cols} × ${a.rows} Kacheln, ${a.coverCount} Deckungen, ${a.pillars} Säulen`),
  `- Wellen: ${ARENA_WAVES.length}, danach Boss ${TEST_RUN.boss}, Richtzeit ${TEST_RUN.par} s`, '',
  '## Spielstand', '', `- Version ${SAVE_VERSION}, 3 Plätze`, '',
];
writeFileSync(OUT, L.join('\n'));
console.log('Geschrieben: ' + OUT);

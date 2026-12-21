/**
 * Design-Dokument aus den Spieldaten: docs/DESIGN.md (Deutsch). Zahlen aus src/data und src/core, Namen aus src/i18n.
 * Keine Zeitstempel. Stand Phase 2: Waffen, Fähigkeiten, Teile, Eigenschaften, Legenden, Gegner, Eliten, Boss, Räume, Beute.
 *   npm run docs [-- --out datei.md]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT, enemyTable, bossTable, bossAttackTable, meleeTable, stepTable, difficultyTable, statsTable, rankTable, controlsTable } from './doclib';
import { weaponTable, abilityTable, masteryTable, masteryXp, makerTable, partTable, unitTable, signatureTable, affixTable, dropTable, bossPartTable, roomTable, firstMissionTable } from './docdata';
import { MELEE } from '../src/data/melee';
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
  'Alle Zahlen stammen aus `src/data` und `src/core`. Die Abstimmung mit dem Bot steht in `docs/BALANCE.md`.', '',
  '## Spielerfigur', '', ...statsTable('de'), '',
  '## Stil-Ränge', '', ...rankTable('de'), '',
  '## Steuerung', '', ...controlsTable('de'), '',
  '## Nahkampfwaffen', '', ...meleeTable('de'), '',
  ...MELEE.flatMap((m) => [`### Hiebe: ${m.id}`, '', ...stepTable('de', m), '']),
  '## Waffen', '', ...weaponTable('de'), '',
  '### Fähigkeiten', '', ...abilityTable('de'), '',
  '### Meisterschaft', '', `Punkte je Familie (Schaden an Gegnern): ${masteryXp('de')}.`, '', ...masteryTable('de'), '',
  '## Starter-Build (aus buildKit)', '', ...starterTable(), '',
  '## Körperteile und Hersteller', '', ...makerTable('de'), '', ...partTable('de'), '',
  '## Feste Einheiten (Teil 3.1a, R13; Wirkung Teil 3.1b)', '', ...unitTable('de'), '',
  '## Signaturen', '', ...signatureTable('de'), '',
  '## Gegner', '', ...enemyTable('de'), '',
  '### Getragene Ausrüstung', '', ...wearTable(), '',
  '### Elite-Eigenschaften', '', ...affixTable('de'), '',
  '## Bosse', '', ...bossTable('de'), '', ...bossAttackTable('de'), '', ...bossPartTable('de'), '',
  '## Beute (feste Einheiten, Teil 3.1b)', '', ...dropTable('de'), '',
  '## Schwierigkeit', '', ...difficultyTable('de'), '',
  '## Räume', '', ...roomTable('de'), '',
  '## Erster Einsatz', '', ...firstMissionTable('de'), '',
  '## Spielstand', '', `- Version ${SAVE_VERSION}, 3 Plätze`, '',
];
const out = L.join('\n');
if (out.includes(String.fromCharCode(223))) throw new Error('Scharfes s im Design-Dokument');
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, out);
console.log('Geschrieben: ' + OUT);

/**
 * Spieler-Wiki aus den Spieldaten, zweisprachig: wiki/README.md (Startseite), wiki/de/*.md, wiki/en/*.md, Bilder in wiki/img/.
 * Namen und Beschreibungen kommen aus src/i18n, Zahlen aus src/data und src/core (über scripts/doclib.ts),
 * Bilder aus der echten Grafik-Pipeline (scripts/artshots.ts). Keine Zeitstempel, kein Zufall.
 * Stand Phase 1: Grundlagen, Kampf, Gegner; neue Seiten kommen mit den Inhalten dazu.
 *
 *   npm run wiki         wiki/ neu schreiben (alte Dateien werden entfernt)
 *   npm run wiki:check   nichts schreiben; Exit 1 und Liste der Abweichungen, wenn wiki/ nicht zum Stand passt (CI)
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import {
  ROOT, x, T, enemyTable, bossTable, bossAttackTable, meleeTable, stepTable, difficultyTable, statsTable, rankTable, controlsTable, arenaTable, waveTable, type Lang,
} from './doclib';
import { wikiPictures } from './artshots';
import { MELEE } from '../src/data/melee';
import { ENEMIES } from '../src/data/enemies';
import { BOSSES } from '../src/data/bosses';

const CHECK = process.argv.includes('--check');
const WIKI = join(ROOT, 'wiki');
const NOTE = '<!-- Automatisch erzeugt aus den Spieldaten (npm run wiki). Nicht von Hand bearbeiten. -->';

const PICS = wikiPictures();
const usedPics = new Set<string>();
/** Bild einbinden (Seite liegt in wiki/<sprache>/, Bilder in wiki/img/) */
function pic(name: string, alt: string): string {
  const p = PICS.get(name);
  if (!p) throw new Error('Wiki-Bild fehlt: ' + name);
  usedPics.add(name);
  return `<img src="../img/${name}.png" alt="${alt.replace(/"/g, '')}" width="${p.w}" height="${p.h}">`;
}

interface PageDef { file: Record<Lang, string>; title: Record<Lang, string>; build: (lang: Lang) => string[] }

const basics = (l: Lang): string[] => [
  x(l, 'Chrome Reaver ist ein Cyborg-Looter mit Nah- und Fernkampf: Räume freikämpfen, Gegnern Teile abreissen, den eigenen Körper daraus bauen. Was ein Gegner trägt, kannst du haben.',
    'Chrome Reaver is a cyborg looter with melee and ranged combat: clear rooms, tear parts off enemies, build your own body from them. What an enemy wears, you can have.'), '',
  x(l, '**Stand: Phase 1.** Es gibt eine Testarena mit der Klinge, acht Gegnerarten und einem Boss. Fernkampf, Körperteile und Beute folgen.',
    '**State: phase 1.** There is one test arena with the blade, eight enemy types and one boss. Ranged combat, body parts and loot are still to come.'), '',
  pic('hero', 'Null'), '',
  `## ${x(l, 'Ablauf', 'Flow')}`, '',
  x(l, '1. Im Titel auf Spielen drücken und einen der drei Plätze wählen (neues Spiel, laden, exportieren, importieren, löschen).',
    '1. Press Play on the title screen and pick one of the three slots (new game, load, export, import, delete).'),
  x(l, '2. Im Hangar siehst du deinen Rahmen und das Ergebnis des letzten Einsatzes. „Einsatz starten“ führt in die Testarena.',
    '2. In the hangar you see your frame and the result of the last mission. "Start mission" takes you to the test arena.'),
  x(l, '3. Die Arena schickt Wellen von Gegnern, danach den Boss. Gewinnst du oder fällst du, kehrst du in den Hangar zurück; Credits und Schrott werden in beiden Fällen gebucht.',
    '3. The arena sends waves of enemies, then the boss. Whether you win or fall, you return to the hangar; credits and scrap are banked either way.'), '',
  `## ${x(l, 'Steuerung', 'Controls')}`, '',
  ...controlsTable(l), '',
  x(l, 'Auf dem Handy: links ziehen zum Bewegen, rechts Tasten für Angriff, Dash und Finisher.', 'On a phone: drag on the left to move, buttons on the right for attack, dash and finisher.'), '',
  `## ${x(l, 'Werte der Spielerfigur', 'Player stats')}`, '', ...statsTable(l), '',
  `## ${x(l, 'Schwierigkeit', 'Difficulty')}`, '', ...difficultyTable(l), '',
  ...[...['easy', 'normal', 'hard']].map((d) => `- **${T(l, `diff.${d}`)}:** ${T(l, `diff.${d}.desc`)}`), '',
];

const combat = (l: Lang): string[] => [
  x(l, 'Der Kampf lebt von Fluss: Hiebe verketten, im richtigen Moment ausweichen, taumelnde Gegner abreissen.',
    'Combat is about flow: chain strikes, dodge at the right moment, tear off staggering enemies.'), '',
  `## ${x(l, 'Nahkampfwaffe', 'Melee weapon')}`, '', ...meleeTable(l), '',
  ...MELEE.flatMap((m) => [`### ${T(l, `melee.${m.id}.name`)}`, '', ...stepTable(l, m), '']),
  `## ${x(l, 'Bewegungen', 'Moves')}`, '',
  pic('hero_moves', x(l, 'Bewegungen der Spielerfigur', 'Moves of the player figure')), '',
  x(l, '- **Kette:** Angriff wiederholt drücken, bis zu fünf Hiebe; der fünfte ist ein Wirbel.', '- **Chain:** press attack repeatedly, up to five strikes; the fifth is a whirl.'),
  x(l, '- **Schwerer Hieb:** Angriff halten und loslassen.', '- **Heavy strike:** hold attack and release.'),
  x(l, '- **Aufwärtsschlag:** schleudert Gegner hoch, in der Luft geht die Kette weiter. Der Stampfer schmettert sie zurück zu Boden.', '- **Launcher:** throws enemies up, the chain continues in the air. The slam smashes them back down.'),
  x(l, '- **Dash und Perfekt-Ausweichen:** Wer kurz vor einem Treffer ausweicht, löst Overclock aus: Zeitlupe für die Gegner und doppelter Schaden beim Konter.', '- **Dash and perfect dodge:** dodging just before a hit triggers overclock: slow motion for enemies and double damage on the counter.'),
  x(l, '- **Abriss-Finisher:** Taumelt ein Gegner und hat wenig Leben, reisst du ihn mit der Finisher-Taste ab.', '- **Tear-off finisher:** when an enemy staggers and is low on health, tear it off with the finisher key.'),
  x(l, '- **Stil:** Kombo und Vielfalt füllen den Stil-Rang; höhere Ränge geben Schadensbonus.', '- **Style:** combo and variety fill the style rank; higher ranks give a damage bonus.'), '',
  `## ${x(l, 'Stil-Ränge', 'Style ranks')}`, '', ...rankTable(l), '',
];

const enemies = (l: Lang): string[] => [
  x(l, 'Alle Gegner der Fabrikhalle. Eliten tragen zusätzlich eine Eigenschaft und halten mehr aus.', 'All enemies of the factory hall. Elites carry an extra trait and take more punishment.'), '',
  `## ${x(l, 'Gegner', 'Enemies')}`, '', ...enemyTable(l), '',
  ...ENEMIES.flatMap((e) => [`### ${T(l, `e.${e.id}.name`)}`, '', pic('e_' + e.id, T(l, `e.${e.id}.name`)), '', T(l, `e.${e.id}.desc`), '']),
  `## ${x(l, 'Bosse', 'Bosses')}`, '', ...bossTable(l), '', ...bossAttackTable(l), '',
  ...BOSSES.flatMap((b) => [`### ${T(l, `b.${b.id}.name`)}`, '', pic('b_' + b.id, T(l, `b.${b.id}.name`)), '', T(l, `b.${b.id}.desc`), '']),
  `## ${x(l, 'Testarena', 'Test arena')}`, '', ...arenaTable(l), '', ...waveTable(l), '',
];

const PAGES: PageDef[] = [
  { file: { de: 'Grundlagen', en: 'Basics' }, title: { de: 'Grundlagen', en: 'Basics' }, build: basics },
  { file: { de: 'Kampf', en: 'Combat' }, title: { de: 'Kampf', en: 'Combat' }, build: combat },
  { file: { de: 'Gegner', en: 'Enemies' }, title: { de: 'Gegner', en: 'Enemies' }, build: enemies },
];

const files = new Map<string, string | Buffer>();
for (const lang of ['de', 'en'] as Lang[]) {
  for (const p of PAGES) files.set(`${lang}/${p.file[lang]}.md`, [NOTE, `# ${p.title[lang]}`, '', ...p.build(lang), ''].join('\n'));
}
files.set('README.md', [
  NOTE, '# Chrome Reaver Wiki', '',
  'Was ein Gegner trägt, kannst du haben. / What an enemy wears, you can have.', '',
  '## Deutsch', '', ...PAGES.map((p) => `- [${p.title.de}](de/${p.file.de}.md)`), '',
  '## English', '', ...PAGES.map((p) => `- [${p.title.en}](en/${p.file.en}.md)`), '',
].join('\n'));
for (const name of [...usedPics].sort()) files.set(`img/${name}.png`, PICS.get(name)!.png);

for (const [f, s] of files) if (typeof s === 'string' && s.includes('\u00df')) throw new Error(`Scharfes s in wiki/${f}`);

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [relative(WIKI, p)]; });
}
const same = (a: Buffer, s: string | Buffer): boolean => (typeof s === 'string' ? a.toString('utf8') === s : a.equals(s));

if (CHECK) {
  const bad: string[] = [];
  for (const [f, s] of files) { const p = join(WIKI, f); if (!existsSync(p)) bad.push('fehlt: ' + f); else if (!same(readFileSync(p), s)) bad.push('veraltet: ' + f); }
  for (const f of walk(WIKI)) if (!files.has(f.split('\\').join('/'))) bad.push('überzählig: ' + f);
  if (bad.length) { console.error('wiki/ passt nicht zum Stand (npm run wiki):\n' + bad.join('\n')); process.exit(1); }
  console.log(`wiki/ aktuell (${files.size} Dateien).`);
} else {
  rmSync(WIKI, { recursive: true, force: true });
  for (const [f, s] of files) { const p = join(WIKI, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); }
  console.log(`wiki/: ${files.size} Dateien geschrieben.`);
}

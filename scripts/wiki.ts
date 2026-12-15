/**
 * Spieler-Wiki aus den Spieldaten, zweisprachig: wiki/README.md (Startseite), wiki/de/*.md, wiki/en/*.md, Bilder in wiki/img/.
 * Namen und Beschreibungen kommen aus src/i18n, Zahlen aus src/data und src/core (über scripts/doclib.ts),
 * Bilder aus der echten Grafik-Pipeline (scripts/artshots.ts). Keine Zeitstempel, kein Zufall.
 * Stand Phase 2: Grundlagen, Kampf, Ausruestung, Gegner, Einsaetze; neue Seiten kommen mit den Inhalten dazu.
 *
 *   npm run wiki         wiki/ neu schreiben (alte Dateien werden entfernt)
 *   npm run wiki:check   nichts schreiben; Exit 1 und Liste der Abweichungen, wenn wiki/ nicht zum Stand passt (CI)
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import {
  ROOT, x, T, enemyTable, bossTable, bossAttackTable, meleeTable, stepTable, difficultyTable, statsTable, rankTable, controlsTable, type Lang,
} from './doclib';
import { weaponTable, abilityTable, makerTable, partTable, propTable, legendTable, signatureTable, affixTable, dropTable, bossPartTable, roomTable, firstMissionTable } from './docdata';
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
  x(l, '**Stand: Phase 2.** Ein Einsatz in der Fabrikzone mit Kampf-, Elite- und Lagerraeumen und dem Boss Mahlwerk. Klinge, Hammer, Pulsgewehr und Schrotarm, Koerperteile zweier Hersteller, Legenden und eine Signatur.',
    '**State: phase 2.** One mission in the factory zone with fight, elite and cache rooms and the boss Mahlwerk. Blade, hammer, pulse rifle and scatter arm, body parts of two makers, legendaries and one signature.'), '',
  pic('hero', 'Null'), '',
  `## ${x(l, 'Ablauf', 'Flow')}`, '',
  x(l, '1. Im Titel auf Spielen druecken und einen der drei Plaetze waehlen (neues Spiel, laden, exportieren, importieren, loeschen).',
    '1. Press Play on the title screen and pick one of the three slots (new game, load, export, import, delete).'),
  x(l, '2. Im Hangar startest du einen Einsatz. Der erste ist fest und fuehrt dich durch alles Wichtige, die spaeteren werden ausgewuerfelt.',
    '2. In the hangar you start a mission. The first one is fixed and walks you through the essentials, later ones are rolled.'),
  x(l, '3. Ein Einsatz ist eine Folge von Raeumen. Ist ein Raum gesaeubert, oeffnen sich die Tueren; jede zeigt, welche Belohnung dahinter wartet. Am Ende steht der Boss. Faellst du, bleiben alle Funde und Credits.',
    '3. A mission is a chain of rooms. Once a room is clear, the doors open; each shows the reward behind it. The boss waits at the end. If you fall, all finds and credits stay.'), '',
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
  pic('hero_looks', x(l, 'Aussehen aus Funden: Starter, Ferrox, Nivex selten, legendär, Signatur', 'Looks from finds: starter, Ferrox, Nivex rare, legendary, signature')), '',
  x(l, '- **Kette:** Angriff wiederholt drücken, bis zu fünf Hiebe; der fünfte ist ein Wirbel.', '- **Chain:** press attack repeatedly, up to five strikes; the fifth is a whirl.'),
  x(l, '- **Schwerer Hieb:** Angriff halten und loslassen.', '- **Heavy strike:** hold attack and release.'),
  x(l, '- **Aufwärtsschlag:** schleudert Gegner hoch, in der Luft geht die Kette weiter. Der Stampfer schmettert sie zurück zu Boden.', '- **Launcher:** throws enemies up, the chain continues in the air. The slam smashes them back down.'),
  x(l, '- **Dash und Perfekt-Ausweichen:** Wer kurz vor einem Treffer ausweicht, löst Overclock aus: Zeitlupe für die Gegner und doppelter Schaden beim Konter.', '- **Dash and perfect dodge:** dodging just before a hit triggers overclock: slow motion for enemies and double damage on the counter.'),
  x(l, '- **Abriss-Finisher:** Ist die Haltung eines Gegners gebrochen, taumelt er. Ein Nahkampf-Druck auf ihn reisst ihm ein Teil ab, und dieses Teil faellt immer. Eliten haben bis zu drei Teile, der Boss freie Schwachpunkte.', '- **Tear-off finisher:** when an enemy\'s posture breaks, it staggers. A melee press on it tears off a part, and that part always drops. Elites have up to three parts, the boss has free weak points.'),
  x(l, '- **Ladung:** Nahkampf laedt, Fernkampf entlaedt. Mit Ladung werden Schuesse zu Ladeschuessen (doppelter Schaden und doppelte Haltung), und Fernkampf-Faehigkeiten kosten Ladung. Perfektes Ausweichen gibt einen Schub.', '- **Charge:** melee charges, ranged discharges. With charge, shots become charged shots (double damage and posture), and ranged abilities cost charge. A perfect dodge gives a boost.'),
  x(l, '- **Stil:** Kombo und Vielfalt füllen den Stil-Rang; höhere Ränge geben Schadensbonus.', '- **Style:** combo and variety fill the style rank; higher ranks give a damage bonus.'), '',
  `## ${x(l, 'Stil-Ränge', 'Style ranks')}`, '', ...rankTable(l), '',
];

const enemies = (l: Lang): string[] => [
  x(l, 'Alle Gegner der Fabrikhalle. Eliten tragen zusätzlich eine Eigenschaft und halten mehr aus.', 'All enemies of the factory hall. Elites carry an extra trait and take more punishment.'), '',
  `## ${x(l, 'Gegner', 'Enemies')}`, '', ...enemyTable(l), '',
  ...ENEMIES.flatMap((e) => [`### ${T(l, `e.${e.id}.name`)}`, '', (PICS.has('e_' + e.id) ? pic('e_' + e.id, T(l, `e.${e.id}.name`)) : ''), '', T(l, `e.${e.id}.desc`), '']),
  `## ${x(l, 'Elite-Eigenschaften', 'Elite properties')}`, '', ...affixTable(l), '',
  `## ${x(l, 'Bosse', 'Bosses')}`, '', ...bossTable(l), '', ...bossAttackTable(l), '', ...bossPartTable(l), '',
  ...BOSSES.flatMap((b) => [`### ${T(l, `b.${b.id}.name`)}`, '', pic('b_' + b.id, T(l, `b.${b.id}.name`)), '', T(l, `b.${b.id}.desc`), '']),
];

const gear = (l: Lang): string[] => [
  x(l, 'Was ein Gegner traegt, kannst du haben: Waffen und Koerperteile fallen beim Abriss immer, und zwar genau das Teil, das der Gegner trug. Ein Fund laesst sich im Feld sofort anlegen.',
    'What an enemy wears, you can have: a tear always drops weapons and body parts, exactly the part the enemy wore. A find can be equipped in the field at once.'), '',
  `## ${x(l, 'Waffen', 'Weapons')}`, '', ...weaponTable(l), '',
  `## ${x(l, 'Faehigkeiten', 'Abilities')}`, '', ...abilityTable(l), '',
  `## ${x(l, 'Hersteller und Koerperteile', 'Makers and body parts')}`, '', ...makerTable(l), '', ...partTable(l), '',
  `## ${x(l, 'Eigenschaften', 'Properties')}`, '', ...propTable(l), '',
  `## ${x(l, 'Legendaere Eigenschaften', 'Legendary properties')}`, '', ...legendTable(l), '',
  `## ${x(l, 'Signaturen', 'Signatures')}`, '', ...signatureTable(l), '',
  `## ${x(l, 'Beute', 'Loot')}`, '', ...dropTable(l), '',
];

const missions = (l: Lang): string[] => [
  x(l, 'Ein Einsatz besteht aus sechs Schritten mit zwei bis drei Raeumen zur Wahl je Schritt; der letzte ist der Boss.',
    'A mission has six steps with two or three rooms to choose from per step; the last one is the boss.'), '',
  `## ${x(l, 'Raeume', 'Rooms')}`, '', ...roomTable(l), '',
  `## ${x(l, 'Erster Einsatz', 'First mission')}`, '', ...firstMissionTable(l), '',
];

const PAGES: PageDef[] = [
  { file: { de: 'Grundlagen', en: 'Basics' }, title: { de: 'Grundlagen', en: 'Basics' }, build: basics },
  { file: { de: 'Kampf', en: 'Combat' }, title: { de: 'Kampf', en: 'Combat' }, build: combat },
  { file: { de: 'Ausruestung', en: 'Gear' }, title: { de: 'Ausruestung', en: 'Gear' }, build: gear },
  { file: { de: 'Gegner', en: 'Enemies' }, title: { de: 'Gegner', en: 'Enemies' }, build: enemies },
  { file: { de: 'Einsaetze', en: 'Missions' }, title: { de: 'Einsaetze', en: 'Missions' }, build: missions },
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

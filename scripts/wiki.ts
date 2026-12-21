/**
 * Spieler-Wiki aus den Spieldaten, zweisprachig: wiki/README.md (Startseite), wiki/de/*.md, wiki/en/*.md, Bilder in wiki/img/.
 * Namen und Beschreibungen kommen aus src/i18n, Zahlen aus src/data und src/core (über scripts/doclib.ts),
 * Bilder aus der echten Grafik-Pipeline (scripts/artshots.ts). Keine Zeitstempel, kein Zufall.
 * Stand Phase 2: Grundlagen, Kampf, Ausrüstung, Gegner, Einsätze; neue Seiten kommen mit den Inhalten dazu.
 *
 *   npm run wiki         wiki/ neu schreiben (alte Dateien werden entfernt)
 *   npm run wiki:check   nichts schreiben; Exit 1 und Liste der Abweichungen, wenn wiki/ nicht zum Stand passt (CI)
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import {
  ROOT, x, T, enemyTable, bossTable, bossAttackTable, meleeTable, stepTable, difficultyTable, statsTable, rankTable, controlsTable, type Lang,
} from './doclib';
import { weaponTable, abilityTable, masteryTable, masteryXp, makerTable, partTable, signatureTable, affixTable, unitTable, bossPartTable, roomTable, firstMissionTable } from './docdata';
import { wikiPictures } from './artshots';
import { MELEE } from '../src/data/melee';
import { ENEMIES } from '../src/data/enemies';
import { BOSSES } from '../src/data/bosses';
import { CHARGE_R4, DUAL_FIRE, HAND_SWAP } from '../src/data/balance';
import { UNITS } from '../src/data/units';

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
  x(l, `**Stand: Phase 2.** Ein Einsatz in der Fabrikzone mit Kampf-, Elite- und Vorratsräumen und dem Boss Mahlwerk. Klinge, Hammer, Pulsgewehr und Schrotarm, Körperteile zweier Hersteller, ${UNITS.length} feste Einheiten und eine Signatur.`,
    `**State: phase 2.** One mission in the factory zone with fight, elite and cache rooms and the boss Mahlwerk. Blade, hammer, pulse rifle and scatter arm, body parts of two makers, ${UNITS.length} fixed units and one signature.`), '',
  pic('hero', 'Null'), '',
  `## ${x(l, 'Ablauf', 'Flow')}`, '',
  x(l, '1. Im Titel auf Spielen drücken und einen der drei Plätze wählen (neues Spiel, laden, exportieren, importieren, löschen).',
    '1. Press Play on the title screen and pick one of the three slots (new game, load, export, import, delete).'),
  x(l, '2. An der Werkbank baust du deinen Körper um und startest einen Einsatz. Der erste ist fest und führt dich durch alles Wichtige, die späteren werden ausgewürfelt.',
    '2. At the workbench you rebuild your body and start a mission. The first one is fixed and walks you through the essentials, later ones are rolled.'),
  x(l, '   - Reiter **Bau:** acht Plätze um Null herum. Platz wählen, darunter die Einheit, daneben zeigt das Blatt Effekt, Fähigkeiten und Werte und was sich gegenüber jetzt ändert. Liegt eine Waffe in der Hand, wählst du auf ihrem Blatt die zwei aktiven Fähigkeiten: aus allen der Familie, die eine deiner gefundenen Einheiten trägt oder die Meisterschaft freischaltet. Die Faust kennt ihre vier von Anfang an.',
    '   - Tab **Build:** eight slots around Null. Choose a slot, then the unit below it; the sheet shows effect, abilities and values and what changes against now. For a weapon in your hand you choose its two active abilities on the sheet: from all of the family that one of the units you found carries or the mastery unlocks. The fist knows its four from the start.'),
  x(l, '   - Reiter **Rad:** was später im Kampf im Ringmenü liegt, acht Felder mit je acht Plätzen. Belegt sind heute die beiden Hände und die Programme (deine vier Fähigkeiten).',
    '   - Tab **Wheel:** what will lie in the ring menu during combat, eight fields with eight places each. Both hands and the programs (your four abilities) can be filled today.'),
  x(l, '3. Ein Einsatz ist eine Folge von Räumen. Ist ein Raum gesäubert, öffnen sich die Türen; jede zeigt, welche Belohnung dahinter wartet. Am Ende steht der Boss. Fällst du, bleiben alle Funde und Credits.',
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
  x(l, '- **Zwei Hände:** Jede Waffe passt in jede Hand, die rechte Hand liegt auf der Taste Angriff, die linke auf Feuer. Eine leere Hand schlägt als Faust; ihre Stärke kommt aus den Armen.', '- **Two hands:** every weapon fits either hand, the right hand is on the attack button, the left on fire. An empty hand strikes as a fist; its strength comes from the arms.'),
  x(l, '- **Kette:** Angriff wiederholt drücken, bis zu fünf Hiebe; der fünfte ist ein Wirbel.', '- **Chain:** press attack repeatedly, up to five strikes; the fifth is a whirl.'),
  x(l, `- **Handwechsel:** Mit zwei Nahkampfwaffen (auch Fäusten) läuft eine Kette über beide Hände: jeder Druck setzt sie mit der Waffe seiner Hand fort. Ein Hieb aus der anderen Hand als der vorige ist schneller (${Math.round((1 - HAND_SWAP.tempo) * 100)} % kürzer). Zwei schnelle Drücke rechts und links in einem Hieb ergeben zwei Hiebe nacheinander.`, `- **Hand swap:** with two melee weapons (fists too) one chain runs over both hands: every press continues it with the weapon of its hand. A strike from the other hand than the one before is faster (${Math.round((1 - HAND_SWAP.tempo) * 100)} % shorter). Two quick presses right and left during one strike give two strikes in a row.`),
  x(l, '- **Schwerer Hieb:** Angriff halten und loslassen.', '- **Heavy strike:** hold attack and release.'),
  x(l, '- **Aufwärtsschlag:** schleudert Gegner hoch, in der Luft geht die Kette weiter. Der Stampfer schmettert sie zurück zu Boden.', '- **Launcher:** throws enemies up, the chain continues in the air. The slam smashes them back down.'),
  x(l, '- **Dash und Perfekt-Ausweichen:** Wer kurz vor einem Treffer ausweicht, weicht perfekt aus: Zeitlupe für die Gegner und doppelter Schaden beim Konter.', '- **Dash and Perfect Dodge:** dodging just before a hit is a Perfect Dodge: slow motion for enemies and double damage on the counter.'),
  x(l, '- **Abriss-Finisher:** Ist die Haltung eines Gegners gebrochen, taumelt er. Ein Nahkampf-Druck auf ihn reisst ihm ein Teil ab, und dieses Teil fällt immer. Eliten haben bis zu drei Teile, der Boss freie Schwachpunkte.', '- **Tear-off finisher:** when an enemy\'s posture breaks, it staggers. A melee press on it tears off a part, and that part always drops. Elites have up to three parts, the boss has free weak points.'),
  x(l, '- **Ladung:** Nahkampf lädt, Fernkampf entlädt. Die Ladung ist ein Magazin: Nahkampftreffer füllen sie, eine Kette auf einen Gegner etwa zu 40 %, eine Gruppe schneller. Ist sie voll (GELADEN, die Waffe leuchtet), trittst du aus dem Nahkampf und drückst Feuer (auch schon während des letzten Hiebs, dann gehalten): starke Kugeln, schwer und langsam, die eine volle Ladung in rund 3 Sekunden leeren und dabei mehr als doppelt so viel Schaden machen wie die Hiebkette (ENTLADEN). Ist sie leer, klickt die Waffe (LEER) und schiesst wieder normal. Schüsse aus der Schulter während einer Hiebkette sind immer normale Schüsse, langsamer und kostenlos; wer Feuer schon vor der Kette hält und durchhält, schiesst nie starke Kugeln. Fernkampf-Fähigkeiten kosten Ladung. Perfektes Ausweichen gibt einen Schub.', '- **Charge:** melee charges, ranged discharges. The charge is a magazine: melee hits fill it, a chain on one enemy to about 40 %, a crowd faster. When it is full (LOADED, the gun glows), step out of melee and press fire (also during the last swing, then held): strong rounds, heavy and slow, that empty a full charge in about 3 seconds and deal more than twice the damage of the melee chain (DISCHARGE). When it is empty the gun clicks (EMPTY) and fires normal shots again. Shots from the shoulder during a melee chain are always normal shots, slower and free; holding fire from before the chain and through it never fires strong rounds. Ranged abilities cost charge. A perfect dodge gives a boost.'),
  x(l, `- **Ladung mit zwei Händen:** Jedes Paar lädt und entlädt. Normale Schüsse auf Abstand laden wenig (Schüsse aus der Schulter nie), so lädt auch ein Bau mit zwei Fernkampfwaffen. Ein voll aufgezogener schwerer Hieb bei GELADEN entlädt die Ladung (geladener schwerer Hieb): er kostet ${CHARGE_R4.heavyCost} Ladung und trifft ${String(CHARGE_R4.heavyMul).replace('.', ',')}-fach. Zwei Fernkampfwaffen feuern mit beiden Tasten zugleich, dann jede mit ${String(DUAL_FIRE.rate).replace('.', ',')}-fachem Tempo: zwei Wirkungen, nicht doppelter Schaden.`, `- **Charge with two hands:** every pair charges and discharges. Normal shots at range charge a little (shots from the shoulder never), so a build with two guns charges too. A fully drawn heavy strike while LOADED discharges the charge (charged heavy): it costs ${CHARGE_R4.heavyCost} charge and hits ${CHARGE_R4.heavyMul} times as hard. Two guns fire together with both buttons, each at ${DUAL_FIRE.rate} times its rate: two effects, not twice the damage.`),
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
  x(l, 'Was ein Gegner trägt, kannst du haben: Waffen und Körperteile fallen beim Abriss immer, und zwar genau die Einheit, die der Gegner trug. Ein Fund lässt sich im Feld sofort anlegen.',
    'What an enemy wears, you can have: a tear always drops weapons and body parts, exactly the unit the enemy wore. A find can be equipped in the field at once.'), '',
  `## ${x(l, 'Waffen', 'Weapons')}`, '', ...weaponTable(l), '',
  `## ${x(l, 'Fähigkeiten', 'Abilities')}`, '', ...abilityTable(l), '',
  `## ${x(l, 'Meisterschaft', 'Mastery')}`, '',
  x(l, `Jede Waffenfamilie wird durch Benutzen besser: Jeder Punkt, den ihre Hiebe, Schüsse, Fähigkeiten und Finisher einem Gegner nehmen, zählt. Die Stufe gehört der Familie, nie der einzelnen Waffe; die Schredderfaust zählt zur Faust. Eine neue Stufe wirkt sofort im Kampf. Ab Stufe 3 gilt an der Gabelung ein Zweig, ohne Wahl A; du stellst ihn an der Werkbank jederzeit kostenlos um. Punkte: ${masteryXp(l)}.`,
    `Every weapon family improves with use: each point its strikes, shots, abilities and finishers take off an enemy counts. The level belongs to the family, never to the single weapon; the shredder fist counts as a fist. A new level works at once in combat. From level 3 one branch of the fork is active, A without a choice; change it at the workbench at any time for free. Points: ${masteryXp(l)}.`), '',
  ...masteryTable(l), '',
  `## ${x(l, 'Hersteller und Körperteile', 'Makers and body parts')}`, '', ...makerTable(l), '', ...partTable(l), '',
  `## ${x(l, 'Feste Einheiten', 'Fixed units')}`, '', ...unitTable(l), '',
  `## ${x(l, 'Signaturen', 'Signatures')}`, '', ...signatureTable(l), '',
];

const missions = (l: Lang): string[] => [
  x(l, 'Ein Einsatz besteht aus sechs Schritten mit zwei bis drei Räumen zur Wahl je Schritt; der letzte ist der Boss.',
    'A mission has six steps with two or three rooms to choose from per step; the last one is the boss.'), '',
  `## ${x(l, 'Räume', 'Rooms')}`, '', ...roomTable(l), '',
  `## ${x(l, 'Erster Einsatz', 'First mission')}`, '', ...firstMissionTable(l), '',
];

const PAGES: PageDef[] = [
  { file: { de: 'Grundlagen', en: 'Basics' }, title: { de: 'Grundlagen', en: 'Basics' }, build: basics },
  { file: { de: 'Kampf', en: 'Combat' }, title: { de: 'Kampf', en: 'Combat' }, build: combat },
  { file: { de: 'Ausruestung', en: 'Gear' }, title: { de: 'Ausrüstung', en: 'Gear' }, build: gear },
  { file: { de: 'Gegner', en: 'Enemies' }, title: { de: 'Gegner', en: 'Enemies' }, build: enemies },
  { file: { de: 'Einsaetze', en: 'Missions' }, title: { de: 'Einsätze', en: 'Missions' }, build: missions },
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

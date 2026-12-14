/**
 * Spieler-Wiki aus den Spieldaten, zweisprachig: wiki/README.md (Startseite), wiki/de/*.md, wiki/en/*.md.
 * Namen und Beschreibungen kommen aus src/i18n, Zahlen aus src/data und src/core (über scripts/doclib.ts).
 * Keine Zeitstempel, kein Zufall. Grundform; neue Seiten kommen mit den Inhalten dazu.
 *
 *   npm run wiki         wiki/ neu schreiben (alte Dateien werden entfernt)
 *   npm run wiki:check   nichts schreiben; Exit 1 und Liste der Abweichungen, wenn wiki/ nicht zum Stand passt (CI)
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { ROOT, enemyTable, bossTable, meleeTable, difficultyTable, type Lang } from './doclib';

const CHECK = process.argv.includes('--check');
const WIKI = join(ROOT, 'wiki');
const NOTE = '<!-- Automatisch erzeugt aus den Spieldaten (npm run wiki). Nicht von Hand bearbeiten. -->';

interface PageDef { file: Record<Lang, string>; title: Record<Lang, string>; build: (lang: Lang) => string[] }
const PAGES: PageDef[] = [
  { file: { de: 'Waffen', en: 'Weapons' }, title: { de: 'Waffen', en: 'Weapons' }, build: (l) => meleeTable(l) },
  { file: { de: 'Gegner', en: 'Enemies' }, title: { de: 'Gegner', en: 'Enemies' }, build: (l) => enemyTable(l) },
  { file: { de: 'Bosse', en: 'Bosses' }, title: { de: 'Bosse', en: 'Bosses' }, build: (l) => bossTable(l) },
  { file: { de: 'Schwierigkeit', en: 'Difficulty' }, title: { de: 'Schwierigkeit', en: 'Difficulty' }, build: (l) => difficultyTable(l) },
];

const files = new Map<string, string>();
for (const lang of ['de', 'en'] as Lang[]) {
  for (const p of PAGES) files.set(`${lang}/${p.file[lang]}.md`, [NOTE, `# ${p.title[lang]}`, '', ...p.build(lang), ''].join('\n'));
}
files.set('README.md', [
  NOTE, '# Chrome Reaver Wiki', '',
  'Was ein Gegner trägt, kannst du haben. / What an enemy wears, you can have.', '',
  '## Deutsch', '', ...PAGES.map((p) => `- [${p.title.de}](de/${p.file.de}.md)`), '',
  '## English', '', ...PAGES.map((p) => `- [${p.title.en}](en/${p.file.en}.md)`), '',
].join('\n'));

for (const [f, s] of files) if (s.includes('\u00df')) throw new Error(`Scharfes s in wiki/${f}`);

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [relative(WIKI, p)]; });
}

if (CHECK) {
  const bad: string[] = [];
  for (const [f, s] of files) { const p = join(WIKI, f); if (!existsSync(p)) bad.push('fehlt: ' + f); else if (readFileSync(p, 'utf8') !== s) bad.push('veraltet: ' + f); }
  for (const f of walk(WIKI)) if (!files.has(f.split('\\').join('/'))) bad.push('überzählig: ' + f);
  if (bad.length) { console.error('wiki/ passt nicht zum Stand (npm run wiki):\n' + bad.join('\n')); process.exit(1); }
  console.log(`wiki/ aktuell (${files.size} Dateien).`);
} else {
  rmSync(WIKI, { recursive: true, force: true });
  for (const [f, s] of files) { const p = join(WIKI, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); }
  console.log(`wiki/: ${files.size} Dateien geschrieben.`);
}

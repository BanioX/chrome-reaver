import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Regeln aus CLAUDE.md als Test: kein scharfes s, keine Namen aus dem Vorbild-Spiel, keine verbotenen Begriffe in Anzeige,
 * Wiki und Doku. Diese Datei (mit ihren Wortlisten) und CLAUDE.md und docs/AUFTRAG.md sind ausgenommen.
 */
const ROOT = join(__dirname, '..', '..');
const SKIP = new Set([
  'node_modules', '.git', 'dist', 'dist-vorschau', 'dist-demo', 'build', 'release', '.cf', '.ghwiki', 'shots', 'test-results', 'playwright-report',
  'public/assets/gen', 'android', 'ios', 'package-lock.json',
  'docs/AUFTRAG.md', 'CLAUDE.md', 'tests/unit/terms.test.ts',
]);
const TEXT = /\.(ts|mjs|cjs|js|json|md|html|css|webmanifest|yml|yaml|txt)$/;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (SKIP.has(relative(ROOT, p).split('\\').join('/'))) return [];
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const FILES = walk(ROOT).filter((f) => TEXT.test(f)).map((f) => ({ rel: relative(ROOT, f).split('\\').join('/'), text: readFileSync(f, 'utf8') }));
const inScope = (rel: string, prefixes: string[]): boolean => prefixes.some((p) => (p.endsWith('/') ? rel.startsWith(p) : rel === p));
const L = '[\\p{L}\\p{N}_]';
/** ganzes Wort, ohne Beachtung der Gross- und Kleinschreibung */
const word = (w: string): RegExp => new RegExp(`(?<!${L})${w}(?!${L})`, 'iu');
/** Wortanfang (Beugungen und Mehrzahl zählen mit) */
const stem = (w: string): RegExp => new RegExp(`(?<!${L})${w}`, 'iu');

function hits(re: RegExp, prefixes?: string[]): string[] {
  return FILES.filter((f) => (!prefixes || inScope(f.rel, prefixes)) && re.test(f.text)).map((f) => f.rel);
}

describe('Schreibweise und Namen', () => {
  it('kein scharfes s (immer ss)', () => {
    expect(hits(/\u00df/)).toEqual([]);
  });
  it('keine Namen aus dem Vorbild-Spiel', () => {
    const names = ['Kowloon', 'Katanas?', 'Halvorsen', 'Oma[ -]Pixel', 'Neon-Kowloon', 'Byte[- ]Ninja'];
    const bad: string[] = [];
    for (const n of names) for (const f of hits(word(n))) bad.push(`${f}: ${n}`);
    expect(bad).toEqual([]);
  });
  it('ECHO nicht als Name in Texten (der Shell-Befehl echo in Skripten ist erlaubt)', () => {
    expect(hits(word('echo'), ['src/i18n/', 'docs/', 'wiki/', 'README.md'])).toEqual([]);
  });
  it('keine verbotenen Begriffe in Anzeige, Wiki und Doku', () => {
    const terms = [
      'Essenz', 'Leg[ae]ndär\\p{L}* Edelstein', 'Resonanz', 'Paragon', 'Ältestenriss', 'Wappen', 'Helliquarium',
      'Essence', 'Legendary Gem', 'Resonance', 'Elder Rift', 'Crest', 'Nemesis',
    ];
    const bad: string[] = [];
    for (const term of terms) for (const f of hits(stem(term), ['src/i18n/', 'wiki/', 'docs/', 'README.md'])) bad.push(`${f}: ${term}`);
    expect(bad).toEqual([]);
  });
});

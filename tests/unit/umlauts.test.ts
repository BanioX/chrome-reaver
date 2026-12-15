import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Deutscher Text schreibt echte Umlaute (ä, ö, ü); nur das scharfe s ist verboten.
 * Der Test sucht umschriebene Umlaute über eine Liste von Wortstämmen,
 * damit echte Wörter wie Feuer, neue, Dauer, Steuerung, Quelle, aktuell oder manuell frei bleiben.
 */
const STEMS = [
  'faehig', 'faellt', 'faell', 'aender', 'staerk', 'schwaech', 'waehl', 'waehr', 'naechst', 'laeng', 'laeuf', 'raeum',
  'plaetz', 'zustaend', 'einsaetz', 'saetz', 'traeg', 'schaed', 'haelt', 'haelft', 'zaehl', 'erklaer', 'gefaehr',
  'kaempf', 'zurueck', 'ueber', 'fuer', 'muess', 'koenn', 'moeg', 'hoeh', 'groess', 'groesse', 'stoer', 'gehoer',
  'oeffn', 'loes', 'toet', 'ruest', 'ruecken', 'drueck', 'brueck', 'fuehr', 'fuell', 'pruef', 'guelt', 'stueck',
  'wuerd', 'natuerl', 'moegl', 'qualitaet', 'geraet', 'seltenh', 'legendaer', 'waechter', 'tuer', 'kuehl', 'guete',
  'erschuetter', 'beschwoer', 'flaech', 'aerg', 'spaet', 'frueh', 'gruen', 'kuerz', 'hoechst', 'abhaeng', 'saeul',
];
const RX = new RegExp(`(?:${STEMS.join('|')})`, 'i');
/** Echte Wörter, die einen Stamm zufällig enthalten (englisch oder Code). */
const OK = /^(?:true|queue|blue|value|values|duel|does|goes|poet|fuel|cruel|muesli|guest|quer|quest|neue[a-z]*|feuer[a-z]*|dauer[a-z]*|steuer[a-z]*|quelle[a-z]*|aktuell[a-z]*|manuell[a-z]*)$/i;

const ROOT = join(__dirname, '..', '..');
function files(dir: string, ext: RegExp): string[] {
  const p = join(ROOT, dir);
  if (!existsSync(p)) return [];
  return readdirSync(p, { recursive: true, encoding: 'utf8' })
    .filter((n) => ext.test(n))
    .map((n) => join(dir, n));
}

const TARGETS = [
  ...files('src/i18n', /(?:^|_)de\.ts$/),
  ...files('wiki/de', /\.md$/),
  'docs/DESIGN.md',
  'docs/BALANCE.md',
  'docs/DECISIONS.md',
  'docs/ROADMAP.md',
].filter((f) => existsSync(join(ROOT, f)));

/** DECISIONS.md: ältere Einträge (vor E-021) bleiben als Geschichte stehen. */
function body(f: string): string {
  const s = readFileSync(join(ROOT, f), 'utf8');
  if (!f.endsWith('DECISIONS.md')) return s;
  const i = s.search(/^#+\s*E-021\b/m);
  return i < 0 ? s : s.slice(i);
}

describe('Umlaute', () => {
  it('kennt die zu prüfenden Dateien', () => {
    expect(TARGETS.length).toBeGreaterThan(6);
  });
  it('deutscher Text schreibt echte Umlaute statt ae, oe, ue', () => {
    const hits: string[] = [];
    for (const f of TARGETS) {
      body(f).split('\n').forEach((line, n) => {
        // Code-Spannen und Dateinamen in Links sind Bezeichner, kein Text.
        const text = line.replace(/`[^`]*`/g, '').replace(/\]\([^)]*\)/g, ']').replace(/'[a-z0-9_.]+':/g, '');
        for (const w of text.match(/[A-Za-zÄÖÜäöü]+/g) ?? []) {
          if (RX.test(w) && /(?:ae|oe|ue)/i.test(w) && !OK.test(w)) hits.push(`${f}:${n + 1} ${w}`);
        }
      });
    }
    expect(hits).toEqual([]);
  });
});

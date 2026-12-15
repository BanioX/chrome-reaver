import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { allKeys, has, setLang, t } from '../../src/i18n';
import { ENEMIES } from '../../src/data/enemies';
import { BOSSES, BOSS_RADIO } from '../../src/data/bosses';
import { MELEE } from '../../src/data/melee';
import { DIFFICULTIES } from '../../src/core/world';
import { ACTIONS } from '../../src/input/keys';

const ROOT = join(__dirname, '..', '..');
function walk(dir: string, skip: Set<string>): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (skip.has(relative(ROOT, p).split('\\').join('/'))) return [];
    return statSync(p).isDirectory() ? walk(p, skip) : [p];
  });
}

describe('Texte', () => {
  it('Deutsch und Englisch haben dieselben Schlüssel', () => {
    const de = new Set(allKeys('de')), en = new Set(allKeys('en'));
    expect([...de].filter((k) => !en.has(k))).toEqual([]);
    expect([...en].filter((k) => !de.has(k))).toEqual([]);
  });
  it('jeder Inhalt hat Namen und Beschreibungen', () => {
    const need: string[] = [];
    for (const m of MELEE) need.push(`melee.${m.id}.name`, `melee.${m.id}.desc`);
    for (const e of ENEMIES) need.push(`e.${e.id}.name`, `e.${e.id}.desc`);
    for (const b of BOSSES) {
      need.push(`b.${b.id}.name`, `b.${b.id}.desc`, ...b.phases.slice(1).map((_, i) => `b.${b.id}.p${i + 1}`), ...b.parts.map((p) => `boss.part.${p}`));
      for (const p of b.phases) for (const a of [...p.attacks, ...(p.abilities ?? [])]) need.push(`boss.atk.${a}`);
      for (const l of [...BOSS_RADIO[b.id].pre, ...BOSS_RADIO[b.id].post]) need.push(l.key);
    }
    for (const d of DIFFICULTIES) need.push(`diff.${d.id}`, `diff.${d.id}.desc`);
    for (const a of ACTIONS) need.push(`ac.${a}`);
    need.push('spk.hero', 'spk.system');
    expect(need.filter((k) => !has(k))).toEqual([]);
  });
  it('jeder feste Schlüssel t(…) im Code existiert', () => {
    const missing: string[] = [];
    for (const f of walk(join(ROOT, 'src'), new Set())) {
      if (!f.endsWith('.ts') || f.includes(join('src', 'i18n'))) continue;
      for (const m of readFileSync(f, 'utf8').matchAll(/\bt\('([a-zA-Z0-9_.]+)'/g)) if (!m[1].endsWith('.') && !has(m[1])) missing.push(`${relative(ROOT, f)}: ${m[1]}`);
    }
    expect(missing).toEqual([]);
  });
  it('kein Text ist leer (ausser den leeren Hinweiszeilen .hint)', () => {
    const empty: string[] = [];
    for (const l of ['de', 'en'] as const) {
      setLang(l);
      for (const k of allKeys(l)) if (t(k).trim() === '' && !k.endsWith('.hint')) empty.push(`${l}: ${k}`);
    }
    setLang('de');
    expect(empty).toEqual([]);
  });
});

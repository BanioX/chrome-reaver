/**
 * Messliste der Bildprobe (Teil 1.1, docs/plan/UEBERGABE-TEIL-1.1.md) je Fassung A bis D, Node auf diesem Rechner:
 *  - Speicher und Bilder eines ganzen Aussehens von Null (bakeLook) und des Schlitzers mit allen Masken, PNG-Groesse,
 *  - Atlas-Seiten je Gruppe mit MiB, Backzeit ganzer Bau, Backzeit Teiletausch (anderer Kopf: beide Haltungssaetze),
 *  - Hochrechnung der Backzeit beim Bauen (npm run art) aus dem Verhaeltnis zu Fassung A.
 * Usage: npm run bench:probe (Node, dann Chromium), oder tsx scripts/art-probe-bench.ts [A,B,C,D,D2] [--json out.json]
 */
import { writeFileSync } from 'node:fs';
import { encodePng } from './png';
import { setArtRes } from '../src/art/hires';
import { bakeLook, bakeSet, setsFor, type BakedSet } from '../src/art/bake';
import { STARTER_LOOK, makerLook, part } from '../src/art/looks';
import { HUMANOIDS, bakeHumanoids, bakeEnemyWeapons, type WeaponUse } from '../src/art/cast/enemies';
import { packCast, usedHeight } from '../src/art/cast/index';
import type { CastEntry } from '../src/art/cast/types';
import { FASSUNGEN, type FassungId } from './art-probe-def';

const MiB = (b: number): number => b / 1048576;
const t = <T>(f: () => T): [T, number] => { const a = performance.now(); const r = f(); return [r, performance.now() - a]; };

function lookStats(sets: BakedSet[]) {
  let bytes = 0, images = 0, png = 0;
  const pages: Record<string, string> = {};
  for (const s of sets) {
    for (const f of Object.values(s.frames)) images += 1 + (f.back ? 1 : 0);
    let b = 0;
    s.pages.forEach((p, i) => { b += p.w * p.h * 4; png += encodePng(p.w, p.h, new Uint8Array(s.pixels[i].buffer, s.pixels[i].byteOffset, s.pixels[i].byteLength)).length; });
    bytes += b;
    pages[s.set] = `${s.pages.length} (${MiB(b).toFixed(1)} MiB)`;
  }
  return { mib: MiB(bytes), images, pngMiB: MiB(png), pages, pageCount: sets.reduce((n, s) => n + s.pages.length, 0) };
}

/** The slasher alone (every variant and mask, wrecks, torn parts, its weapon images), packed like the cast atlas. */
function slasher() {
  const keep = { ...HUMANOIDS };
  for (const k of Object.keys(HUMANOIDS)) if (k !== 'slasher') delete (HUMANOIDS as Record<string, unknown>)[k];
  try {
    const entries: CastEntry[] = [];
    const add = (e: Omit<CastEntry, 'group'>) => entries.push({ ...e, group: 'enemy' });
    const wuse: WeaponUse = new Map();
    const [, ms] = t(() => { bakeHumanoids(add, wuse); bakeEnemyWeapons(add, wuse); });
    const packed = packCast(entries);
    let bytes = 0, png = 0;
    packed.pages.forEach((p, i) => {
      const h = usedHeight(packed, i);
      bytes += p.w * h * 4;
      png += encodePng(p.w, h, new Uint8Array(p.px.buffer, 0, p.w * h * 4)).length;
    });
    return { ms, images: entries.length, pages: packed.pages.length, mib: MiB(bytes), pngMiB: MiB(png), pageSizes: packed.pages.map((p, i) => `${p.w}x${usedHeight(packed, i)}`) };
  } finally { Object.assign(HUMANOIDS, keep); }
}

const WARM = makerLook('nivex', 'hammer', 'scatter');
const SWAP = { ...STARTER_LOOK, parts: { ...STARTER_LOOK.parts, head: part('shade_head', 'ferrox') } };

const out: Record<string, unknown> = {};
for (const id of (process.argv.find((a) => /^[A-DN2,]+$/.test(a))?.split(',') ?? ['A', 'B', 'C', 'D', 'D2']) as FassungId[]) {
  setArtRes({ ...FASSUNGEN[id].res, tag: 'bench' + id });
  bakeLook(WARM); // JIT and part cache warm (another maker than the measured look)
  const [full, fullMs] = t(() => bakeLook(STARTER_LOOK));
  const ls = lookStats(full.sets);
  // part swap: another head changes upperKey; the look switches once both stance sets are baked
  const [, swapMs] = t(() => { bakeSet(SWAP, 'melee:1h'); bakeSet(SWAP, 'ranged:gun1h'); });
  const [, swapFullMs] = t(() => { bakeSet(SWAP, 'melee:1h+'); bakeSet(SWAP, 'ranged:gun1h+'); bakeSet(SWAP, 'full'); });
  const sl = slasher();
  setArtRes({});
  const r = { fullMs: Math.round(fullMs), perSet: Object.fromEntries(Object.entries(full.ms).map(([k, v]) => [k, Math.round(v)])), swapMs: Math.round(swapMs), swapFullMs: Math.round(swapFullMs), look: ls, slasher: sl, order: setsFor(STARTER_LOOK) };
  out[id] = r;
  console.log(`Fassung ${id}: ganzer Bau ${r.fullMs} ms, Teiletausch ${r.swapMs} ms (+ Aktionen und Ganzkoerper ${r.swapFullMs} ms) | Null: ${ls.images} Bilder, ${ls.pageCount} Seiten, ${ls.mib.toFixed(1)} MiB RGBA, PNG ${ls.pngMiB.toFixed(2)} MiB | Schlitzer: ${sl.images} Bilder, ${sl.pages} Seiten ${sl.pageSizes.join(' ')}, ${sl.mib.toFixed(1)} MiB, PNG ${sl.pngMiB.toFixed(2)} MiB, ${Math.round(sl.ms)} ms`);
  console.log('   Seiten je Satz: ' + Object.entries(ls.pages).map(([k, v]) => `${k} ${v}`).join(', '));
}
const json = process.argv.indexOf('--json');
if (json > 0) writeFileSync(process.argv[json + 1], JSON.stringify(out, null, 1));

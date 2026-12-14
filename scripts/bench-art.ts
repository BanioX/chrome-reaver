/**
 * npm run bench:art - Node: bakes a full look (every set: lower, stance sets, weapons, full body) cold and warm and
 * prints the times (target: full look <= 1.0 s). Then, unless --node, the browser bench (scripts/bench-art.mjs):
 * time to first playable and longest frame with 4x CPU throttle, Worker and main-thread fallback.
 */
import { spawnSync } from 'node:child_process';
import { bakeLook, setsFor } from '../src/art/bake';
import { SAMPLE_LOOKS, STARTER_LOOK } from '../src/art/looks';
import { dollImage } from '../src/art/doll';

const t = (f: () => void): number => { const a = performance.now(); f(); return performance.now() - a; };
const looks = [STARTER_LOOK, SAMPLE_LOOKS.ferrox, SAMPLE_LOOKS.nivex, SAMPLE_LOOKS.mixed];
let detail: Record<string, number> = {};
const cold = t(() => { detail = bakeLook(looks[0]).ms; });
const warm = looks.slice(1).map((l) => t(() => bakeLook(l)));
const r = bakeLook(SAMPLE_LOOKS.signature);
const frames = r.sets.reduce((n, s) => n + Object.keys(s.frames).length, 0);
const pages = r.sets.reduce((n, s) => n + s.pages.length, 0);
const px = r.sets.reduce((n, s) => n + s.pages.reduce((a, p) => a + p.w * p.h, 0), 0);
const doll = t(() => { for (let i = 0; i < 32; i++) dollImage(SAMPLE_LOOKS.mixed, i); }) / 32;
const f1 = (v: number) => v.toFixed(1);
console.log('Node (this machine), full look = ' + setsFor(looks[0]).join(', '));
console.log(`  cold (first bake, JIT): ${f1(cold)} ms   warm: ${warm.map(f1).join(' / ')} ms   target <= 1000 ms`);
console.log(`  per set (cold): ${Object.entries(detail).map(([k, v]) => `${k} ${f1(v)}`).join(', ')}`);
console.log(`  one look: ${frames} frames on ${pages} pages, ${(px / 1e6).toFixed(2)} Mpx (${(px * 4 / 1048576).toFixed(1)} MiB RGBA)`);
console.log(`  hangar doll: ${f1(doll)} ms per angle`);
if (!process.argv.includes('--node')) {
  const b = spawnSync('node', ['scripts/bench-art.mjs'], { stdio: 'inherit' });
  process.exitCode = b.status ?? 1;
}

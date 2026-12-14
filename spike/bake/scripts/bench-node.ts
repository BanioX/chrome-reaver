/** Baker in Node: median of 5 runs, plus atlas page PNGs of one run for inspection. */
import { writeFileSync } from 'node:fs';
import { encodePng } from './png';
import { runBench } from '../src/art/bench';

const runs = Array.from({ length: 5 }, (_, i) => runBench(4, i === 0));
const med = (f: (r: (typeof runs)[0]) => number) => runs.map(f).sort((a, b) => a - b)[2];
const r = runs[0];
r.pages!.lower.concat(r.pages!.upper).forEach((p, i) => writeFileSync(new URL(`../out/f_atlas_page${i}.png`, import.meta.url).pathname, encodePng(p.w, p.used, new Uint8Array(p.px.buffer, 0, p.w * p.used * 4))));
delete r.pages;
console.log(JSON.stringify({ ...r, totalMs: med((x) => x.totalMs), firstPlayableMs: med((x) => x.firstPlayableMs), upperRebakeMs: med((x) => x.upperRebakeMs), plannedMs: { full: med((x) => x.plannedMs.full), upperOnly: med((x) => x.plannedMs.upperOnly) } }, null, 1));

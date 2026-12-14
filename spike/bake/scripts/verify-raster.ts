/**
 * Proof and benchmark for the optimised rasteriser.
 * Reference = unmodified copies of the base code in ref/ (voxel.ts, humanoid.ts, palette.ts).
 * 1. pixel diff renderStackFast vs renderStack for the hero rig: all animations' key poses x 16 directions
 * 2. renderStackTrimmed vs renderStack(...).img.trim(1) (+ anchor)
 * 3. timing (median of many warm runs) per direction, before and after
 */
import { renderStack as refRender, pose as refPose, type Vox } from '../ref/voxel';
import { humanRig, BYTE_STYLE, HUMAN_ANIMS } from '../ref/humanoid';
import { P } from '../ref/palette';
import { renderStackFast, renderStackTrimmed, columnsOf, outlineTrim } from '../src/art/raster';
import { outline as refOutline } from '../ref/voxel';
import { poseInto, type FigPart } from '../src/art/figure';

const rig = humanRig(BYTE_STYLE);
const opts = { outline: P.ink, ao: 0.3 };
const poses = Object.entries(HUMAN_ANIMS).flatMap(([n, ks]) => ks.map((p, i) => ({ name: `${n}/${i}`, p })));
const DIRS = 16;

let compared = 0, differing = 0, diffPx = 0, trimDiff = 0;
for (const { name, p } of poses) {
  const v = refPose(rig, p).vox;
  for (let d = 0; d < DIRS; d++) {
    const ang = (d / DIRS) * Math.PI * 2;
    const a = refRender(v, ang, opts);
    const b = renderStackFast(v, ang, opts);
    compared++;
    if (a.img.w !== b.img.w || a.img.h !== b.img.h || a.ax !== b.ax || a.ay !== b.ay) { differing++; console.log('size/anchor differs', name, d); continue; }
    let n = 0;
    for (let i = 0; i < a.img.px.length; i++) if (a.img.px[i] !== b.img.px[i]) n++;
    if (n) { differing++; diffPx += n; console.log('pixels differ', name, d, n); }
    const t = a.img.trim(1);
    const c = renderStackTrimmed(v, ang, opts);
    let same = t.img.w === c.img.w && t.img.h === c.img.h && a.ax - t.ox === c.ax && a.ay - t.oy === c.ay;
    if (same) for (let i = 0; i < t.img.px.length; i++) if (t.img.px[i] !== c.img.px[i]) { same = false; break; }
    if (!same) { trimDiff++; console.log('trim differs', name, d); }
  }
}
// also without outline and with a non-default layer step and light, plus a rigid model that is not a figure
for (const o of [{}, { ao: 0.6, light: 1.0 }, { outline: P.ink, layerStep: 0.75 }]) {
  const v = refPose(rig, poses[5].p).vox;
  for (let d = 0; d < 32; d++) {
    const ang = (d / 32) * Math.PI * 2;
    const a = refRender(v, ang, o), b = renderStackFast(v, ang, o);
    compared++;
    let n = a.img.px.length === b.img.px.length ? 0 : -1;
    if (n === 0) for (let i = 0; i < a.img.px.length; i++) if (a.img.px[i] !== b.img.px[i]) n++;
    if (n) { differing++; diffPx += Math.max(0, n); console.log('opts differ', JSON.stringify(o), d, n); }
  }
}
// outlineTrim == outline + trim(1); poseInto == pose for the base hero rig
let otDiff = 0, poseDiff = 0;
const figRig = { ...rig, parts: rig.parts.map((q): FigPart => ({ name: q.name, vox: q.vox, pivot: q.pivot, at: q.at, parent: q.parent, sockets: q.points })) };
for (const { p } of poses) {
  const a = refPose(rig, p).vox, b = poseInto(figRig, p).vox;
  for (let i = 0; i < a.data.length; i++) if (a.data[i] !== b.data[i]) poseDiff++;
  for (let d = 0; d < DIRS; d++) {
    const r1 = renderStackFast(a, (d / DIRS) * Math.PI * 2, { ao: 0.3 }), r2 = renderStackFast(a, (d / DIRS) * Math.PI * 2, { ao: 0.3 });
    refOutline(r1.img, P.ink); const t1 = r1.img.trim(1); const t2 = outlineTrim(r2.img, P.ink);
    if (t1.ox !== t2.ox || t1.oy !== t2.oy || t1.img.w !== t2.img.w || t1.img.h !== t2.img.h || t1.img.px.some((v, i) => v !== t2.img.px[i])) otDiff++;
  }
}
console.log(JSON.stringify({ outlineTrimDiffering: otDiff, poseVoxelsDiffering: poseDiff }));
console.log(JSON.stringify({ identityCheck: { images: compared, differing, diffPx, trimDiffering: trimDiff } }));

// ---------------------------------------------------------------- timing
function median(xs: number[]): number { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; }
const sample = ['idle/0', 'run/2', 'atk1/1', 'atk5/2', 'slam/1', 'death/2'].map((n) => refPose(rig, poses.find((q) => q.name === n)!.p).vox);
function bench(label: string, fn: (v: Vox, ang: number) => void, rounds = 40): number {
  for (let w = 0; w < 5; w++) for (const v of sample) for (let d = 0; d < DIRS; d++) fn(v, (d / DIRS) * Math.PI * 2);
  const per: number[] = [];
  for (let r = 0; r < rounds; r++) {
    const t0 = performance.now();
    for (const v of sample) for (let d = 0; d < DIRS; d++) fn(v, (d / DIRS) * Math.PI * 2);
    per.push((performance.now() - t0) / (sample.length * DIRS));
  }
  const m = median(per);
  console.log(`${label}: ${m.toFixed(4)} ms per direction (median of ${rounds} rounds x ${sample.length * DIRS} renders)`);
  return m;
}
const before = bench('original renderStack + trim(1)', (v, a) => { refRender(v, a, opts).img.trim(1); });
const beforeNoTrim = bench('original renderStack (no trim)', (v, a) => { refRender(v, a, opts); });
const after = bench('renderStackFast (same untrimmed output)', (v, a) => { renderStackFast(v, a, opts); });
const cols = sample.map((v) => columnsOf(v));
const afterTrim = bench('renderStackTrimmed (scan columns each call)', (v, a) => { renderStackTrimmed(v, a, opts); });
const afterTrimCols = bench('renderStackTrimmed (columns from pose)', (v, a) => { renderStackTrimmed(v, a, { ...opts, cols: cols[sample.indexOf(v)] }); });
console.log(JSON.stringify({ renderMs: { before, beforeNoTrim, after, afterTrim, afterTrimCols, speedupTrimmed: before / afterTrimCols } }));

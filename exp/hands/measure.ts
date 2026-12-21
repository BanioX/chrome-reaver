/**
 * Versuch Teil 2.1 (wird vor dem Zusammenfuehren entfernt): was kosten gespiegelte Bildsaetze und eine Pose mit
 * zwei Fernkampfwaffen an Backzeit und Atlas-Seiten? Node, dieser Rechner. Aufruf: npx tsx exp/hands/measure.ts
 */
import { writeFileSync } from 'node:fs';
import { bakeSet, type SetId } from '../../src/art/bake';
import { SAMPLE_LOOKS, STARTER_LOOK } from '../../src/art/looks';
import { RANGED_SETS, MELEE_SETS, expand } from '../../src/art/anims';
import { poseInto } from '../../src/art/figure';
import { upperRig } from '../../src/art/rig';
import { renderStackTrimmed } from '../../src/art/raster';
import { withRes } from '../../src/art/hires';
import { NULL_RES } from '../../src/art/nullres';
import { Vox } from '../../src/art/voxel';
import { encodePng } from '../../scripts/png';

const now = () => performance.now();
const f1 = (v: number) => v.toFixed(1);
const mib = (s: ReturnType<typeof bakeSet>) => s.pages.reduce((a, p) => a + p.w * p.h * 4, 0) / 1048576;
function cost(look: typeof STARTER_LOOK, set: SetId, reps = 2) {
  bakeSet(look, set); // JIT
  let best = 1e9, r = bakeSet(look, set);
  for (let i = 0; i < reps; i++) { const t = now(); r = bakeSet(look, set); best = Math.min(best, now() - t); }
  return { ms: best, pages: r.pages.length, mib: mib(r), frames: Object.keys(r.frames).length };
}
const line = (n: string, c: ReturnType<typeof cost>) => console.log(`  ${n.padEnd(16)} ${f1(c.ms).padStart(7)} ms  ${c.frames} Bilder  ${c.pages} Seiten  ${c.mib.toFixed(1)} MiB`);

console.log('1) Haltungssaetze heute (Null in D2, bester von 2 warmen Laeufen)');
const base: Record<string, ReturnType<typeof cost>> = {};
for (const [look, sets] of [[STARTER_LOOK, ['melee:1h', 'melee:1h+', 'ranged:gun1h', 'ranged:gun1h+']], [SAMPLE_LOOKS.ferrox, ['melee:2h', 'melee:2h+', 'ranged:armgun', 'ranged:armgun+']]] as const) {
  for (const s of sets) { base[s] = cost(look, s as SetId); line(s, base[s]); }
}

// 2) Spiegeln beim Backen: Voxel nach dem Posieren an der Mittelebene spiegeln, dann wie immer rastern (Licht fest)
const mirT = new Map<string, Vox>();
function mirror(v: Vox, cols: { list: Int32Array; n: number; zmin: Int16Array; zmax: Int16Array }): Vox {
  const key = `${v.w}x${v.d}x${v.h}`;
  let o = mirT.get(key); if (!o) { o = new Vox(v.w, v.d, v.h); mirT.set(key, o); } else o.data.fill(0);
  const W = v.w, WD = v.w * v.d;
  for (let i = 0; i < cols.n; i++) {
    const c = cols.list[i], x = c % W, m = c - x + (W - 1 - x);
    for (let z = cols.zmin[c]; z <= cols.zmax[c]; z++) o.data[m + z * WD] = v.data[c + z * WD];
  }
  return o;
}
console.log('2) Rastern eines Hiebs (blade atk1, 16 Richtungen): normal gegen gespiegelt');
const pngs: { img: { w: number; h: number; px: Uint32Array } }[] = [];
withRes(NULL_RES, () => {
  const rig = upperRig(STARTER_LOOK);
  const poses = expand(MELEE_SETS['1h'].atk1);
  let tN = 0, tM = 0, tF = 0;
  for (let rep = 0; rep < 3; rep++) for (const ps of poses) {
    const posed = poseInto(rig, ps);
    for (let d = 0; d < 16; d++) {
      const a = (d / 16) * Math.PI * 2;
      let t = now(); const n = renderStackTrimmed(posed.vox, a, { ao: 0.3, wantDepth: true }, 2); tN += now() - t;
      t = now(); const mv = mirror(posed.vox, posed.cols); tF += now() - t;
      t = now(); const m = renderStackTrimmed(mv, a, { ao: 0.3, wantDepth: true }, 2); tM += now() - t;
      if (rep === 0 && d === 4 && pngs.length < 2) { pngs.push({ img: n.img }, { img: m.img }); }
    }
  }
  console.log(`  normal ${f1(tN / 3)} ms, gespiegelt ${f1(tM / 3)} ms + Spiegeln ${f1(tF / 3)} ms (je Hieb, ${poses.length} Posen x 16)`);
});
if (pngs.length === 2) {
  const [a, b] = pngs.map((p) => p.img), W = a.w + b.w + 8, H = Math.max(a.h, b.h);
  const out = new Uint8Array(W * H * 4);
  const blit = (im: typeof a, ox: number) => { for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) for (let k = 0; k < 4; k++) out[(y * W + x + ox) * 4 + k] = new Uint8Array(im.px.buffer)[(y * im.w + x) * 4 + k]; };
  blit(a, 0); blit(b, a.w + 8);
  writeFileSync('exp/hands/hieb-links-rechts.png', encodePng(W, H, out));
}

// 3) Pose mit zwei Fernkampfwaffen: der rechte Arm zielt wie der linke (gespiegelt), sonst wie gun1h
console.log('3) Pose mit zwei Fernkampfwaffen (rechter Arm zielt mit)');
const G = RANGED_SETS.gun1h as Record<string, { keys: { j: Record<string, [number, number, number]> }[] }>;
const saved = JSON.stringify(G);
for (const d of Object.values(G)) for (const k of d.keys) if (k.j.armL) { const [x, y, z] = k.j.armL; k.j.armR = [x, y, -z]; k.j.melee = [0, 0, 0]; }
const dual = { look: { ...STARTER_LOOK, melee: STARTER_LOOK.ranged }, core: cost(STARTER_LOOK, 'ranged:gun1h'), act: cost(STARTER_LOOK, 'ranged:gun1h+') };
line('dual (core)', dual.core); line('dual (+)', dual.act);
Object.assign(G, JSON.parse(saved));

const sum = (ks: string[]) => ks.reduce((a, k) => ({ ms: a.ms + base[k].ms, pages: a.pages + base[k].pages, mib: a.mib + base[k].mib }), { ms: 0, pages: 0, mib: 0 });
const now1 = sum(['melee:1h', 'melee:1h+', 'ranged:gun1h', 'ranged:gun1h+']);
console.log(`Summe heute (Klinge + Pulsgewehr, 4 Haltungssaetze): ${f1(now1.ms)} ms, ${now1.pages} Seiten, ${now1.mib.toFixed(1)} MiB`);

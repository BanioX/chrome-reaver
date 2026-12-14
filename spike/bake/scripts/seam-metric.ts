/**
 * Seam metric: split composition (back, lower, front glued at the waist) vs. a single full-body render of the same
 * pose and direction (one z-buffer). Counts differing opaque pixels. Also renders a side-by-side sheet.
 */
import { writeFileSync } from 'node:fs';
import { encodePng } from './png';
import { Img, rgba } from '../src/art/voxel';
import { poseInto, type FigRig } from '../src/art/figure';
import { lowerRig, upperRig } from '../src/art/skeleton';
import { renderLower, renderUpper, compose, blit, upperDef, INK } from '../src/art/split';
import { renderStackTrimmed } from '../src/art/raster';
import { LOWER_ANIMS, expand } from '../src/art/anims';
import { SAMPLE_LOOKS } from '../src/art/looks';
import type { BodyLook } from '../src/art/look';

function fullRig(l: BodyLook, ua: string): FigRig {
  const lo = lowerRig(l), up = upperRig(l, upperDef(l, ua));
  const parts = [...lo.parts, ...up.parts.filter((p) => p.name !== 'hips').map((p) => (p.name === 'torso' ? { ...p, parent: 'pelvis', socket: 'waist' } : p))];
  const W = up.size[0];
  return { parts, size: [W, W, up.size[2]], root: [W / 2, W / 2, lo.root[2]] };
}

const cases: [string, string, string][] = [['ferrox', 'idle', 'idle'], ['nivex', 'idle', 'idle'], ['nivex', 'stance', 'atk1'], ['ferrox', 'stance', 'atk1'], ['mixB', 'run', 'aim']];
const sheet = new Img(16 * 64, cases.length * 2 * 72);
sheet.px.fill(rgba(0x1b1e25));
let totalOpaque = 0, totalDiff = 0, backFrames = 0, frames = 0;
cases.forEach(([lk, la, ua], ci) => {
  const l = SAMPLE_LOOKS[lk];
  const lp = expand(LOWER_ANIMS[la])[0], up = expand(upperDef(l, ua))[0];
  const merged = { j: { ...lp.j, ...up.j }, lift: lp.lift, lean: lp.lean };
  const fr = fullRig(l, ua);
  const lo = lowerRig(l), ur = upperRig(l, upperDef(l, ua));
  let caseDiff = 0, caseOpaque = 0;
  for (let d = 0; d < 16; d++) {
    const ang = (d / 16) * Math.PI * 2;
    const L = renderLower(lo, poseInto(lo, lp), d);
    const upv = { j: up.j, lift: 0, lean: lp.lean }; // same body lean so both renders show the same pose
    const U = renderUpper(ur, poseInto(ur, upv), d);
    if (U.back) backFrames++;
    frames++;
    const a = new Img(64, 72), b = new Img(64, 72);
    compose(a, 32, 60, L, U);
    const posed = poseInto(fr, merged);
    const r = renderStackTrimmed(posed.vox, ang, { outline: INK, ao: 0.3, cols: posed.cols });
    blit(b, { img: r.img, anchorX: r.ax, anchorY: r.ay }, 32, 60);
    for (let i = 0; i < a.px.length; i++) {
      if ((a.px[i] | b.px[i]) >>> 24) caseOpaque++;
      if (a.px[i] !== b.px[i]) caseDiff++;
    }
    for (const [img, row] of [[a, 0], [b, 1]] as const) for (let y = 0; y < 72; y++) for (let x = 0; x < 64; x++) if (img.px[y * 64 + x] >>> 24) sheet.px[(ci * 144 + row * 72 + y) * sheet.w + d * 64 + x] = img.px[y * 64 + x];
  }
  totalOpaque += caseOpaque; totalDiff += caseDiff;
  console.log(`${lk} ${la}+${ua}: ${((caseDiff / caseOpaque) * 100).toFixed(1)} % of figure pixels differ from the single full-body render`);
});
console.log(JSON.stringify({ seamDiffPct: +((totalDiff / totalOpaque) * 100).toFixed(1), framesWithBackLayer: backFrames, frames }));
const s = 3, out = new Img(sheet.w * s, sheet.h * s);
for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) out.px[y * out.w + x] = sheet.px[((y / s) | 0) * sheet.w + ((x / s) | 0)];
writeFileSync(new URL('../out/e_split_vs_full.png', import.meta.url).pathname, encodePng(out.w, out.h, new Uint8Array(out.px.buffer)));

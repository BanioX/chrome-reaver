/**
 * Baut den Bild-Atlas aus Code: Figuren (gestellte Voxel, 16/8 Richtungen), Sprite-Stacks (16/32 Winkel),
 * Effekt-Texturen. Ausgabe: public/assets/gen/atlas<N>.png + .json (Phaser JSONHash) und meta.json.
 * Wird übersprungen, wenn sich die Quellen nicht geändert haben.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodePng, encodeWebp } from './png';
import { Canvas2, Img, lerpPose, pose, projectPoint, type Pose, type V3 } from '../src/art/voxel';
import { renderStack } from '../src/art/raster';
import { HUMAN_ANIMS, ENEMY_ANIMS } from '../src/art/humanoid';
import { FIGURES, STACKS } from '../src/art/models';
import { P } from '../src/art/palette';
import { bakeSet, setsFor } from '../src/art/bake';
import { lookKey } from '../src/art/look';
import { STARTER_LOOK } from '../src/art/looks';
import { bakeCast, packCast, usedHeight, groupMiB, CAST_MIB } from '../src/art/cast';

const OUT = 'public/assets/gen';
const PAGE = 2048;

// ---------------------------------------------------------------- Cache
const srcFiles = ['scripts/build-art.ts', ...(readdirSync('src/art', { recursive: true }) as string[]).map((f) => join('src/art', f)).filter((f) => /\.ts$/.test(f)).sort()];
const hash = createHash('sha1');
for (const f of srcFiles) hash.update(readFileSync(f));
const sig = hash.digest('hex');
if (!process.argv.includes('--force') && existsSync(join(OUT, 'meta.json'))) {
  try { if (JSON.parse(readFileSync(join(OUT, 'meta.json'), 'utf8')).sig === sig) { console.log('Atlas aktuell.'); process.exit(0); } } catch { /* neu bauen */ }
}
mkdirSync(OUT, { recursive: true });
const t0 = Date.now();

interface Entry { name: string; img: Img; ax: number; ay: number; pts?: number[]; page?: number; x?: number; y?: number; }
const entries: Entry[] = [];
/** pts: Punktpaare im ungetrimmten Bild; gespeichert relativ zum Ankerpunkt (Boden-Mitte) */
const add = (name: string, img: Img, ax: number, ay: number, pts?: number[]): void => {
  const t = img.trim(1);
  entries.push({ name, img: t.img, ax: ax - t.ox, ay: ay - t.oy, pts: pts?.map((v, i) => (i >= 10 ? v : i % 2 === 0 ? v - ax : v - ay)) });
};

// ---------------------------------------------------------------- Figuren
const SUB: Record<string, number> = { atk1: 2, atk2: 2, atk3: 2, atk4: 2, atk5: 2, heavy: 2, launch: 1, air: 1, slam: 1, death: 1, finisher: 2, idle: 2, heavyCharge: 1, atk: 1 };
function expand(name: string, keys: Pose[]): Pose[] {
  const sub = SUB[name] ?? 0;
  if (keys.length < 2 || sub === 0) return keys;
  const out: Pose[] = [];
  for (let i = 0; i < keys.length - 1; i++) for (let s = 0; s <= sub; s++) if (s < sub || i === keys.length - 2) out.push(lerpPose(keys[i], keys[i + 1], s / sub));
  if (name === 'idle') return [...out, ...out.slice(1, -1).reverse()];
  return out;
}
const anims: Record<string, Record<string, number>> = {};
const ptsNames = ['hand', 'guard', 'tip', 'visor', 'top'];
for (const [id, fig] of Object.entries(FIGURES)) {
  const rig = fig.rig();
  const dirs = id === 'hero' ? 16 : 8;
  const set = fig.anims === 'hero' ? HUMAN_ANIMS : ENEMY_ANIMS;
  anims[id] = {};
  for (const [an, keys] of Object.entries(set)) {
    const frames = expand(an, keys);
    anims[id][an] = frames.length;
    frames.forEach((p, fi) => {
      const { vox, points } = pose(rig, p);
      for (let d = 0; d < dirs; d++) {
        const ang = (d / dirs) * Math.PI * 2;
        const r = renderStack(vox, ang, { outline: P.ink, ao: 0.3 });
        const pts: number[] = [];
        for (const pn of ptsNames) {
          const pt = (points[pn] ?? [rig.root[0], rig.root[1], rig.root[2]]) as V3;
          const [x, y] = projectPoint(vox, ang, pt, r);
          pts.push(x, y);
        }
        // Klinge hinter dem Körper? Tiefe (gedrehtes y) des Klingenmittelpunkts gegen die Körpermitte
        const g = points.guard ?? rig.root, tp = points.tip ?? rig.root;
        const mx = (g[0] + tp[0]) / 2 - vox.w / 2, my = (g[1] + tp[1]) / 2 - vox.d / 2;
        const depth = mx * Math.sin(ang) + my * Math.cos(ang);
        pts.push(depth < -1.5 ? 1 : 0, 0);
        add(`${id}/${an}/${fi}/${d}`, r.img, r.ax, r.ay, pts);
      }
    });
  }
}

// ---------------------------------------------------------------- Stacks
const stackAngles: Record<string, number> = {};
const stackSize: Record<string, [number, number, number]> = {};
const allStacks = { ...STACKS };
for (const [id, m] of Object.entries(allStacks)) {
  const vox = m.build();
  stackAngles[id] = m.angles;
  stackSize[id] = [vox.w, vox.d, vox.h];
  for (let i = 0; i < m.angles; i++) {
    const r = renderStack(vox, (i / m.angles) * Math.PI * 2, { outline: m.outline ? P.ink : 0, ao: 0.4 });
    add(`s/${id}/${i}`, r.img, r.ax, r.ay);
  }
}

// ---------------------------------------------------------------- Effekte
function fx(name: string, w: number, h: number, draw: (c: Canvas2) => void): void {
  const c = new Canvas2(w, h);
  draw(c);
  entries.push({ name: 'fx/' + name, img: c, ax: w / 2, ay: h / 2 });
}
fx('glow', 64, 64, (c) => c.glowDisc(32, 32, 31, 0xffffff, 255, 2.2));
fx('glowS', 16, 16, (c) => c.glowDisc(8, 8, 7.5, 0xffffff, 255, 1.6));
fx('light', 128, 128, (c) => c.glowDisc(64, 64, 63, 0xffffff, 200, 1.4));
fx('dot', 2, 2, (c) => c.fill(0, 0, 2, 2, 0xffffff));
fx('px', 1, 1, (c) => c.fill(0, 0, 1, 1, 0xffffff));
fx('spark', 8, 2, (c) => { c.fill(0, 0, 8, 2, 0xffffff, 120); c.fill(2, 0, 6, 2, 0xffffff); });
fx('ring', 64, 64, (c) => { c.ring(32, 32, 30, 2, 0xffffff); c.ring(32, 32, 28, 2, 0xffffff, 110); });
fx('ringS', 24, 24, (c) => c.ring(12, 12, 11, 1.5, 0xffffff));
fx('shadow', 32, 16, (c) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) { const d = ((x - 15.5) / 16) ** 2 + ((y - 7.5) / 8) ** 2; if (d < 1) c.blend(x, y, 0x000000, Math.round(150 * (1 - d * d))); } });
fx('shard', 4, 4, (c) => { c.fill(0, 0, 3, 3, 0xffffff); c.fill(1, 1, 3, 3, 0xffffff, 160); });
fx('beam', 16, 4, (c) => { c.fill(0, 0, 16, 4, 0xffffff, 90); c.fill(0, 1, 16, 2, 0xffffff); });
fx('hex', 12, 12, (c) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, b = ((i + 1) / 6) * Math.PI * 2; c.lineTo(6 + Math.cos(a) * 5, 6 + Math.sin(a) * 5, 6 + Math.cos(b) * 5, 6 + Math.sin(b) * 5, 0xffffff); } });
fx('arrow', 8, 8, (c) => { c.lineTo(1, 1, 6, 4, 0xffffff); c.lineTo(6, 4, 1, 7, 0xffffff); });

// ---------------------------------------------------------------- Start-Aussehen (Laufzeit-Atlas, vorab gebacken)
// Dasselbe Format wie die Laufzeit-Saetze (src/art/bake.ts): je Satz eigene Seiten bis 1024 px, look.json mit den
// Bildtabellen. Der Renderer laedt die Seiten als Texturen textureKey(setKey, i) und meldet sie mit atlas.adopt() an.
{
  const t1 = Date.now();
  const sets = setsFor(STARTER_LOOK).map((id) => bakeSet(STARTER_LOOK, id));
  for (const f of readdirSync(OUT)) if (/^look\d+\.(png|webp)$/.test(f)) unlinkSync(join(OUT, f));
  let n = 0;
  const metas: unknown[] = [];
  for (const s of sets) {
    const files: string[] = [];
    for (let i = 0; i < s.pixels.length; i++) {
      const f = `look${n++}.webp`;
      writeFileSync(join(OUT, f), await encodeWebp(s.pages[i].w, s.pages[i].h, new Uint8Array(s.pixels[i].buffer)));
      files.push(f);
    }
    metas.push({ key: s.key, set: s.set, kind: s.kind, dirs: s.dirs, anims: s.anims, frames: s.frames, pages: s.pages, res: s.res, files });
  }
  writeFileSync(join(OUT, 'look.json'), JSON.stringify({ sig, key: lookKey(STARTER_LOOK), look: STARTER_LOOK, sets: metas }));
  console.log(`Start-Aussehen: ${sets.length} Saetze, ${n} Seiten in ${((Date.now() - t1) / 1000).toFixed(2)} s`);
}

// ---------------------------------------------------------------- Besetzung (KILN-Einheiten, Boss, Gegenstaende, Halle)
// Eigener Multi-Atlas "cast" (cast<N>.png + cast.json, Phaser JSONHash) und das Manifest castmeta.json
// (Namen, Varianten, Masken, Bilddaten). Jede Gruppe bleibt im Speicherrahmen CAST_MIB (Teil 1.3, E-073).
{
  const t1 = Date.now();
  const { entries: ce, manifest } = bakeCast();
  const packed = packCast(ce);
  for (const g of ['enemy', 'boss', 'item', 'prop'] as const) {
    const m = groupMiB(packed, g);
    if (m > CAST_MIB[g]) throw new Error(`Besetzung, Gruppe ${g}: ${m.toFixed(1)} MiB (hoechstens ${CAST_MIB[g]} MiB)`);
  }
  for (const f of readdirSync(OUT)) if (/^cast\d+\.(png|webp)$/.test(f)) unlinkSync(join(OUT, f));
  const tex: { image: string; format: string; size: { w: number; h: number }; scale: number; frames: unknown[] }[] = [];
  for (let pi = 0; pi < packed.pages.length; pi++) {
    const pg = packed.pages[pi];
    const hh = usedHeight(packed, pi);
    writeFileSync(join(OUT, `cast${pi}.webp`), await encodeWebp(pg.w, hh, new Uint8Array(pg.px.buffer, 0, pg.w * hh * 4)));
    const frames = Object.entries(packed.frames).filter(([, f]) => f.p === pi).map(([name, f]) => ({
      filename: name, frame: { x: f.x, y: f.y, w: f.w, h: f.h }, rotated: false, trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: f.w, h: f.h }, sourceSize: { w: f.w, h: f.h }, pivot: { x: f.ax / f.w, y: f.ay / f.h },
    }));
    tex.push({ image: `cast${pi}.webp`, format: 'RGBA8888', size: { w: pg.w, h: hh }, scale: 1, frames });
  }
  writeFileSync(join(OUT, 'cast.json'), JSON.stringify({ textures: tex, meta: { app: 'chrome-reaver build-art cast' } }));
  writeFileSync(join(OUT, 'castmeta.json'), JSON.stringify({ sig, ...manifest, pages: tex.map((t) => t.size), groupPages: packed.groupPages }));
  console.log(`Besetzung: ${ce.length} Bilder auf ${packed.pages.length} Seiten (Gegner ${packed.groupPages.enemy.length}, ${groupMiB(packed, 'enemy').toFixed(1)} MiB; Boss ${packed.groupPages.boss.length}, ${groupMiB(packed, 'boss').toFixed(1)} MiB) in ${((Date.now() - t1) / 1000).toFixed(2)} s`);
}

// ---------------------------------------------------------------- Packen (Regal-Verfahren)
entries.sort((a, b) => b.img.h - a.img.h || b.img.w - a.img.w);
const pages: Img[] = [];
let page = -1, cx = 0, cy = 0, rowH = 0;
const newPage = (): void => { pages.push(new Img(PAGE, PAGE)); page++; cx = 0; cy = 0; rowH = 0; };
newPage();
for (const e of entries) {
  const w = e.img.w + 1, h = e.img.h + 1;
  if (cx + w > PAGE) { cx = 0; cy += rowH; rowH = 0; }
  if (cy + h > PAGE) newPage();
  e.page = page; e.x = cx; e.y = cy;
  const pg = pages[page];
  for (let y = 0; y < e.img.h; y++) pg.px.set(e.img.px.subarray(y * e.img.w, (y + 1) * e.img.w), (cy + y) * PAGE + cx);
  cx += w; rowH = Math.max(rowH, h);
}
// Seiten auf genutzte Höhe kürzen (Zweierpotenz); ein Multi-Atlas für Phaser (ein Schlüssel, mehrere Bilder)
const metaFrames: Record<string, number[]> = {};
const textures: unknown[] = [];
pages.forEach((pg, pi) => {
  let used = 0;
  for (const e of entries) if (e.page === pi) used = Math.max(used, e.y! + e.img.h + 1);
  let hh = 64; while (hh < used) hh *= 2;
  const out = new Uint8Array(PAGE * hh * 4);
  out.set(new Uint8Array(pg.px.buffer, 0, PAGE * hh * 4));
  writeFileSync(join(OUT, `atlas${pi}.png`), encodePng(PAGE, hh, out));
  const frames: unknown[] = [];
  for (const e of entries) if (e.page === pi) {
    frames.push({ filename: e.name, frame: { x: e.x, y: e.y, w: e.img.w, h: e.img.h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: e.img.w, h: e.img.h }, sourceSize: { w: e.img.w, h: e.img.h }, pivot: { x: e.ax / e.img.w, y: e.ay / e.img.h } });
    if (e.pts) metaFrames[e.name] = e.pts.map((v) => Math.round(v * 10) / 10);
  }
  textures.push({ image: `atlas${pi}.png`, format: 'RGBA8888', size: { w: PAGE, h: hh }, scale: 1, frames });
});
writeFileSync(join(OUT, 'atlas.json'), JSON.stringify({ textures, meta: { app: 'chrome-reaver build-art' } }));
writeFileSync(join(OUT, 'meta.json'), JSON.stringify({ sig, pages: pages.length, anims, stackAngles, stackSize, pts: metaFrames }));
console.log(`Atlas: ${entries.length} Bilder auf ${pages.length} Seiten in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

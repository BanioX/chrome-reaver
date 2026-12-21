/**
 * Bildprobe (Teil 1.1, docs/plan/ZIEL-AUSSEHEN.md): Fassungen A bis D nebeneinander, im echten Massstab des Spiels,
 * weich gefiltert (wie die GPU ohne Mipmaps), auf dem Boden der Halle, daneben der Ausschnitt aus der Vorlage.
 * Usage: npm run art:probe [-- outDir]   (Standard media/art)
 * Ausgabe: probe_844x390.png (Handy quer 844x390 css px, doppelte Pixeldichte: 1688x780) und probe_1280x720.png.
 * Zeilen: Fassungen A bis D, dazu D2 (D bei zweifacher Aufloesung, die Empfehlung, E-071), unten die Vorlage.
 * Nichts davon ist im Spiel: alles Neue ist Option (src/art/hires.ts, src/art/parts/round.ts).
 */
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodePng } from './png';
import { Img, rgba, type Pose } from '../src/art/voxel';
import { setArtRes, ART_RES } from '../src/art/hires';
import { bakeSet, gripsOf, probeRender, weaponRig, poseWeapon, weaponShot, INK, type BakedSet, type SetId } from '../src/art/bake';
import { composeSplit, type FigureSets } from '../src/art/compose';
import { STARTER_LOOK, makerLook } from '../src/art/looks';
import { meleeClass, rangedClass, type BodyLook } from '../src/art/look';
import { HUMANOIDS, variantRig } from '../src/art/cast/enemies';
import { enemyPoses } from '../src/art/cast/enemy-anims';
import { poseInto } from '../src/art/figure';
import { renderStackTrimmed } from '../src/art/raster';
import { weaponPieceOf } from '../src/art/parts/registry';
import { bakeProps } from '../src/art/cast/props';
import { floorCurve, lookOf } from '../src/render/theme';
import { FASSUNGEN, type FassungId } from './art-probe-def';

/** Randlicht des Spielers wie RIM in src/render/rim.ts (dort mit Phaser, darum hier abgeschrieben) */
const RIM = { own: 0x7ff4ff, ownAlpha: 0.85, ownOff: 0.75 } as const;

const OUT = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'media/art';
mkdirSync(OUT, { recursive: true });

/** Null in drei Bauten und der Schlitzer in Eisen und Keramik (ZIEL-AUSSEHEN, Die Bildprobe). */
const NULL_START: BodyLook = STARTER_LOOK;
const NULL_IRON = makerLook('ferrox', 'blade', 'pulse');
const NULL_CERAMIC = makerLook('nivex', 'blade', 'pulse');

// ------------------------------------------------------------------------------------------- figures (hi-res)
interface Fig { img: Img; ax: number; ay: number; }

function setsOf(look: BodyLook, stance: 'melee' | 'ranged', cache: Map<string, BakedSet>): FigureSets {
  const get = (s: SetId): BakedSet => { let b = cache.get(look === NULL_START ? 'S' + s : look === NULL_IRON ? 'I' + s : 'C' + s); if (!b) { b = bakeSet(look, s); cache.set(look === NULL_START ? 'S' + s : look === NULL_IRON ? 'I' + s : 'C' + s, b); } return b; };
  return {
    lower: get('lower'),
    upper: get((stance === 'melee' ? `melee:${meleeClass(look.melee)}` : `ranged:${rangedClass(look.ranged)}`) as SetId),
    melee: get('wpn:melee'), ranged: get('wpn:ranged'),
  };
}

function nullFig(look: BodyLook, stance: 'melee' | 'ranged', lower: string, upper: string, cache: Map<string, BakedSet>): Fig {
  const K = ART_RES.k, S = 160 * K;
  const img = new Img(S, S);
  composeSplit(img, S / 2, S * 0.7, setsOf(look, stance, cache), lower, upper);
  const t = img.trim(1);
  return { img: t.img, ax: S / 2 - t.ox, ay: S * 0.7 - t.oy };
}

function slasherFig(maker: string, dir8: number): Fig {
  const kind = HUMANOIDS.slasher;
  const v = kind.variants.find((x) => x.maker === maker && x.weapon === 'blade')!;
  const { rig } = variantRig(kind, v, 0);
  const pose: Pose = enemyPoses('1h').idle[0];
  const posed = poseInto(rig, pose);
  const ang = (dir8 / 8) * Math.PI * 2;
  const probe = ART_RES.k > 1 || ART_RES.stack.soft;
  const body = probe ? probeRender(posed.vox, ang, posed.cols, 0.3) : (() => { const r = renderStackTrimmed(posed.vox, ang, { outline: INK, ao: 0.3, cols: posed.cols }); return { img: r.img, ax: r.ax, ay: r.ay }; })();
  const g = gripsOf(rig, posed, ang).slice(0, 5);
  const wr = weaponRig(weaponPieceOf({ model: 'blade', maker, rarity: 'normal' }, true));
  const w = weaponShot(wr, poseWeapon(wr, g[3]), g[2]);
  const K = ART_RES.k, S = 160 * K;
  const img = new Img(S, S);
  const X = S / 2, Y = S * 0.7;
  const stamp = (src: Img, ax: number, ay: number): void => {
    const ox = Math.round(X - ax), oy = Math.round(Y - ay);
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = src.px[y * src.w + x]; if (c >>> 24) img.set(ox + x, oy + y, c); }
  };
  if (g[4]) stamp(w.img, w.ax - g[0], w.ay - g[1]);
  stamp(body.img, body.ax, body.ay);
  if (!g[4]) stamp(w.img, w.ax - g[0], w.ay - g[1]);
  const t = img.trim(1);
  return { img: t.img, ax: X - t.ox, ay: Y - t.oy };
}

// ------------------------------------------------------------------------------------------- scene (float RGB)
class Scene {
  readonly c: Float32Array;
  constructor(readonly w: number, readonly h: number) { this.c = new Float32Array(w * h * 3); }
  /** source-over of a premultiplied colour */
  over(x: number, y: number, r: number, g: number, b: number, a: number): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const i = (y * this.w + x) * 3, k = 1 - a;
    this.c[i] = r + this.c[i] * k; this.c[i + 1] = g + this.c[i + 1] * k; this.c[i + 2] = b + this.c[i + 2] * k;
  }
  /**
   * Draw an image (anchor ax, ay) at screen (sx, sy) with scale `sc`, bilinear like the GPU with linear filtering
   * (smoothPixelArt, no mipmaps). `tint`: flat colour fill (rim light), `alpha`: extra opacity.
   */
  draw(src: Img, ax: number, ay: number, sx: number, sy: number, sc: number, tint?: number, alpha = 1): void {
    const x0 = Math.floor(sx - ax * sc) - 1, y0 = Math.floor(sy - ay * sc) - 1;
    const x1 = Math.ceil(sx + (src.w - ax) * sc) + 1, y1 = Math.ceil(sy + (src.h - ay) * sc) + 1;
    const tr = tint !== undefined ? ((tint >> 16) & 255) / 255 : 0, tg = tint !== undefined ? ((tint >> 8) & 255) / 255 : 0, tb = tint !== undefined ? (tint & 255) / 255 : 0;
    const tex = (x: number, y: number): [number, number, number, number] => {
      if (x < 0 || y < 0 || x >= src.w || y >= src.h) return [0, 0, 0, 0];
      const c = src.px[y * src.w + x], a = (c >>> 24) / 255;
      if (tint !== undefined) return [tr * a, tg * a, tb * a, a];
      return [((c & 255) / 255) * a, (((c >>> 8) & 255) / 255) * a, (((c >>> 16) & 255) / 255) * a, a];
    };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = (x + 0.5 - sx) / sc + ax - 0.5, v = (y + 0.5 - sy) / sc + ay - 0.5;
      const iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv;
      const a = tex(iu, iv), b = tex(iu + 1, iv), c = tex(iu, iv + 1), d = tex(iu + 1, iv + 1);
      const m = (k: number) => ((a[k] * (1 - fu) + b[k] * fu) * (1 - fv) + (c[k] * (1 - fu) + d[k] * fu) * fv) * alpha;
      const A = m(3);
      if (A > 0.001) this.over(x, y, m(0), m(1), m(2), A);
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, a: number): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
      if (d < 1) this.over(x, y, 0, 0, 0, a * (1 - d * d));
    }
  }
  png(): Buffer {
    const out = new Uint8Array(this.w * this.h * 4);
    for (let i = 0; i < this.w * this.h; i++) {
      out[i * 4] = Math.round(Math.min(1, this.c[i * 3]) * 255); out[i * 4 + 1] = Math.round(Math.min(1, this.c[i * 3 + 1]) * 255);
      out[i * 4 + 2] = Math.round(Math.min(1, this.c[i * 3 + 2]) * 255); out[i * 4 + 3] = 255;
    }
    return encodePng(this.w, this.h, out);
  }
}

/** grob das Umgebungslicht der Fabrik (amb 0xb4aea4 in src/render/theme.ts) auf dem Boden */
const AMB = 0.8;

/** The hall floor: cast floor tiles (plate, grate), lifted with the factory floor curve, 1 tile px = 1 world px. */
function floorTiles(): Img[] {
  const tiles: Img[] = [];
  bakeProps((f) => { if (f.name === 'p/floor/plate/0' || f.name === 'p/floor/plate/1') tiles.push(f.img); });
  const look = lookOf('factory').floor, lut = floorCurve(look), s = look.sat;
  for (const t of tiles) for (let i = 0; i < t.px.length; i++) {
    const c = t.px[i]; if (!(c >>> 24)) continue;
    const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255, l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (l < 0.5) continue;
    const k = lut[Math.round(l)] / l;
    const f = (v: number) => Math.max(0, Math.min(255, Math.round((l + (v - l) * s) * k * AMB)));
    t.px[i] = rgba((f(r) << 16) | (f(g) << 8) | f(b));
  }
  return tiles;
}

// ------------------------------------------------------------------------------------------- the sheet
interface Layout { name: string; w: number; h: number; dpr: number; s: number; }
/** s = screen px per world px: phone 390 css px for 260 world px (x2 pixel density), desktop 720 for 320 */
const LAYOUTS: Layout[] = [
  { name: 'probe_844x390', w: 844, h: 390, dpr: 2, s: (390 / 260) * 2 },
  { name: 'probe_1280x720', w: 1280, h: 720, dpr: 1, s: 720 / 320 },
];

const COLS = ['Null Start<br>Randlicht an', 'Null Start<br>Randlicht aus', 'Null Eisen<br>Hieb', 'Null Keramik<br>Pistole', 'Schlitzer<br>Eisen', 'Schlitzer<br>Keramik'];
const ROWS: { id: FassungId | 'V'; label: string; note: string }[] = [
  { id: 'A', label: 'A', note: 'heute' },
  { id: 'B', label: 'B', note: '2x, glatt' },
  { id: 'C', label: 'C', note: '3x, glatt' },
  { id: 'D', label: 'D', note: '3x, rund' },
  { id: 'D2', label: 'D2', note: '2x, rund' },
  { id: 'V', label: 'Ziel', note: 'Vorlage' },
];
const DIR = 3; // 16 directions: diagonally down-right
const D8 = [0, 2, 4, 6, 8, 10, 12, 14];

interface RowFigs { cols: Fig[]; sil: Fig[]; }

function figuresOf(id: FassungId): RowFigs {
  setArtRes(FASSUNGEN[id].res);
  const cache = new Map<string, BakedSet>();
  const start = nullFig(NULL_START, 'melee', `idle/0/${DIR}`, `idle/0/${DIR}`, cache);
  const atkN = setsOf(NULL_IRON, 'melee', cache).upper!.anims.atk1;
  const cols = [
    start, start,
    nullFig(NULL_IRON, 'melee', `idle/0/${DIR}`, `atk1/${Math.min(atkN - 1, 3)}/${DIR}`, cache),
    nullFig(NULL_CERAMIC, 'ranged', `idle/0/${DIR}`, `aim/0/${DIR}`, cache),
    slasherFig('ferrox', 3), slasherFig('nivex', 3),
  ];
  const sil = D8.map((d) => nullFig(NULL_START, 'melee', `idle/0/${d}`, `idle/0/${d}`, cache));
  setArtRes({});
  return { cols, sil };
}

async function main(): Promise<void> {
  const tiles = floorTiles();
  const figs = new Map<FassungId, RowFigs>();
  for (const id of ['A', 'B', 'C', 'D', 'D2'] as FassungId[]) { const t = performance.now(); figs.set(id, figuresOf(id)); console.log(`Fassung ${id}: Figuren in ${((performance.now() - t) / 1000).toFixed(1)} s`); }
  const labels: { name: string; w: number; h: number; dpr: number; items: { x: number; y: number; text: string; size: number; bold?: boolean; color?: string }[]; crop: { x: number; y: number; w: number; h: number; sx: number; sy: number; sw: number; sh: number } }[] = [];
  for (const L of LAYOUTS) {
    const W = L.w * L.dpr, H = L.h * L.dpr, s = L.s;
    const sc = new Scene(W, H);
    // floor in world px, scaled like the camera
    const T = tiles[0].w;
    for (let ty = 0; ty * T * s < H; ty++) for (let tx = 0; tx * T * s < W; tx++) sc.draw(tiles[(tx * 3 + ty) % 2], 0, 0, tx * T * s, ty * T * s, s);
    const head = Math.round(H * 0.085), lw = Math.round(W * 0.07);
    const rowH = (H - head) / ROWS.length;
    const colW = (W - lw) * 0.62 / COLS.length;
    const silX = lw + colW * COLS.length, silW = (W - silX) / D8.length;
    const items: (typeof labels)[number]['items'] = [];
    const fs = Math.round(H * 0.024);
    COLS.forEach((t, i) => items.push({ x: lw + colW * (i + 0.5), y: head * 0.5, text: t, size: fs }));
    items.push({ x: silX + (W - silX) / 2, y: head * 0.5, text: 'Null Start in 8 Richtungen<br>als Schatten', size: fs });
    ROWS.forEach((r, ri) => {
      const y0 = head + rowH * ri, base = y0 + rowH * 0.8;
      items.push({ x: lw * 0.5, y: y0 + rowH * 0.42, text: r.label, size: Math.round(fs * 2.1), bold: true });
      items.push({ x: lw * 0.5, y: y0 + rowH * 0.72, text: r.note, size: fs });
      if (r.id === 'V') return;
      const f = figs.get(r.id)!;
      const K = FASSUNGEN[r.id].res.k ?? 1, q = s / K;
      f.cols.forEach((fig, ci) => {
        const cx = lw + colW * (ci + 0.5);
        sc.ellipse(cx, base, 7 * s, 3 * s, 0.45);
        if (ci === 0) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) sc.draw(fig.img, fig.ax, fig.ay, cx + dx * RIM.ownOff * s, base + dy * RIM.ownOff * s, q, RIM.own, RIM.ownAlpha);
        sc.draw(fig.img, fig.ax, fig.ay, cx, base, q);
      });
      f.sil.forEach((fig, i) => sc.draw(fig.img, fig.ax, fig.ay, silX + silW * (i + 0.5), base, q, i % 2 ? 0x8793a0 : 0xc3cdd8, 0.95));
    });
    // separators between the rows
    for (let ri = 1; ri < ROWS.length; ri++) { const y = Math.round(head + rowH * ri); for (let x = 0; x < W; x++) for (let t = 0; t < L.dpr; t++) sc.over(x, y + t, 0.03, 0.03, 0.04, 0.85); }
    for (let y = 0; y < head; y++) for (let x = 0; x < W; x++) sc.over(x, y, 0.02, 0.02, 0.03, 0.8);
    writeFileSync(join(OUT, L.name + '.raw.png'), sc.png());
    // target crop: Null in the template is about 112 px tall (head y 283 to feet y 395 of 756), ours about 36 world px
    const vs = (36 * s) / 112;
    const y0 = head + rowH * (ROWS.length - 1), cw = Math.min(1344, (W - lw) / vs), chh = rowH / vs;
    labels.push({ name: L.name, w: W, h: H, dpr: L.dpr, items, crop: { x: lw, y: y0, w: cw * vs, h: rowH, sx: Math.max(0, 640 - cw / 2), sy: 405 - chh * 0.88, sw: cw, sh: chh } });
  }
  await annotate(labels);
}

/** Labels and the template crop with Chromium (text rendering), then the final PNG. */
async function annotate(sheets: { name: string; w: number; h: number; dpr: number; items: { x: number; y: number; text: string; size: number; bold?: boolean }[]; crop: { x: number; y: number; w: number; h: number; sx: number; sy: number; sw: number; sh: number } }[]): Promise<void> {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const tpl = 'data:image/png;base64,' + readFileSync('docs/plan/ziel-aussehen.png').toString('base64');
    for (const sh of sheets) {
      const raw = 'data:image/png;base64,' + readFileSync(join(OUT, sh.name + '.raw.png')).toString('base64');
      const page = await browser.newPage({ viewport: { width: sh.w, height: sh.h }, deviceScaleFactor: 1 });
      const c = sh.crop, k = c.w / c.sw;
      const txt = sh.items.map((i) => `<div style="position:absolute;left:${i.x}px;top:${i.y}px;transform:translate(-50%,-50%);font:${i.bold ? 700 : 500} ${i.size}px system-ui,sans-serif;color:${i.bold ? '#7ff4ff' : '#d6dde6'};white-space:nowrap;text-align:center;line-height:1.15;text-shadow:0 1px 2px #000">${i.text}</div>`).join('');
      await page.setContent(`<body style="margin:0;background:#000;position:relative;width:${sh.w}px;height:${sh.h}px;overflow:hidden">
        <img src="${raw}" style="position:absolute;left:0;top:0;width:${sh.w}px;height:${sh.h}px">
        <div style="position:absolute;left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;overflow:hidden">
          <img src="${tpl}" style="position:absolute;left:${-c.sx * k}px;top:${-c.sy * k}px;width:${1344 * k}px;height:${756 * k}px">
        </div>${txt}</body>`);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete));
      await page.screenshot({ path: join(OUT, sh.name + '.png') });
      await page.close();
      unlinkSync(join(OUT, sh.name + '.raw.png'));
      console.log('wrote', join(OUT, sh.name + '.png'), sh.w + 'x' + sh.h);
    }
  } finally { await browser.close(); }
}

void main();

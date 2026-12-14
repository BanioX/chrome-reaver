/**
 * Logo, App-Icons, Favicon und Splash aus Code. Zeichen: eine abgerissene Roboter-Klaue aus Chrom (Leitsatz: Was ein
 * Gegner trägt, kannst du haben), dahinter Ofenglut von KILN. Schriftzug CHROME REAVER in Chrom mit Kühlmittel-Kante.
 * Im Banner steht Null (die Spielerfigur aus der Voxel-Pipeline) links.
 * Ausgabe: public/favicon.png, public/icons/*, public/logo.png, build/icon.png, resources/{icon,splash}.png
 * Aufruf: npm run brand
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { encodePng } from './png';
import { Canvas2, Img, mix, pose, unrgba } from '../src/art/voxel';
import { renderStack } from '../src/art/raster';
import { HUMAN_ANIMS, humanRig, NULL_STYLE } from '../src/art/humanoid';
import { P } from '../src/art/palette';

// ------------------------------------------------------------ Pixel-Schrift 5×7 (eigene Glyphen, kantig)
const G: Record<string, string[]> = {
  A: ['01110', '11011', '11011', '11111', '11011', '11011', '11011'], C: ['01111', '11000', '11000', '11000', '11000', '11000', '01111'],
  E: ['11111', '11000', '11000', '11110', '11000', '11000', '11111'], H: ['11011', '11011', '11011', '11111', '11011', '11011', '11011'],
  M: ['10001', '11011', '11111', '10101', '10001', '10001', '10001'], O: ['01110', '11011', '11011', '11011', '11011', '11011', '01110'],
  R: ['11110', '11011', '11011', '11110', '11100', '11010', '11011'], V: ['11011', '11011', '11011', '11011', '11011', '01110', '00100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
const textW = (s: string, sc: number): number => s.length * 6 * sc - sc;
/** Pixel einer Zeile als Maske (true = Schrift), Grösse in Zellen */
function mask(s: string): { w: number; h: number; on: (x: number, y: number) => boolean } {
  const w = s.length * 6 - 1, h = 7;
  return {
    w, h, on: (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      const ch = s[Math.floor(x / 6)], gx = x % 6;
      return gx < 5 && (G[ch] ?? G[' '])[y][gx] === '1';
    },
  };
}
/**
 * Chrom-Schrift: dunkler Umriss, oben helles Chrom, scharfe Horizontlinie in der Mitte, unten Stahl mit Ofen-Reflex,
 * obere Kanten weiss, eine feine Kühlmittel-Linie unter der Horizontlinie.
 */
function chromeText(c: Canvas2, s: string, x: number, y: number, sc: number): void {
  const m = mask(s);
  const H = m.h * sc;
  // Umriss und Schlagschatten
  for (let cy = -1; cy <= m.h; cy++) for (let cx = -1; cx <= m.w; cx++) {
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (m.on(cx + dx, cy + dy)) { near = true; break; }
    if (near && !m.on(cx, cy)) c.fill(x + cx * sc + Math.round(sc * 0.35), y + cy * sc + Math.round(sc * 0.45), sc, sc, P.ink);
  }
  for (let cy = -1; cy <= m.h; cy++) for (let cx = -1; cx <= m.w; cx++) {
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (m.on(cx + dx, cy + dy)) { near = true; break; }
    if (near && !m.on(cx, cy)) c.fill(x + cx * sc, y + cy * sc, sc, sc, P.night0);
  }
  for (let cy = 0; cy < m.h; cy++) for (let cx = 0; cx < m.w; cx++) {
    if (!m.on(cx, cy)) continue;
    for (let py = 0; py < sc; py++) {
      const t = (cy * sc + py) / H; // 0 oben, 1 unten
      let col: number;
      if (t < 0.5) col = mix(P.chromeL, P.chrome, t / 0.5);
      else if (t < 0.56) col = P.night3; // Horizont
      else col = mix(P.chromeD, mix(P.graph3, P.hostile, 0.35), (t - 0.56) / 0.44);
      const below = cy * sc + py - Math.round(0.56 * H);
      if (below >= 0 && below < Math.max(1, Math.round(sc / 5))) col = mix(col, P.cyan, 0.65);
      c.fill(x + cx * sc, y + cy * sc + py, sc, 1, col);
    }
    // Lichtkanten oben und links
    if (!m.on(cx, cy - 1)) c.fill(x + cx * sc, y + cy * sc, sc, Math.max(1, Math.round(sc / 6)), P.white);
    if (!m.on(cx - 1, cy)) c.fill(x + cx * sc, y + cy * sc, Math.max(1, Math.round(sc / 8)), sc, P.white, 150);
    if (!m.on(cx + 1, cy)) c.fill(x + cx * sc + sc - Math.max(1, Math.round(sc / 8)), y + cy * sc, Math.max(1, Math.round(sc / 8)), sc, P.graph2, 170);
  }
}

// ------------------------------------------------------------ Klaue (Pixelbild in 32×40 Zellen)
/** Chrom-Segment: Umriss, zylindrische Schattierung von links hell nach rechts dunkel */
function seg(c: Canvas2, x: number, y: number, w: number, h: number, tip = false): void {
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const edge = xx === 0 || yy === 0 || xx === w - 1 || yy === h - 1;
    const t = (xx - 1) / Math.max(1, w - 3);
    const col = edge ? P.ink : yy === 1 ? P.chromeL : t < 0.25 ? P.chromeL : t < 0.6 ? P.chrome : t < 0.9 ? P.chromeD : P.graph3;
    c.fill(x + xx, y + yy, 1, 1, col);
  }
  if (tip) { // Krallenspitze
    const cx = x + Math.floor(w / 2);
    c.fill(cx - 1, y - 2, 2, 2, P.ink); c.fill(cx - 1, y - 1, 1, 1, P.chromeL); c.fill(cx, y - 1, 1, 1, P.chromeD);
    c.fill(cx - 1, y - 3, 1, 1, P.ink);
  }
}
/** Die Klaue als Pixelbild, von hinten nach vorn gezeichnet */
function clawImg(): Canvas2 {
  const c = new Canvas2(34, 44);
  // Kabel hängen aus dem abgerissenen Handgelenk
  const cable = (x0: number, y0: number, x1: number, y1: number, col: number) => { c.lineTo(x0, y0, x1, y1, P.ink, 255, 3); c.lineTo(x0, y0, x1, y1, col, 255, 1); };
  cable(13, 34, 10, 42, P.rust); cable(17, 34, 18, 43, P.graph4); cable(21, 34, 25, 41, P.hostileD);
  // Handgelenk mit ausgefranstem Rand
  seg(c, 11, 28, 12, 7);
  for (let x = 11; x < 23; x++) { const j = [0, 2, 1, 3, 0, 1, 2, 0, 3, 1, 0, 2][x - 11]; for (let y = 34 - j; y <= 35; y++) c.px[y * c.w + x] = 0; c.fill(x, 34 - j - 1 < 28 ? 28 : 34 - j - 1, 1, 1, P.ink); }
  // Daumen (links, schräg)
  seg(c, 3, 18, 6, 7); seg(c, 1, 12, 5, 6, true);
  // Handfläche
  seg(c, 7, 17, 20, 12);
  c.fill(8, 27, 18, 1, P.graph2);
  // Finger: Grundglied und Endglied mit Kralle, aussen leicht gespreizt
  const fingers: [number, number][] = [[8, -1], [14, 0], [20, 1]];
  for (const [fx, sp] of fingers) {
    seg(c, fx, 9, 6, 8);
    c.fill(fx + 1, 16, 4, 1, P.graph1); // Gelenkspalt
    seg(c, fx + sp, 3, 5, 7, true);
    c.fill(fx + sp + 1, 9, 3, 1, P.graph1);
  }
  // Auge von KILN in der Handfläche, erlöschend
  c.fill(15, 21, 4, 4, P.ink); c.fill(16, 22, 2, 2, P.hostile); c.fill(16, 22, 1, 1, P.molten);
  // Funken am Riss
  for (const [x, y] of [[9, 37], [26, 35], [14, 41], [28, 39], [7, 34]]) c.fill(x, y, 1, 1, P.molten);
  return c;
}

// ------------------------------------------------------------ Bausteine
/** Hintergrund: dunkler Stahl mit gebürsteten Linien, Ofenglut von unten, Funken. steel = false: nur Glut und Funken (durchsichtig) */
function plate(c: Canvas2, seed = 1, glowAt = 0.95, steel = true): void {
  let s = seed;
  const rnd = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  if (steel) for (let y = 0; y < c.h; y++) {
    const t = y / c.h;
    c.fill(0, y, c.w, 1, mix(P.night2, P.night0, t * 0.9));
  }
  const lines = steel ? Math.round(c.h / 3) : 0;
  for (let i = 0; i < lines; i++) { const y = Math.floor(rnd() * c.h); c.fill(0, y, c.w, 1, P.night3, 40 + Math.round(rnd() * 40)); }
  if (steel) {
    c.glowDisc(c.w * 0.5, c.h * glowAt + c.h * 0.25, Math.max(c.w, c.h) * 0.62, P.hostile, 95, 1.8);
    c.glowDisc(c.w * 0.5, c.h * glowAt + c.h * 0.32, Math.max(c.w, c.h) * 0.36, P.molten, 60, 2.2);
  }
  const sp = Math.round((c.w * c.h) / 6000);
  for (let i = 0; i < sp; i++) {
    const x = rnd() * c.w, y = c.h * (0.45 + rnd() * 0.55), l = 1 + rnd() * Math.max(2, c.w / 120);
    c.lineTo(x, y, x + l * 0.4, y - l, rnd() < 0.3 ? P.molten : P.hostileL, 120 + Math.round(rnd() * 135), Math.max(1, Math.round(c.w / 600)));
  }
}
/** Scharf vergrössert einsetzen (nächster Nachbar), Unterkante by, Mitte cx */
function blit(c: Canvas2, img: Img, cx: number, by: number, sc: number): void {
  const x0 = Math.round(cx - (img.w * sc) / 2), y0 = Math.round(by - img.h * sc);
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const [r, g, b, a] = unrgba(img.px[y * img.w + x]);
    if (a) c.fill(x0 + x * sc, y0 + y * sc, sc, sc, (r << 16) | (g << 8) | b, a);
  }
}
/** Null leicht seitlich, Ruhepose */
function heroImg(): Img {
  const { vox } = pose(humanRig(NULL_STYLE), HUMAN_ANIMS.idle[0]);
  return renderStack(vox, Math.PI * 0.62, { outline: P.ink, ao: 0.3 }).img.trim(0).img;
}
function roundCorners(c: Canvas2, r: number): void {
  const n = c.w;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = Math.max(0, r - x, x - (n - 1 - r)), dy = Math.max(0, r - y, y - (n - 1 - r));
    if (dx * dx + dy * dy > r * r) c.px[y * n + x] = 0;
  }
}
function save(path: string, c: Img): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, encodePng(c.w, c.h, new Uint8Array(c.px.buffer.slice(0))));
  console.log('  ' + path, `${c.w}×${c.h}`);
}

const HERO = heroImg();
const CLAW = clawImg();

/** App-Icon: die Klaue gross vor Stahl und Ofenglut, dünner Kühlmittel-Ring */
function icon(size: number, maskable = false): Canvas2 {
  const c = new Canvas2(size, size);
  plate(c, 7, 0.8);
  const pad = maskable ? 0.2 : 0.07;
  const inner = size * (1 - pad * 2);
  c.ring(size / 2, size / 2, inner * 0.5, Math.max(1, size / 96), P.cyanD, 170);
  c.glowDisc(size / 2, size * 0.5, inner * 0.42, P.hostile, 60, 1.6);
  const sc = Math.max(1, Math.floor((inner * 0.86) / CLAW.h));
  blit(c, CLAW, size * 0.5, size * 0.5 + (CLAW.h * sc) / 2, sc);
  if (!maskable) roundCorners(c, size * 0.18);
  return c;
}

/** Banner: Null links, Schriftzug in zwei Zeilen, Klaue rechts; durchsichtig, damit es auf jedem Hintergrund steht */
function banner(w: number, h: number): Canvas2 {
  const c = new Canvas2(w, h);
  plate(c, 21, 1, false);
  const sc = Math.floor(Math.min((h * 0.78) / 15.5, (w * 0.5) / 35));
  const lh = sc * 8.5;
  const tw = textW('CHROME', sc);
  const tx = Math.round(w * 0.5 - tw / 2), ty = Math.round(h / 2 - lh + sc * 0.4);
  chromeText(c, 'CHROME', tx, ty, sc);
  chromeText(c, 'REAVER', tx, Math.round(ty + lh), sc);
  // Kühlmittel-Strich unter dem Schriftzug
  c.fill(tx, Math.round(ty + lh * 2 - sc * 0.6), tw, Math.max(2, Math.round(sc / 4)), P.cyan);
  c.glowDisc(tx + tw / 2, ty + lh * 2 - sc * 0.5, tw * 0.5, P.cyan, 40, 3);
  const hs = Math.max(1, Math.floor((h * 0.84) / HERO.h));
  blit(c, HERO, w * 0.14, h * 0.94, hs);
  const cs = Math.max(1, Math.floor((h * 0.7) / CLAW.h));
  blit(c, CLAW, w * 0.87, h * 0.5 + (CLAW.h * cs) / 2, cs);
  return c;
}

console.log('Marke:');
save('public/favicon.png', icon(64));
for (const s of [180, 192, 512]) save(`public/icons/icon-${s}.png`, icon(s));
save('public/icons/maskable-512.png', icon(512, true));
save('build/icon.png', icon(1024));
save('resources/icon.png', icon(1024, true));
save('public/logo.png', banner(1200, 400));
const splash = new Canvas2(2732, 2732); plate(splash, 4, 0.9);
const bn = banner(1600, 534);
for (let y = 0; y < bn.h; y++) for (let x = 0; x < bn.w; x++) { const v = bn.px[y * bn.w + x]; if (v >>> 24) splash.px[(y + 1099) * 2732 + x + 566] = v; }
save('resources/splash.png', splash);

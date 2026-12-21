/**
 * Bilder für das Wiki aus der echten Grafik-Pipeline (src/art), ohne Browser: die Spielerfigur aus dem Körper-Atlas
 * (dollImage, dieselben Teile wie im Spiel), Gegner und Boss aus dem Cast-Atlas (bakeCast, gezeichnet wie der Renderer).
 * Vergrössert mit nächstem Nachbarn. Alles deterministisch (keine Zeit, kein Zufall).
 */
import { Canvas2, Img } from '../src/art/voxel';
import { dollImage } from '../src/art/doll';
import { STARTER_LOOK, SAMPLE_LOOKS } from '../src/art/looks';
import type { BodyLook } from '../src/core/types';
import { ENEMIES } from '../src/data/enemies';
import { BOSSES } from '../src/data/bosses';
import { encodePng } from './png';
import { cast, enemy, boss } from './art-cast';

/** w, h: Bildgrösse in Pixeln; scale: Vergrösserungsfaktor (nächster Nachbar) gegenüber dem Original */
export interface Pic { name: string; w: number; h: number; scale: number; png: Buffer }

const BG = 0x2a3048;
/** Puppen-Schritt (von 32) leicht seitlich zur Kamera; Blickrichtung der Gegner (von 8 bzw. 16) */
const DOLL_STEP = 10, ENEMY_DIR = 1, BOSS_DIR = 3;

/** Auf dunklen Grund setzen, Rand lassen, vergrössern, als PNG kodieren */
function finish(name: string, img: Img, scale: number, pad = 3): Pic {
  const w = (img.w + pad * 2) * scale, h = (img.h + pad * 2) * scale;
  const c = new Canvas2(img.w + pad * 2, img.h + pad * 2);
  c.fill(0, 0, c.w, c.h, BG);
  c.stamp(img, pad, pad);
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = c.px[Math.floor(y / scale) * c.w + Math.floor(x / scale)];
    const o = (y * w + x) * 4;
    out[o] = v & 255; out[o + 1] = (v >>> 8) & 255; out[o + 2] = (v >>> 16) & 255; out[o + 3] = 255;
  }
  return { name, w, h, scale, png: encodePng(w, h, out) };
}
const scaleFor = (img: Img, target: number): number => Math.max(1, Math.min(4, Math.round(target / Math.max(img.w, img.h))));

/** Die Spielerfigur in einem Aussehen, zugeschnitten */
function body(look: BodyLook, step = DOLL_STEP, stance: 'melee' | 'ranged' = 'melee'): Img {
  const d = dollImage(look, step, stance === 'melee' ? 0 : 1).img;
  const c = new Canvas2(d.w, d.h); c.stamp(d, 0, 0);
  return c.trim(1).img;
}
/** Mehrere Bilder nebeneinander, unten bündig */
function strip(imgs: Img[], gap = 3): Img {
  const h = Math.max(...imgs.map((i) => i.h));
  const c = new Canvas2(imgs.reduce((s, i) => s + i.w, 0) + gap * (imgs.length - 1), h);
  let x = 0;
  for (const i of imgs) { c.stamp(i, x, h - i.h); x += i.w + gap; }
  return c;
}
/** Zeichnet mit Ankerpunkt in eine grosse Fläche und schneidet zu */
function framed(w: number, h: number, draw: (dst: Img, x: number, y: number) => void): Img {
  const c = new Canvas2(w, h); draw(c, w / 2, h * 0.8);
  return c.trim(1).img;
}

/** Alle Wiki-Bilder. Namen ohne Endung; Datei: wiki/img/<name>.png */
export function wikiPictures(): Map<string, Pic> {
  const out = new Map<string, Pic>();
  const add = (p: Pic) => { if (out.has(p.name)) throw new Error('Bild doppelt: ' + p.name); out.set(p.name, p); };
  // Spielerfigur: Starter-Aussehen, Drehung, Aussehen aus Funden. Die Puppe ist seit Teil 1.2 fein gebacken
  // (vierfach, src/art/nullres.ts): ohne Vergroesserung
  add(finish('hero', body(STARTER_LOOK), 1, 12));
  add(finish('hero_turn', strip(Array.from({ length: 8 }, (_, i) => body(STARTER_LOOK, i * 4)), 12), 1, 12));
  const looks = ['starter', 'ferrox', 'nivexRare', 'ferroxLegendary', 'signature'];
  add(finish('hero_looks', strip(looks.map((k) => body(SAMPLE_LOOKS[k])), 12), 1, 12));
  // Gegner (das Übungsziel hat kein Bild)
  const m = cast().m;
  for (const e of ENEMIES) {
    if (!m.enemies[e.id]) continue;
    const img = framed(120, 120, (dst, x, y) => enemy(dst, e.id, 0, 0, 'idle', 0, ENEMY_DIR, x, y));
    add(finish('e_' + e.id, img, scaleFor(img, 128)));
  }
  // Bosse
  for (const b of BOSSES) { const img = framed(220, 220, (dst, x, y) => boss(dst, 'idle', 0, BOSS_DIR, x, y)); add(finish('b_' + b.id, img, scaleFor(img, 256))); }
  return out;
}

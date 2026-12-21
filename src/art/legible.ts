/**
 * Lesbarkeits-Pruefung (Zielbild R8, Teil 1.3, E-073): figures composed exactly like the renderer draws them
 * (Null from his baked sets, units with their weapon at the grip, the boss with its parts), the floor of the hall as
 * the game lifts it, and two measures:
 *  - contrast at the outline: median relative luminance of the outline band (the ink, 1..inkW px inside the silhouette)
 *    and of the rim just inside it, each against the floor, as a WCAG ratio; the better of the two counts (a light
 *    rim around a dark figure counts, E-068),
 *  - cyan share: Null's team colour; no unit may carry it (cyan belongs to Null alone, E-051).
 * Pure (no DOM, no Phaser): the unit test and scripts/art-legible.ts (Schatten-Bogen) use it.
 */
import { Img, rgba } from './voxel';
import { bakeSet, type BakedSet, type SetId } from './bake';
import { composeSplit, type FigureSets } from './compose';
import { meleeClass, rangedClass, type BodyLook } from './look';
import { USE } from './anims';
import type { CastManifest, PackedCast } from './cast';
import { bakeProps } from './cast/props';
import { floorCurve, lookOf } from '../render/theme';

export interface Fig { img: Img; ax: number; ay: number; }

// ------------------------------------------------------------------------------------------- colour
const chan = (v: number): number => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
/** relative luminance (WCAG) of an Img pixel (ABGR) */
export function lum(c: number): number {
  return 0.2126 * chan(c & 255) + 0.7152 * chan((c >>> 8) & 255) + 0.0722 * chan((c >>> 16) & 255);
}
/** WCAG contrast ratio of two relative luminances (1 .. 21) */
export const ratio = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Null's cyan: hue 170..205 degrees, saturated and bright (coolant lines, visor, blade) */
export function isCyan(c: number): boolean {
  if (!(c >>> 24)) return false;
  const r = (c & 255) / 255, g = ((c >>> 8) & 255) / 255, b = ((c >>> 16) & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (mx < 0.45 || d / mx < 0.4) return false;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return h >= 170 && h <= 205;
}

/** share of the opaque pixels of an image that are Null's cyan */
export function cyanShare(img: Img): number {
  let n = 0, c = 0;
  for (const p of img.px) if (p >>> 24) { n++; if (isCyan(p)) c++; }
  return n ? c / n : 0;
}

// ------------------------------------------------------------------------------------------- outline
export interface Edge { ink: number; rim: number; n: number; }
const median = (a: number[]): number => { if (!a.length) return 0; a.sort((x, y) => x - y); return a[a.length >> 1]; };
/**
 * Median luminance (a glowing blade at the edge does not hide a weak outline elsewhere) of the outline band (distance 1..inkW from the outside, 4-neighbourhood) and of the rim inside it
 * (distance inkW+1 .. inkW+rimW: the edge light).
 */
export function edgeOf(img: Img, inkW: number, rimW = 2): Edge {
  const { w, h, px } = img;
  const dist = new Int32Array(w * h).fill(-1);
  let q: number[] = [];
  for (let i = 0; i < px.length; i++) if (!(px[i] >>> 24)) dist[i] = 0;
  for (let i = 0; i < px.length; i++) {
    if (dist[i] === 0) continue;
    const x = i % w, y = (i - x) / w;
    const out = x === 0 || y === 0 || x === w - 1 || y === h - 1 || dist[i - 1] === 0 || dist[i + 1] === 0 || dist[i - w] === 0 || dist[i + w] === 0;
    if (out) { dist[i] = 1; q.push(i); }
  }
  for (let d = 1; d < inkW + rimW && q.length; d++) {
    const nq: number[] = [];
    for (const i of q) {
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < px.length && dist[j] === -1) { dist[j] = d + 1; nq.push(j); }
    }
    q = nq;
  }
  const ink: number[] = [], rim: number[] = [];
  for (let i = 0; i < px.length; i++) {
    const d = dist[i];
    if (d >= 1 && d <= inkW) ink.push(lum(px[i])); else if (d > inkW && d <= inkW + rimW) rim.push(lum(px[i]));
  }
  return { ink: median(ink), rim: median(rim), n: ink.length };
}

/** Contrast at the outline against a floor luminance: the better of ink and rim. */
export const edgeContrast = (e: Edge, floor: number): number => Math.max(ratio(e.ink, floor), ratio(e.rim, floor));

// ------------------------------------------------------------------------------------------- floor
/** ambient light of the factory on the floor, roughly (amb 0xb4aea4 in src/render/theme.ts) */
export const FLOOR_AMB = 0.8;
export const FLOOR_MATS = ['plate', 'grate', 'concrete', 'sand', 'hazard', 'slag'] as const;

/** The hall floor tiles as the game lifts them (src/render/roomground.ts), 1 px = 1 world px. */
export function floorTiles(): Record<string, Img> {
  const out: Record<string, Img> = {};
  bakeProps((f) => { const m = /^p\/floor\/(\w+)\/0$/.exec(f.name); if (m) out[m[1]] = f.img; });
  const look = lookOf('factory').floor, lut = floorCurve(look), s = look.sat;
  for (const t of Object.values(out)) for (let i = 0; i < t.px.length; i++) {
    const c = t.px[i]; if (!(c >>> 24)) continue;
    const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255, l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (l < 0.5) continue;
    const k = lut[Math.round(l)] / l;
    const f = (v: number) => Math.max(0, Math.min(255, Math.round((l + (v - l) * s) * k * FLOOR_AMB)));
    t.px[i] = rgba((f(r) << 16) | (f(g) << 8) | f(b));
  }
  return out;
}
/** mean luminance of a floor tile */
export function meanLum(img: Img): number {
  let s = 0, n = 0;
  for (const p of img.px) if (p >>> 24) { s += lum(p); n++; }
  return n ? s / n : 0;
}

// ------------------------------------------------------------------------------------------- figures
function stamp(dst: Img, src: Img, x: number, y: number): void {
  for (let yy = 0; yy < src.h; yy++) for (let xx = 0; xx < src.w; xx++) { const c = src.px[yy * src.w + xx]; if (c >>> 24) dst.set(x + xx, y + yy, c); }
}
function trimmed(img: Img, X: number, Y: number): Fig {
  const t = img.trim(1);
  return { img: t.img, ax: X - t.ox, ay: Y - t.oy };
}

/** Null in a look, standing (idle) in direction d of 16, both weapons drawn as the renderer draws them. */
export function nullFigure(look: BodyLook, stance: 'melee' | 'ranged', d16: number, cache = new Map<string, BakedSet>()): Fig {
  const get = (s: SetId): BakedSet => { const k = JSON.stringify(look) + s; let b = cache.get(k); if (!b) { b = bakeSet(look, s); cache.set(k, b); } return b; };
  const sets: FigureSets = {
    lower: get('lower'),
    upper: get((stance === 'melee' ? `melee:${meleeClass(look.melee)}` : `ranged:${rangedClass(look.ranged)}`) as SetId),
    melee: look.melee ? get('wpn:melee') : undefined, ranged: look.ranged ? get('wpn:ranged') : undefined,
  };
  const S = 160 * (sets.lower!.res ?? 1), img = new Img(S, S), X = S / 2, Y = S * 0.7;
  composeSplit(img, X, Y, sets, `idle/0/${d16}`, `idle/0/${d16}`, stance === 'melee' ? USE.melee : USE.ranged);
  return trimmed(img, X, Y);
}

/** Blit a frame of the packed cast with its anchor at (x, y). */
function blitCast(dst: Img, p: PackedCast, name: string, x: number, y: number): void {
  const f = p.frames[name];
  if (!f) throw new Error('missing frame ' + name);
  const pg = p.pages[f.p];
  for (let yy = 0; yy < f.h; yy++) for (let xx = 0; xx < f.w; xx++) {
    const c = pg.px[(f.y + yy) * pg.w + f.x + xx];
    if (c >>> 24) dst.set(Math.round(x - f.ax) + xx, Math.round(y - f.ay) + yy, c);
  }
}

/** A unit (any anim frame) with its weapon at the grip, behind or in front, like src/render/foeview.ts. */
export function unitFigure(p: PackedCast, m: CastManifest, kind: string, v: number, d: number, anim = 'idle', frame = 0, mask = 0): Fig {
  const name = `e/${kind}/${v}/${mask}/${anim}/${frame}/${d}`;
  const f = p.frames[name];
  const S = Math.max(f.w, f.h) * 3, img = new Img(S, S), X = S / 2, Y = S * 0.7;
  const data = m.data[name], vr = m.enemies[kind].variants[v];
  const wpn = (behind: number): void => {
    if (!data?.grip || !data.use || !vr.weapon) return;
    const mi = data.use & USE.melee ? 0 : 1, g = data.grip.slice(mi * 5, mi * 5 + 5);
    if (g[4] === behind) blitCast(img, p, `w/${vr.weapon}/${vr.maker}/${g[2]}/${g[3]}`, X + g[0], Y + g[1]);
  };
  wpn(1); blitCast(img, p, name, X, Y); wpn(0);
  return trimmed(img, X, Y);
}

/** The boss in a state frame with its three parts, like src/render/bossview.ts. */
export function bossFigure(p: PackedCast, m: CastManifest, d: number, state = 'idle', frame = 0): Fig {
  const name = `b/${m.boss.id}/${state}/${frame}/${d}`;
  const f = p.frames[name];
  const S = Math.max(f.w, f.h) * 3, img = new Img(S, S), X = S / 2, Y = S * 0.7;
  const parts = m.data[name].parts!;
  const pass = (behind: number): void => { for (const [pt, o] of Object.entries(parts)) if (o[2] === behind) blitCast(img, p, `b/${m.boss.id}/${pt}/${state}/${frame}/${d}`, X + o[0], Y + o[1]); };
  pass(1); blitCast(img, p, name, X, Y); pass(0);
  return trimmed(img, X, Y);
}

/** A figure as a one-colour shadow (Schatten-Bogen). */
export function shadowOf(f: Fig, rgb = 0x202428): Fig {
  const o = new Img(f.img.w, f.img.h), c = rgba(rgb);
  for (let i = 0; i < o.px.length; i++) if (f.img.px[i] >>> 24) o.px[i] = c;
  return { img: o, ax: f.ax, ay: f.ay };
}
export { stamp };

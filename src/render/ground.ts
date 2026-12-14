/**
 * Boden einer Ebene als ein grosses Bild (1 Pixel = 1 Weltpixel), aus den Materialien der Kacheln erzeugt.
 * Reine Pixelrechnung (kein Phaser), damit dasselbe auch für Wiki-Bilder und Tests taugt.
 */
import { Level, TILE, M, T_WALL, T_LOW } from '../core/level';
import { hash3, mix } from '../art/voxel';
import { P } from '../art/palette';

/** Weiches Wertrauschen (bilinear zwischen Gitterpunkten im Abstand s) */
function smooth(x: number, y: number, s: number, seed: number): number {
  const gx = Math.floor(x / s), gy = Math.floor(y / s), fx = x / s - gx, fy = y / s - gy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash3(gx, gy, seed), b = hash3(gx + 1, gy, seed), c = hash3(gx, gy + 1, seed), d = hash3(gx + 1, gy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Boden wird unter der Lichtkarte multipliziert: hier leicht aufhellen, damit Lichtpfützen Raum nach oben haben. */
const lift = (v: number): number => Math.min(255, Math.round(v * 1.55 + 10));
const abgr = (rgb: number): number => (0xff000000 | (lift(rgb & 0xff) << 16) | (lift((rgb >> 8) & 0xff) << 8) | lift((rgb >> 16) & 0xff)) >>> 0;

export function groundPixels(lv: Level): { w: number; h: number; px: Uint32Array } {
  const W = lv.w, H = lv.h;
  const px = new Uint32Array(W * H);
  const wallNear = (x: number, y: number): number => {
    // Kontaktschatten: Abstand zur nächsten hohen Kachel (0..1)
    let d = 1;
    const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const t = lv.t(cx + ox, cy + oy);
      if (t !== T_WALL) continue;
      const nx = Math.max((cx + ox) * TILE, Math.min(x, (cx + ox) * TILE + TILE)), ny = Math.max((cy + oy) * TILE, Math.min(y, (cy + oy) * TILE + TILE));
      d = Math.min(d, Math.hypot(x - nx, y - ny) / 10);
    }
    return d;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
    const m = lv.mat[cy * lv.cols + cx];
    const lx = x % TILE, ly = y % TILE;
    const n = hash3(x, y, 1), n2 = hash3(x >> 2, y >> 2, 2);
    let c: number;
    switch (m) {
      case M.plate: { // Stahlplatten 16×16 mit Fugen, Nieten, Russ und Schlieren
        const seam = lx === 0 || ly === 0;
        c = mix(P.night2, P.graph2, 0.35 + n2 * 0.35 + ((cx * 3 + cy * 5) % 4) * 0.04);
        if (seam) c = P.night0;
        else if ((lx === 2 || lx === 13) && (ly === 2 || ly === 13)) c = P.graph3;
        else if (lx === 1 || ly === 1) c = mix(c, P.graph4, 0.25);
        const grime = smooth(x, y, 22, 7);
        if (grime > 0.62) c = mix(c, P.soot, (grime - 0.62) * 1.6);
        if (n < 0.025) c = mix(c, P.steel, 0.3);
        break;
      }
      case M.grating: { // Gitterrost über dunklem Schacht, Glut tief unten
        const bar = lx % 4 === 0 || ly % 4 === 0;
        const deep = smooth(x, y, 18, 9);
        c = bar ? (lx % 4 === 0 && ly % 4 === 0 ? P.graph4 : P.graph3) : mix(P.ink, P.slag, deep > 0.6 ? (deep - 0.6) * 1.6 : 0);
        if (lx === 0 || ly === 0) c = P.graph2;
        break;
      }
      case M.concrete: c = mix(P.concrete, P.concreteL, n2 * 0.5 + n * 0.08); if (hash3(x >> 2, y >> 2, 4) < 0.04) c = mix(c, P.soot, 0.5); break;
      case M.hazard: { const band = Math.floor((x + y) / 6) % 2 === 0; c = band ? mix(P.hazard, P.soot, 0.3 + n2 * 0.3) : mix(P.soot, P.graph1, n2); if (n < 0.08) c = mix(c, P.graph2, 0.6); break; }
      case M.slag: c = mix(P.slag, P.soot, n2); if (n < 0.03) c = P.hostileD; break;
      default: c = P.night2;
    }
    const t = lv.t(cx, cy);
    if (t === T_WALL) c = mix(c, P.ink, 0.7);
    else if (t === T_LOW) c = mix(c, P.ink, 0.35);
    else {
      const ao = wallNear(x, y);
      if (ao < 1) c = mix(c, P.ink, (1 - ao) * 0.55);
    }
    px[y * W + x] = abgr(c);
  }
  return { w: W, h: H, px };
}

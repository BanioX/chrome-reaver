/**
 * Funk-Porträts (48×48 Pixel, aus Code gezeichnet, 24er-Raster ×2). Vorerst nur neutrale Bilder:
 * das System (Bildschirm mit Textzeilen) und Null (Visierhelm). Bild 1 = spricht, Bild 2 = blinzelt.
 */
import type { Speaker } from '../audio/api';

type Px = (x: number, y: number, w: number, h: number, c: string) => void;
const cache: Record<string, string> = {};
const S = 48;

export function portraitUrl(who: Speaker, frame = 0): string {
  const key = who + frame;
  if (cache[key]) return cache[key];
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const px: Px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x * 2, y * 2, w * 2, h * 2); };
  // Hintergrund: Funk-Raster
  px(0, 0, 24, 24, '#0a1024');
  for (let y = 1; y < 24; y += 3) px(0, y, 24, 1, '#0d1630');
  DRAW[who](px, frame);
  return (cache[key] = c.toDataURL());
}

const DRAW: Record<Speaker, (px: Px, f: number) => void> = {
  system(px, f) {
    px(3, 4, 18, 14, '#1d1f27'); px(4, 5, 16, 12, '#05060c');
    px(6, 7, 6, 1, '#3ff0ff'); px(6, 9, 10, 1, '#3ff0ff'); px(6, 11, 8, 1, '#3ff0ff');
    if (f % 2) px(6, 13, 2, 2, '#ffd23f');
    px(9, 18, 6, 2, '#3d414e'); px(6, 20, 12, 2, '#2a2d36');
  },
  hero(px, f) {
    // Helm in Chrom, durchgehendes Visier, Hals und Schultern
    px(7, 4, 10, 11, '#8a93a3'); px(8, 3, 8, 1, '#8a93a3'); px(8, 4, 8, 10, '#c4ccd8');
    px(7, 8, 10, 3, '#05060c'); px(8, 9, 8, 1, f === 2 ? '#1a6f80' : '#5fe8ff');
    if (f === 1) px(10, 13, 4, 1, '#3d414e');
    px(10, 15, 4, 3, '#3d414e'); px(4, 18, 16, 6, '#2a2d36'); px(5, 18, 14, 1, '#8a93a3');
  },
};

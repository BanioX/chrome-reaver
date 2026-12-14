/**
 * Funk-Porträts (48×48 Pixel, aus Code gezeichnet, 24er-Raster ×2). Vorerst nur neutrale Bilder:
 * das Bordsystem (Bildschirm mit Textzeilen) und Null (Chromschädel mit Visierlinie). Bild 1 = spricht, Bild 2 = blinzelt.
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
  // Hintergrund: Funk-Raster auf dunklem Stahl
  px(0, 0, 24, 24, '#10141a');
  for (let y = 1; y < 24; y += 3) px(0, y, 24, 1, '#171c24');
  DRAW[who](px, frame);
  return (cache[key] = c.toDataURL());
}

const DRAW: Record<Speaker, (px: Px, f: number) => void> = {
  system(px, f) {
    // Bordsystem: Stahlschirm mit Textzeilen in Chrom
    px(3, 4, 18, 14, '#2b2f37'); px(4, 5, 16, 12, '#07080a');
    px(6, 7, 6, 1, '#c9d0da'); px(6, 9, 10, 1, '#8b939f'); px(6, 11, 8, 1, '#8b939f');
    if (f % 2) px(6, 13, 2, 2, '#3fe0ff');
    px(9, 18, 6, 2, '#3e434d'); px(6, 20, 12, 2, '#2b2f37');
  },
  hero(px, f) {
    // Null: blanker Chromschädel, eine Kühlmittel-Visierlinie, schmaler Kiefer, offene Halsgelenke
    px(7, 4, 10, 9, '#8b939f'); px(8, 3, 8, 1, '#c9d0da'); px(8, 4, 7, 8, '#c9d0da'); px(9, 4, 4, 2, '#f4f8fc');
    px(15, 5, 2, 6, '#5b616d');
    px(7, 8, 10, 2, '#07080a'); px(8, 8, 8, 1, f === 2 ? '#1590b8' : '#3fe0ff');
    px(9, 11, 6, 3, '#8b939f'); px(10, 13, 4, 1, f === 1 ? '#3e434d' : '#5b616d');
    px(11, 14, 2, 3, '#14161a'); px(11, 15, 2, 1, '#1590b8');
    px(4, 18, 16, 6, '#2b2f37'); px(5, 18, 7, 1, '#c9d0da'); px(12, 18, 7, 1, '#4a5040');
  },
};

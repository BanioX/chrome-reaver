/**
 * Bitmap font for the floating damage numbers (Paket 0, perf): a Text object redraws its canvas and uploads it as a
 * texture on every change (about 10 % of the main thread in the stress scene at CPU throttle 4x). The digits are drawn
 * once at start, white with the dark outline of the texts, into one texture per size; a number is then a row of quads
 * from that texture, coloured by tint (the dark outline stays dark under any tint). Labels keep their Text objects.
 */
import Phaser from 'phaser';

/** the characters a damage number can hold */
const CHARS = '0123456789-+x.%';
/** draw scale: the texts render at resolution 3 */
const RES = 3;
/** outline of the texts (px before the resolution) and their font */
const STROKE = 3;
const FONT = (px: number): string => `bold ${px}px monospace`;
/** sizes with a bitmap font (the sizes of the damage numbers); others fall back to Text */
export const DMG_SIZES = ['8px', '11px'] as const;

/** key of the font, scale to the size of the Text, cell width (a retro font's native size), letter spacing (the cells hold the outline on both sides) */
export interface DmgFont { key: string; scale: number; spacing: number; size: number }
const made = new Map<string, DmgFont>();

/** the font of a size ('8px'), built on first use; null when the size has none (or no canvas) */
export function dmgFont(scene: Phaser.Scene, size: string): DmgFont | null {
  const hit = made.get(size);
  if (hit && scene.cache.bitmapFont.exists(hit.key)) return hit;
  if (!(DMG_SIZES as readonly string[]).includes(size)) return null;
  const px = parseInt(size, 10) * RES, lw = STROKE * RES, key = 'dmgfont' + size;
  const probe = document.createElement('canvas').getContext('2d');
  if (!probe) return null;
  probe.font = FONT(px);
  const adv = Math.ceil(probe.measureText('0').width);
  const cw = adv + lw, ch = Math.ceil(px * 1.25) + lw;
  const tex = scene.textures.exists(key) ? scene.textures.get(key) as Phaser.Textures.CanvasTexture : scene.textures.createCanvas(key, cw * CHARS.length, ch);
  if (!tex) return null;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, cw * CHARS.length, ch);
  ctx.font = FONT(px); ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = '#05060c'; ctx.fillStyle = '#ffffff';
  for (let i = 0; i < CHARS.length; i++) {
    const x = i * cw + cw / 2, y = ch / 2;
    ctx.strokeText(CHARS[i], x, y);
    ctx.fillText(CHARS[i], x, y);
  }
  tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
  tex.refresh();
  const data = Phaser.GameObjects.RetroFont.Parse(scene, { image: key, width: cw, height: ch, chars: CHARS, charsPerRow: CHARS.length, spacing: { x: 0, y: 0 }, offset: { x: 0, y: 0 }, lineSpacing: 0 });
  if (scene.cache.bitmapFont.exists(key)) scene.cache.bitmapFont.remove(key);
  scene.cache.bitmapFont.add(key, data);
  const f = { key, scale: 1 / RES, spacing: -lw, size: cw };
  made.set(size, f);
  return f;
}

/** true when every character of the string is in the bitmap font */
export const bitmapable = (s: string): boolean => { for (let i = 0; i < s.length; i++) if (CHARS.indexOf(s[i]) < 0) return false; return s.length > 0; };


/**
 * Hangar doll (design 3.7, A§6): the body as it is equipped right now, rendered by the art code (dollImage, 32 angle
 * steps, weapons included) on a turntable. Turns slowly by itself; dragging (touch, mouse), the right stick or the
 * tab keys (Q/E, LB/RB) turn it. At most one new angle is rendered per frame (dollImage caches them).
 * The canvas carries `data-look` (lookKey of the shown look) and `data-melee` (model of the melee weapon) so tests can see the look change after equipping.
 */
import { dollImage, DOLL_STEPS, type DollImage } from '../../art/doll';
import { lookKey, type BodyLook } from '../../art/look';
import { firstPad } from '../../input/pads';
import { h } from '../dom';

/** angle kept across redraws of the hangar */
let dollAng = 5;
const AUTO = 0.35; // steps per second when idle
const canvases = new WeakMap<DollImage, HTMLCanvasElement>();
function toCanvas(d: DollImage): HTMLCanvasElement {
  let c = canvases.get(d);
  if (!c) {
    c = document.createElement('canvas');
    c.width = d.img.w; c.height = d.img.h;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(d.img.px.buffer, d.img.px.byteOffset, d.img.w * d.img.h * 4), d.img.w, d.img.h), 0, 0);
    canvases.set(d, c);
  }
  return c;
}

/** opaque box of a doll image (the frame carries room for weapons and poses): the scale fits the figure, not the frame */
const boxes = new WeakMap<DollImage, { top: number; bot: number; l: number; r: number }>();
function boxOf(d: DollImage): { top: number; bot: number; l: number; r: number } {
  let b = boxes.get(d);
  if (!b) {
    const { w, h: hh, px } = d.img;
    let top = hh, bot = 0, l = w, r = 0;
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if ((px[y * w + x] >>> 24) > 8) { if (y < top) top = y; if (y > bot) bot = y; if (x < l) l = x; if (x > r) r = x; }
    b = top < hh ? { top, bot, l, r } : { top: 0, bot: hh - 1, l: 0, r: w - 1 };
    boxes.set(d, b);
  }
  return b;
}

export interface Doll { el: HTMLCanvasElement; turn(d: number): void }

export function doll(look: BodyLook): Doll {
  const cv = h<'canvas'>('canvas.doll', { 'aria-hidden': 'true', 'data-look': lookKey(look), 'data-melee': look.handR?.model ?? '', 'data-left': look.handL?.model ?? '' });
  const ctx = cv.getContext('2d');
  let ang = dollAng, idle = 0, drag: { x: number; a: number } | null = null, mounted = false, last = performance.now();
  let shown = -1;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, a: ang }; idle = 2; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag) { ang = drag.a - (e.clientX - drag.x) / 14; idle = 2; } });
  const up = (): void => { drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const draw = (now: number): void => {
    if (!cv.isConnected) { if (mounted) return; requestAnimationFrame(draw); return; }
    mounted = true;
    requestAnimationFrame(draw);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const pad = firstPad();
    const rx = pad?.axes[2] ?? 0;
    if (Math.abs(rx) > 0.3) { ang -= rx * dt * 10; idle = 2; }
    if (idle > 0) idle -= dt; else if (!drag) ang += AUTO * dt;
    dollAng = ang;
    const step = ((Math.round(ang) % DOLL_STEPS) + DOLL_STEPS) % DOLL_STEPS;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (!ctx || !W || !H) return;
    const resized = cv.width !== W || cv.height !== H;
    if (resized) { cv.width = W; cv.height = H; }
    if (step === shown && !resized) return;
    shown = step;
    const d = dollImage(look, step);
    const src = toCanvas(d);
    // the doll is baked finely (d.res image px per world px): drawn smooth, about one image px per screen px
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, W, H);
    // the figure from its feet to its top fills about 80 % of the height (about half the screen height at most,
    // lead note H3b); `sc` is screen px per image px, `wp` screen px per world px
    const bx = boxOf(d), figH = Math.max(8, bx.bot - bx.top), half = Math.max(d.ax - bx.l, bx.r - d.ax, 8 * d.res);
    const sc = Math.min((H * 0.8) / figH, (W * 0.46) / half, (window.innerHeight * dpr * 0.55) / figH), wp = sc * d.res;
    const cx = W / 2, by = H * 0.92 - (bx.bot - d.ay) * sc;
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.beginPath(); ctx.ellipse(cx, by, wp * 12, wp * 4.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(63,224,255,.55)'; ctx.lineWidth = Math.max(1, wp * 0.5);
    ctx.beginPath(); ctx.ellipse(cx, by, wp * 16, wp * 5.8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.drawImage(src, Math.round(cx - d.ax * sc), Math.round(by - d.ay * sc), src.width * sc, src.height * sc);
  };
  requestAnimationFrame(draw);
  return { el: cv, turn: (k) => { ang += k * 2; idle = 2; } };
}

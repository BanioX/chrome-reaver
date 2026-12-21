/**
 * Doll of the workbench (Zielbild R14, Teil 3.2): the body as it is equipped right now, large in the middle of the
 * stage. Baked off the main thread in 32 angles (src/ui/pics); it stands in its front view until it is turned by
 * dragging (touch, mouse) or with the right stick. After equipping, the old body stays until the new one is baked,
 * then a ring of light runs over the turntable.
 * The canvas carries `data-look` (lookKey), `data-melee` / `data-left` (weapon models of the hands) and `data-baked`
 * (angles of this look that are there) for the tests.
 */
import { DOLL_STEPS } from '../../art/doll';
import { lookKey, type BodyLook } from '../../art/look';
import { firstPad } from '../../input/pads';
import { h } from '../dom';
import { DollPics, type DollPic } from '../pics/pics';

/** front view: the face to the viewer, the right hand on the left like the slots */
const FRONT = 4;
/** least height the scale reckons with (image px: the body with its start blade) */
const BODY = 470;
/** angle and shown body kept across redraws of the workbench */
let dollAng = FRONT;
let held: { key: string; pic: DollPic } | null = null;
let pulse = 0;

/** opaque extent of a picture around its anchor (image px) */
const boxes = new WeakMap<HTMLCanvasElement, { up: number; down: number }>();
function boxOf(p: DollPic): { up: number; down: number } {
  let b = boxes.get(p.cv);
  if (!b) { b = { up: p.ay, down: p.cv.height - p.ay }; boxes.set(p.cv, b); }
  return b;
}

export function doll(look: BodyLook, calm = false): HTMLCanvasElement {
  const key = lookKey(look);
  const cv = h<'canvas'>('canvas.doll', { 'aria-hidden': 'true', 'data-look': key, 'data-melee': look.handR?.model ?? '', 'data-left': look.handL?.model ?? '' });
  const ctx = cv.getContext('2d');
  const pics = DollPics.of(key, look, FRONT);
  let ang = dollAng, drag: { x: number; a: number } | null = null, mounted = false, last = performance.now(), seen = '';
  let scale = 0, scaleFor = '';
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, a: ang }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag) ang = drag.a - (e.clientX - drag.x) / 12; });
  const up = (): void => { drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const draw = (now: number): void => {
    if (!cv.isConnected) { if (!mounted) requestAnimationFrame(draw); return; }
    mounted = true;
    requestAnimationFrame(draw);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const rx = firstPad()?.axes[2] ?? 0;
    if (Math.abs(rx) > 0.3) ang -= rx * dt * 12;
    dollAng = ang;
    const step = ((Math.round(ang) % DOLL_STEPS) + DOLL_STEPS) % DOLL_STEPS;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (!ctx || !W || !H) return;
    const here = pics.near(step);
    if (here) {
      if (held && held.key !== key && !calm) pulse = 1;
      held = { key, pic: here };
    }
    if (pulse > 0) pulse = Math.max(0, pulse - dt * 1.6);
    const sig = `${W}x${H}|${step}|${pics.version}|${pulse.toFixed(2)}`;
    if (sig === seen) return;
    seen = sig;
    cv.dataset.baked = String(pics.size);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.clearRect(0, 0, W, H);
    const pic = held?.pic;
    // the first picture of a look sets the scale: body and hanging weapon fill the height, the hands stay between the
    // slot columns, a short weapon does not blow the body up, and turning never zooms
    const sk = `${held?.key}|${W}x${H}`;
    if (pic && sk !== scaleFor) { 
      const b = boxOf(pic), cols = [...(cv.parentElement?.querySelectorAll<HTMLElement>('.b-col') ?? [])].reduce((n, e) => n + e.offsetWidth, 0) * dpr;
      const half = Math.max(pic.ax, pic.cv.width - pic.ax);
      scale = Math.min((H * 0.95) / Math.max(BODY, b.up + b.down), ((W - cols) * 1.1) / (2 * half)); scaleFor = sk;
    }
    const wp = (scale || H / 520) * 8, b = pic ? boxOf(pic) : { up: 0, down: 0 };
    const cx = W / 2, by = pic ? Math.min(H * 0.975 - b.down * scale, b.up * scale + Math.max(H * 0.03, (H - (b.up + b.down) * scale) * 0.45)) : H * 0.7;
    // turntable: shadow, two rings, the pulse after equipping
    const ring = (r: number, a: number, w: number): void => { ctx.strokeStyle = `rgba(63,224,255,${a})`; ctx.lineWidth = Math.max(1, w * dpr); ctx.beginPath(); ctx.ellipse(cx, by, wp * r, wp * r * 0.4, 0, 0, Math.PI * 2); ctx.stroke(); };
    const g = ctx.createRadialGradient(cx, by, 0, cx, by, wp * 20);
    g.addColorStop(0, 'rgba(63,224,255,.16)'); g.addColorStop(1, 'rgba(63,224,255,0)');
    ctx.save(); ctx.translate(0, by * 0.6); ctx.scale(1, 0.4); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, by, wp * 20, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.ellipse(cx, by, wp * 10, wp * 4, 0, 0, Math.PI * 2); ctx.fill();
    ring(15, 0.6, 1.5); ring(18, 0.22, 1);
    if (pulse > 0) ring(15 + (1 - pulse) * 14, pulse, 2.5);
    if (!pic) return;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(pic.cv, Math.round(cx - pic.ax * scale), Math.round(by - pic.ay * scale), pic.cv.width * scale, pic.cv.height * scale);
  };
  requestAnimationFrame(draw);
  return cv;
}

/**
 * Client of the picture worker (pics.worker.ts): `unitImg` gives an <img> that fills in as soon as its picture is
 * baked (cached for the whole visit), `DollPics` holds the angles of one look. Without a worker the same recipes run
 * on the main thread, one picture per task.
 */
import type { BodyLook } from '../../art/look';
import { DOLL_STEPS } from '../../art/doll';
import { h } from '../dom';

type Out = { t: string; id: number; step: number; key: string; w: number; h: number; ax: number; ay: number; px: ArrayBuffer };
type In = { t: 'doll'; id: number; look: BodyLook; steps: number[] } | { t: 'unit'; key: string; kind: string; maker: string; sig: boolean };

let worker: Worker | null | undefined;
let hello = false;
/** sent but not answered while the worker has not said hello (they move to the main thread if it never does) */
const early: In[] = [];
function start(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./pics.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<Out>) => { if (e.data.t === 'hello') { hello = true; early.length = 0; } else take(e.data); };
    worker.onerror = () => { if (hello) return; worker?.terminate(); worker = null; early.splice(0).forEach(local); };
  } catch { worker = null; }
  return worker;
}
function send(m: In): void {
  const w = start();
  if (!w) { local(m); return; }
  if (!hello) early.push(m);
  w.postMessage(m);
}
/** the same work on the main thread */
function local(m: In): void {
  void import('./bake').then(async ({ dollPic, unitPic }) => {
    if (m.t === 'unit') { const i = unitPic(m.kind, m.maker, m.sig); take({ t: 'unit', key: m.key, w: i.w, h: i.h, px: i.px.slice().buffer } as Out); return; }
    for (const step of m.steps) {
      if (m.id !== dollId) return;
      const r = dollPic(m.look, step);
      take({ t: 'doll', id: m.id, step, w: r.img.w, h: r.img.h, ax: r.ax, ay: r.ay, px: r.img.px.slice().buffer } as Out);
      await new Promise((r2) => setTimeout(r2, 30));
    }
  });
}
function canvasOf(w: number, hh: number, px: ArrayBuffer): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = hh;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px), w, hh), 0, 0);
  return c;
}
function take(m: Out): void {
  const c = canvasOf(m.w, m.h, m.px);
  if (m.t === 'unit') {
    const u = c.toDataURL();
    urls.set(m.key, u);
    for (const img of waiting.get(m.key) ?? []) { img.src = u; img.classList.remove('ph'); }
    waiting.delete(m.key);
  } else if (m.id === dollId && cur) cur.put(m.step, { cv: c, ax: m.ax, ay: m.ay });
}

// --- units ---
const urls = new Map<string, string>();
const waiting = new Map<string, HTMLImageElement[]>();
/**
 * Large picture of a unit: `kind` = weapon model, body slot, 'core' or 'fist'. Until it is baked (class `ph`) the
 * small icon `stand` shows, so a workbench on a slow phone never opens with empty frames.
 */
export function unitImg(kind: string, maker: string, sig = false, stand = ''): HTMLImageElement {
  const key = `${kind}/${maker}${sig ? '/s' : ''}`;
  const img = h<'img'>('img.upic', { alt: '', draggable: 'false', 'data-pic': key });
  const u = urls.get(key);
  if (u) { img.src = u; return img; }
  img.classList.add('ph');
  // without an icon a transparent pixel: no broken-image frame
  img.src = stand || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const list = waiting.get(key);
  if (list) list.push(img); else { waiting.set(key, [img]); send({ t: 'unit', key, kind, maker, sig }); }
  return img;
}

// --- doll ---
export interface DollPic { cv: HTMLCanvasElement; ax: number; ay: number }
let dollId = 0;
let cur: DollPics | null = null;
/** All angles of one look, baked from `front` outwards; the last look stays until the next one is asked for */
export class DollPics {
  private pics = new Map<number, DollPic>();
  /** counts up with every new angle */
  version = 0;
  private constructor(readonly key: string) {}
  static of(key: string, look: BodyLook, front: number): DollPics {
    if (cur?.key === key) return cur;
    const steps = [front];
    for (let k = 1; k <= DOLL_STEPS / 2; k++) for (const s of [front + k, front - k]) { const w = ((s % DOLL_STEPS) + DOLL_STEPS) % DOLL_STEPS; if (!steps.includes(w)) steps.push(w); }
    cur = new DollPics(key);
    send({ t: 'doll', id: ++dollId, look, steps });
    return cur;
  }
  put(step: number, p: DollPic): void { this.pics.set(step, p); this.version++; }
  get size(): number { return this.pics.size; }
  /** the angle nearest to `step` that is baked, or null */
  near(step: number): DollPic | null {
    for (let k = 0; k <= DOLL_STEPS / 2; k++) for (const s of [step + k, step - k]) { const p = this.pics.get(((s % DOLL_STEPS) + DOLL_STEPS) % DOLL_STEPS); if (p) return p; }
    return null;
  }
}

/** Browser benchmark: baker on the main thread (time-sliced) and in a module worker, plus WebGL2 texture upload. */
import { runBench } from '../src/art/bench';

const log = document.getElementById('log')!;
const out = (o: unknown) => { log.textContent = JSON.stringify(o, null, 1); };

/** frame intervals while something runs: worst interval and count of intervals over 20 ms */
function watchFrames() {
  const iv: number[] = [];
  let last = performance.now(), on = true;
  const tick = (t: number) => { iv.push(t - last); last = t; if (on) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  return () => { on = false; return { frames: iv.length, worstMs: Math.max(0, ...iv), over20ms: iv.filter((x) => x > 20).length }; };
}

function uploadTimes(pages: { w: number; h: number; data: Uint8Array | ImageBitmap | HTMLCanvasElement }[]) {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  if (!gl) return { error: 'no webgl2' };
  const px = new Uint8Array(4);
  const times: number[] = [];
  for (const p of pages) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const t0 = performance.now();
    if (p.data instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, p.w, p.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, p.data);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.data);
    gl.finish();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // force completion
    times.push(performance.now() - t0);
    gl.deleteTexture(tex);
  }
  return { renderer: gl.getParameter(gl.RENDERER) as string, msPerPage: times.map((t) => +t.toFixed(2)), totalMs: +times.reduce((a, b) => a + b, 0).toFixed(2) };
}

async function mainThread(budgetMs: number) {
  const stop = watchFrames();
  // time-sliced: one budgeted step per animation frame, like the game loop would do
  const r = await new Promise<ReturnType<typeof runBench>>((res) => setTimeout(() => res(runBench(budgetMs, true)), 0));
  const frames = stop();
  const pages = [...r.pages!.lower, ...r.pages!.upper];
  delete r.pages;
  // canvas path: putImageData into a 2D canvas, then upload the canvas
  const t0 = performance.now();
  const canvases = pages.map((p) => {
    const c = document.createElement('canvas'); c.width = p.w; c.height = p.used;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(p.px.buffer as ArrayBuffer, 0, p.w * p.used * 4), p.w, p.used), 0, 0);
    return { w: p.w, h: p.used, data: c };
  });
  const putImageDataMs = performance.now() - t0;
  const upCanvas = uploadTimes(canvases);
  const upRaw = uploadTimes(pages.map((p) => ({ w: p.w, h: p.used, data: new Uint8Array(p.px.buffer, 0, p.w * p.used * 4) })));
  return { r, frames, putImageDataMs, upload: { canvas: upCanvas, rawBytes: upRaw } };
}

/** Same bake, but sliced over animation frames (the real main-thread fallback): returns wall time and jank. */
async function mainSliced(budgetMs: number) {
  const { createBaker } = await import('../src/art/baker');
  const { look } = await import('../src/art/looks');
  const warm = createBaker().bake(look('ferrox', 'blade', 'pulse')); while (!warm.step(1e9));
  const stop = watchFrames();
  const job = createBaker().bake(look('nivex', 'blade', 'pulse'), { budgetMs });
  const t0 = performance.now();
  let first = -1, slices = 0;
  await new Promise<void>((res) => {
    const f = () => { slices++; const done = job.step(); if (first < 0 && job.firstPlayable) first = performance.now() - t0; if (done) res(); else requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  return { wallMs: performance.now() - t0, firstPlayableWallMs: first, slices, frames: stop() };
}

async function worker(budgetMs: number) {
  const stop = watchFrames();
  const t0 = performance.now();
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const msg = await new Promise<any>((res) => { w.onmessage = (e) => res(e.data); w.postMessage({ budgetMs }); });
  const recvMs = performance.timeOrigin + performance.now() - msg.sentAt;
  const roundTripMs = performance.now() - t0;
  const frames = stop();
  w.terminate();
  const upBitmap = uploadTimes(msg.bitmaps.map((b: ImageBitmap) => ({ w: b.width, h: b.height, data: b })));
  const upRaw = uploadTimes(msg.raw.map((p: any) => ({ w: p.w, h: p.h, data: new Uint8Array(p.buf) })));
  return { r: msg.r, roundTripMs, transferMs: recvMs, rawPrepMs: msg.rawPrepMs, bitmapPrepMs: msg.bitmapPrepMs, frames, upload: { bitmap: upBitmap, rawBytes: upRaw } };
}

(window as any).__run = async (mode: string, budgetMs = 4) => {
  const res = mode === 'main' ? await mainThread(budgetMs) : mode === 'sliced' ? await mainSliced(budgetMs) : await worker(budgetMs);
  out(res);
  return res;
};
log.textContent = 'ready';

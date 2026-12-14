/// <reference lib="webworker" />
/** Module worker: runs the same benchmark, sends the atlas pages back as transferred ArrayBuffers and ImageBitmaps. */
import { runBench } from '../src/art/bench';

self.onmessage = async (e: MessageEvent<{ budgetMs: number }>) => {
  const r = runBench(e.data.budgetMs, true);
  const pages = [...r.pages!.lower, ...r.pages!.upper];
  delete r.pages;
  // (a) raw RGBA cut to the used height, transferred (zero copy)
  const t0 = performance.now();
  const raw = pages.map((p) => ({ w: p.w, h: p.used, buf: p.px.slice(0, p.w * p.used).buffer }));
  const rawPrepMs = performance.now() - t0;
  // (b) ImageBitmap made in the worker (createImageBitmap from ImageData), transferred
  const t1 = performance.now();
  const bitmaps: ImageBitmap[] = [];
  for (const p of raw) bitmaps.push(await createImageBitmap(new ImageData(new Uint8ClampedArray(p.buf.slice(0)), p.w, p.h)));
  const bitmapPrepMs = performance.now() - t1;
  (self as unknown as Worker).postMessage({ r, raw, bitmaps, rawPrepMs, bitmapPrepMs, sentAt: performance.timeOrigin + performance.now() }, [...raw.map((p) => p.buf), ...bitmaps]);
};

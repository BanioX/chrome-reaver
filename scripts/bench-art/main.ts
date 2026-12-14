/** Browser bench page for npm run bench:art (built by scripts/bench-art.mjs). */
import { LookAtlas, createBakeWorker, type PageMsg } from '../../src/art/atlas';
import { SAMPLE_LOOKS, STARTER_LOOK } from '../../src/art/looks';

interface Result { mode: string; firstPlayableMs: number; doneMs: number; longestFrameMs: number; framesOver20: number; frames: number; pages: number; usedWorker: boolean }

function run(mode: 'worker' | 'main'): Promise<Result> {
  return new Promise((res) => {
    const uploads: PageMsg[] = [];
    let pages = 0;
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 1024;
    const g = cv.getContext('2d')!;
    const t0 = performance.now();
    let first = -1;
    const atlas = new LookAtlas({
      worker: mode === 'worker' ? createBakeWorker : null,
      onPage: (p) => uploads.push(p),
      onReady: () => { if (first < 0) first = performance.now() - t0; },
    });
    atlas.request(mode === 'worker' ? SAMPLE_LOOKS.mixed : SAMPLE_LOOKS.nivex);
    const iv: number[] = [];
    let last = performance.now();
    const tick = (now: number) => {
      iv.push(now - last); last = now;
      const p = uploads.shift(); // one page upload per frame, like the renderer
      if (p) { g.putImageData(new ImageData(new Uint8ClampedArray(p.data.buffer as ArrayBuffer, p.data.byteOffset, p.w * p.h * 4), p.w, p.h), 0, 0); pages++; }
      if (atlas.baking || uploads.length) requestAnimationFrame(tick);
      else res({ mode, firstPlayableMs: Math.round(first), doneMs: Math.round(performance.now() - t0), longestFrameMs: Math.round(Math.max(...iv.slice(1))), framesOver20: iv.slice(1).filter((x) => x > 20).length, frames: iv.length, pages, usedWorker: atlas.usesWorker });
    };
    requestAnimationFrame(tick);
  });
}

void STARTER_LOOK;
(window as unknown as { __bench: (m: 'worker' | 'main') => Promise<Result> }).__bench = run;
document.getElementById('log')!.textContent = 'ready';

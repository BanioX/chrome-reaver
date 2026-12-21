/**
 * Bildprobe: browser page for scripts/art-probe-bench.mjs. `worker`: one fresh module Worker per Fassung (as the
 * game bakes); `main`: the same bake on the page thread (the CDP CPU throttle only slows the page thread).
 */
import type { FassungId } from '../art-probe-def';
import { bakeFassung, type ProbeTimes } from './bake';

function run(id: FassungId, mode: 'worker' | 'main'): Promise<ProbeTimes> {
  if (mode === 'main') return Promise.resolve(bakeFassung(id));
  return new Promise((res) => {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e) => { w.terminate(); res(e.data); };
    w.postMessage(id);
  });
}
(window as unknown as { __probe: typeof run }).__probe = run;
document.getElementById('log')!.textContent = 'ready';

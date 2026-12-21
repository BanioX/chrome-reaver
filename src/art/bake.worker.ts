/// <reference lib="webworker" />
/**
 * Module Worker of the runtime baker. Messages in: `{ t: 'bake', id, look, sets }`, `{ t: 'cancel', id }`,
 * `{ t: 'foe', id, req }` (E-083: one set of a KILN unit, src/art/foebake.ts; answered with 'set' and 'done').
 * Messages out: `{ t: 'hello' }` once, `{ t: 'set', id, set }` per set (page buffers transferred),
 * `{ t: 'done', id }`, `{ t: 'error', id, msg }`. Sets are served from IndexedDB when present (same art signature),
 * else baked and stored. One set per macrotask, so a newer request cancels the rest of an older one.
 */
import { bakeSet, setKey, type SetId } from './bake';
import { loadSet, saveSet } from './persist';
import type { BodyLook } from './look';
import { bakeFoe, foeSetKey, type FoeReq } from './foebake';

interface Job { id: number; look?: BodyLook; sets: SetId[]; foe?: FoeReq }
const ctx = self as unknown as DedicatedWorkerGlobalScope;
const queue: Job[] = [];
let busy = false;

async function pump(): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    while (queue.length) {
      const job = queue[0];
      if (job.foe) {
        const req = job.foe;
        queue.shift();
        try {
          let s = await loadSet(foeSetKey(req));
          const fresh = !s;
          if (!s) s = bakeFoe(req);
          const keep = fresh ? { ...s, pixels: s.pixels.map((p) => p.slice()) } : null;
          // raw pixels, uploaded through a canvas: an ImageBitmap here drew fire-bright blocks around the units
          ctx.postMessage({ t: 'set', id: job.id, set: s }, s.pixels.map((p) => p.buffer as ArrayBuffer));
          if (keep) await saveSet(keep);
        } catch (e) {
          ctx.postMessage({ t: 'error', id: job.id, msg: String(e) });
        }
        ctx.postMessage({ t: 'done', id: job.id });
        await new Promise((r) => setTimeout(r, 0));
        continue;
      }
      const set = job.sets.shift();
      if (!set) { queue.shift(); ctx.postMessage({ t: 'done', id: job.id }); continue; }
      try {
        let s = await loadSet(setKey(job.look!, set));
        const fresh = !s;
        if (!s) s = bakeSet(job.look!, set);
        const keep = fresh ? { ...s, pixels: s.pixels.map((p) => p.slice()) } : null;
        ctx.postMessage({ t: 'set', id: job.id, set: s }, s.pixels.map((p) => p.buffer as ArrayBuffer));
        if (keep) await saveSet(keep);
      } catch (e) {
        ctx.postMessage({ t: 'error', id: job.id, msg: String(e) });
      }
      await new Promise((r) => setTimeout(r, 0)); // let cancel messages in
    }
  } finally { busy = false; }
}

ctx.onmessage = (e: MessageEvent<{ t: string; id: number; look?: BodyLook; sets?: SetId[]; req?: FoeReq }>) => {
  const m = e.data;
  if (m.t === 'foe' && m.req) { queue.push({ id: m.id, sets: [], foe: m.req }); void pump(); }
  else if (m.t === 'bake' && m.look && m.sets) { queue.push({ id: m.id, look: m.look, sets: [...m.sets] }); void pump(); }
  else if (m.t === 'cancel') { const i = queue.findIndex((j) => j.id === m.id); if (i >= 0) queue[i].sets.length = 0; }
};
ctx.postMessage({ t: 'hello' });

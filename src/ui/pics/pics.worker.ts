/// <reference lib="webworker" />
/**
 * Bakes the workbench pictures off the main thread. In: `{ t: 'doll', id, look, steps }` (a newer one replaces the
 * rest of an older one), `{ t: 'unit', key, kind, maker, sig }`. Out: `{ t: 'hello' }`, `{ t: 'doll', id, step, w,
 * h, ax, ay, px }`, `{ t: 'unit', key, w, h, px }`. One picture per macrotask; unit pictures go first after the
 * doll's front view, because they stand still on screen.
 */
import { dollPic, unitPic } from './bake';
import type { BodyLook } from '../../art/look';

const ctx = self as unknown as DedicatedWorkerGlobalScope;
interface UnitJob { key: string; kind: string; maker: string; sig: boolean }
let doll: { id: number; look: BodyLook; steps: number[]; first: boolean } | null = null;
const units: UnitJob[] = [];
let busy = false;

async function pump(): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    while (units.length || doll?.steps.length) {
      const d = doll;
      if (d?.steps.length && (d.first || !units.length)) {
        d.first = false;
        const step = d.steps.shift()!, r = dollPic(d.look, step), px = r.img.px.slice().buffer;
        ctx.postMessage({ t: 'doll', id: d.id, step, w: r.img.w, h: r.img.h, ax: r.ax, ay: r.ay, px }, [px]);
      } else {
        const u = units.shift()!, img = unitPic(u.kind, u.maker, u.sig), px = img.px.slice().buffer;
        ctx.postMessage({ t: 'unit', key: u.key, w: img.w, h: img.h, px }, [px]);
      }
      await new Promise((r) => setTimeout(r, 0));
    }
  } finally { busy = false; }
}
ctx.onmessage = (e: MessageEvent<{ t: string } & Partial<UnitJob> & { id?: number; look?: BodyLook; steps?: number[] }>) => {
  const m = e.data;
  if (m.t === 'doll') doll = { id: m.id!, look: m.look!, steps: m.steps!, first: true };
  else if (m.t === 'unit') units.push({ key: m.key!, kind: m.kind!, maker: m.maker!, sig: !!m.sig });
  void pump();
};
ctx.postMessage({ t: 'hello' });

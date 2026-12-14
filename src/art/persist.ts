/**
 * Persistence of baked sets in IndexedDB (design 3.5), keyed by set key + art signature. Pages are stored as PNG
 * blobs when OffscreenCanvas can encode them, else as raw RGBA. Works in the Worker and on the main thread; every
 * call fails soft (no IndexedDB, quota, private mode: the set is simply baked again).
 */
import type { BakedSet, SetMeta } from './bake';
import { ART_VERSION } from './look';

declare const __ART_SIG__: string | undefined;
/** Art signature: hash of the src/art sources at build time (vite define), else the art version. */
export const ART_SIG: string = typeof __ART_SIG__ === 'string' ? __ART_SIG__ : `v${ART_VERSION}-dev`;

const DB = 'reaver-art', STORE = 'sets';
interface Row { meta: SetMeta; pages: (Blob | ArrayBuffer)[] }

let dbp: Promise<IDBDatabase | null> | null = null;
function db(): Promise<IDBDatabase | null> {
  if (dbp) return dbp;
  dbp = new Promise((res) => {
    try {
      if (typeof indexedDB === 'undefined') { res(null); return; }
      const rq = indexedDB.open(DB, 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore(STORE);
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => res(null);
    } catch { res(null); }
  });
  return dbp;
}
const idKey = (setKey: string): string => `${setKey}|${ART_SIG}`;

async function encode(w: number, h: number, data: Uint8ClampedArray): Promise<Blob | ArrayBuffer> {
  try {
    if (typeof OffscreenCanvas !== 'undefined') {
      const c = new OffscreenCanvas(w, h);
      c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(data), w, h), 0, 0);
      return await c.convertToBlob({ type: 'image/png' });
    }
  } catch { /* raw below */ }
  return data.slice().buffer;
}
async function decode(w: number, h: number, v: Blob | ArrayBuffer): Promise<Uint8ClampedArray> {
  if (v instanceof ArrayBuffer) return new Uint8ClampedArray(v);
  const bmp = await createImageBitmap(v, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = new OffscreenCanvas(w, h);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0);
  bmp.close();
  return g.getImageData(0, 0, w, h).data;
}

/** Store a baked set (copies the pixels; call before transferring them). */
export async function saveSet(s: BakedSet): Promise<void> {
  try {
    const d = await db();
    if (!d) return;
    const pages = await Promise.all(s.pixels.map((px, i) => encode(s.pages[i].w, s.pages[i].h, px)));
    const meta: SetMeta = { key: s.key, set: s.set, kind: s.kind, dirs: s.dirs, anims: s.anims, frames: s.frames, pages: s.pages };
    await new Promise<void>((res) => {
      const tx = d.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put({ meta, pages } satisfies Row, idKey(s.key));
      tx.oncomplete = () => res(); tx.onerror = () => res(); tx.onabort = () => res();
    });
  } catch { /* fail soft */ }
}

/** Load a set, or null. */
export async function loadSet(setKey: string): Promise<BakedSet | null> {
  try {
    const d = await db();
    if (!d) return null;
    const row = await new Promise<Row | undefined>((res) => {
      const rq = d.transaction(STORE, 'readonly').objectStore(STORE).get(idKey(setKey));
      rq.onsuccess = () => res(rq.result as Row | undefined); rq.onerror = () => res(undefined);
    });
    if (!row) return null;
    const pixels = await Promise.all(row.pages.map((v, i) => decode(row.meta.pages[i].w, row.meta.pages[i].h, v)));
    return { ...row.meta, pixels };
  } catch { return null; }
}

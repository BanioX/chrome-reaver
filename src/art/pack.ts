/**
 * Incremental shelf packer for runtime atlas pages (at most 1024 x 1024). Frames arrive one by one (progressive
 * bake), so there is no global sort; frames of one set have similar heights, which keeps shelves tight. 1 px gutter.
 * Pages are plain RGBA buffers (Uint32 ABGR = ImageData byte order), ready for ImageData / texImage2D. No DOM.
 */
import type { Img } from './voxel';

export const PAGE_MAX = 1024;

export interface AtlasPage { w: number; h: number; px: Uint32Array; /** used height (rows that contain frames) */ used: number; }
export interface Slot { page: number; x: number; y: number; }

export class ShelfPacker {
  readonly pages: AtlasPage[] = [];
  private cx = 0; private cy = 0; private rowH = 0;
  constructor(readonly pageW = PAGE_MAX, readonly pageH = PAGE_MAX) {
    if (pageW > PAGE_MAX || pageH > PAGE_MAX) throw new Error('atlas pages are at most 1024 px');
  }
  add(img: Img): Slot {
    const w = img.w + 1, h = img.h + 1;
    if (w > this.pageW || h > this.pageH) throw new Error(`frame ${img.w}x${img.h} larger than a page`);
    if (!this.pages.length) this.newPage();
    if (this.cx + w > this.pageW) { this.cx = 0; this.cy += this.rowH; this.rowH = 0; }
    if (this.cy + h > this.pageH) this.newPage();
    const pg = this.pages[this.pages.length - 1];
    for (let y = 0; y < img.h; y++) pg.px.set(img.px.subarray(y * img.w, (y + 1) * img.w), (this.cy + y) * pg.w + this.cx);
    const slot = { page: this.pages.length - 1, x: this.cx, y: this.cy };
    this.cx += w; this.rowH = Math.max(this.rowH, h);
    pg.used = Math.max(pg.used, this.cy + h);
    return slot;
  }
  /** Pages cut to their used height (rounded up to 4 rows), as independent RGBA byte buffers (transferable). */
  finish(): { w: number; h: number; data: Uint8ClampedArray }[] {
    return this.pages.map((p) => {
      const h = Math.min(p.h, Math.max(4, Math.ceil(p.used / 4) * 4));
      return { w: p.w, h, data: new Uint8ClampedArray(p.px.slice(0, p.w * h).buffer) };
    });
  }
  private newPage(): void {
    this.pages.push({ w: this.pageW, h: this.pageH, px: new Uint32Array(this.pageW * this.pageH), used: 0 });
    this.cx = 0; this.cy = 0; this.rowH = 0;
  }
}

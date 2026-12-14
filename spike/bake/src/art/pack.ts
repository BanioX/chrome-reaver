/**
 * Incremental shelf packer for runtime atlases. Frames arrive one by one (progressive bake), so there is no global
 * sort; frames of one figure have similar heights, which keeps shelves tight. 1 px gutter like build-art.
 * Pages are plain RGBA (Uint32 ABGR) buffers, ready for ImageData / texImage2D. No DOM.
 */
import type { Img } from './voxel';

export interface AtlasPage { w: number; h: number; px: Uint32Array; /** used height (rows that contain frames) */ used: number; }
export interface Slot { page: number; x: number; y: number; }

export class ShelfPacker {
  readonly pages: AtlasPage[] = [];
  private cx = 0; private cy = 0; private rowH = 0;
  constructor(readonly pageW = 1024, readonly pageH = 1024) {}
  add(img: Img): Slot {
    const w = img.w + 1, h = img.h + 1;
    if (w > this.pageW || h > this.pageH) throw new Error(`frame ${img.w}x${img.h} larger than page`);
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
  private newPage(): void {
    this.pages.push({ w: this.pageW, h: this.pageH, px: new Uint32Array(this.pageW * this.pageH), used: 0 });
    this.cx = 0; this.cy = 0; this.rowH = 0;
  }
}

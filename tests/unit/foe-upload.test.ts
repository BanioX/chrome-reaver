import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The runtime sets of the KILN units once reached the GPU as ImageBitmaps: WebGL does not premultiply those on upload,
// and the units, wrecks and parts were drawn with hard-edged bright blocks. Pages go through a canvas, as Null's do.
describe('upload of runtime sets', () => {
  it('uses no ImageBitmap', () => {
    for (const f of ['src/art/bake.worker.ts', 'src/render/foeatlas.ts', 'src/render/body.ts']) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/createImageBitmap|addImage\(/);
    }
  });
});

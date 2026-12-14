import { describe, it, expect } from 'vitest';
import { Img, outline, pose, rgba, type StackOpts, type StackResult, type Vox } from '../../src/art/voxel';
import { renderStack, renderStackTrimmed } from '../../src/art/raster';
import { FIGURES, STACKS } from '../../src/art/models';
import { HUMAN_ANIMS } from '../../src/art/humanoid';

/*
 * Pixel identity of the fast rasteriser against the original sprite-stacking renderer. The original code is kept
 * here, verbatim, as the reference (it is no longer used anywhere in the game).
 */
const GLOW = 0x02000000;
// ---------------------------------------------------------------- original renderer (reference)
function shade(rgb: number, f: number): number {
  const r = Math.min(255, Math.round(((rgb >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((rgb >> 8) & 255) * f));
  const b = Math.min(255, Math.round((rgb & 255) * f));
  return (r << 16) | (g << 8) | b;
}
/**
 * Sprite-Stacking: Schicht für Schicht von unten nach oben, jede um `angle` gedreht und um 1 Pixel nach oben versetzt.
 * Abtastung rückwärts (Bildpixel → Modellpunkt), daher ohne Löcher bei jedem Winkel.
 * angle in Bogenmass, im Uhrzeigersinn auf dem Bildschirm (y nach unten). Modell-Vorderseite = +x.
 */
function legacyRenderStack(m: Vox, angle: number, o: StackOpts = {}): StackResult {
  const step = o.layerStep ?? 1;
  const diag = Math.ceil(Math.hypot(m.w, m.d)) + 4;
  const H = diag + Math.ceil(m.h * step) + 4;
  const img = new Img(diag, H);
  const depth = new Int16Array(diag * H).fill(-1);
  const cx = diag / 2, cy = diag / 2 + Math.ceil(m.h * step) + 2;
  const mcx = m.w / 2, mcy = m.d / 2;
  const c = Math.cos(-angle), s = Math.sin(-angle);
  const ao = o.ao ?? 0.45;
  const lightA = o.light ?? -2.3; // Richtung, aus der das Licht kommt (Bildschirm)
  const lx = Math.cos(lightA), ly = Math.sin(lightA);
  for (let z = 0; z < m.h; z++) {
    const off = Math.round(z * step);
    const zf = 1 - ao + ao * (m.h > 1 ? z / (m.h - 1) : 1);
    for (let py = 0; py < diag; py++) for (let px = 0; px < diag; px++) {
      const dx = px + 0.5 - diag / 2, dy = py + 0.5 - diag / 2;
      const mx = Math.floor(dx * c - dy * s + mcx), my = Math.floor(dx * s + dy * c + mcy);
      if (mx < 0 || my < 0 || mx >= m.w || my >= m.d) continue;
      const v = m.data[mx + my * m.w + z * m.w * m.d];
      if (!v) continue;
      const sy = Math.round(cy - diag / 2 + py - off);
      const sx = px;
      const i = sy * diag + sx;
      if (sy < 0 || sy >= H) continue;
      if (depth[i] > z) continue;
      depth[i] = z;
      const rgb = v & 0xffffff;
      if (v & GLOW) { img.px[i] = rgba(rgb); continue; }
      // Oberseite (darüber leer) hell, Wände je nach Ausrichtung zum Licht
      const top = z === m.h - 1 || !m.data[mx + my * m.w + (z + 1) * m.w * m.d];
      let f = zf;
      if (top) f *= 1.08;
      else {
        // Wand: Nachbarn in Bildschirm-Richtungen prüfen → grobe Normale
        let nx = 0, ny = 0;
        const probe = (sxo: number, syo: number) => {
          const ddx = dx + sxo, ddy = dy + syo;
          const qx = Math.floor(ddx * c - ddy * s + mcx), qy = Math.floor(ddx * s + ddy * c + mcy);
          return qx < 0 || qy < 0 || qx >= m.w || qy >= m.d || !m.data[qx + qy * m.w + z * m.w * m.d];
        };
        if (probe(1, 0)) nx += 1; if (probe(-1, 0)) nx -= 1; if (probe(0, 1)) ny += 1; if (probe(0, -1)) ny -= 1;
        const dot = nx * lx + ny * ly;
        f *= 0.74 + 0.16 * dot;
      }
      img.px[i] = rgba(shade(rgb, f));
    }
  }
  if (o.outline) outline(img, o.outline);
  return { img, ax: cx, ay: cy };
}


// ---------------------------------------------------------------- tests
const same = (a: StackResult, b: StackResult): boolean =>
  a.img.w === b.img.w && a.img.h === b.img.h && a.ax === b.ax && a.ay === b.ay && a.img.px.every((v, i) => v === b.img.px[i]);

describe('raster: pixel identity with the original renderer', () => {
  const stacks = Object.entries(STACKS).slice(0, 6);
  it.each(stacks.map(([id]) => id))('stack %s at 8 angles, with and without outline', (id) => {
    const vox = STACKS[id].build();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.13;
      for (const o of [{ outline: 0x05060c, ao: 0.4 }, { ao: 0.2, light: 1 }] as StackOpts[]) expect(same(renderStack(vox, a, o), legacyRenderStack(vox, a, o))).toBe(true);
    }
  });
  it('posed figures (three animations, 16 directions)', () => {
    const fig = Object.values(FIGURES)[0];
    const rig = fig.rig();
    for (const an of ['idle', 'run', 'atk1']) {
      const { vox } = pose(rig, HUMAN_ANIMS[an][0]);
      for (let d = 0; d < 16; d++) {
        const a = (d / 16) * Math.PI * 2;
        expect(same(renderStack(vox, a, { outline: 0x05060c, ao: 0.3 }), legacyRenderStack(vox, a, { outline: 0x05060c, ao: 0.3 }))).toBe(true);
      }
    }
  });
  it('trimmed variant equals render + trim', () => {
    const vox = Object.values(STACKS)[1].build();
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1;
      const full = legacyRenderStack(vox, a, { outline: 0x05060c });
      const t = full.img.trim(1);
      const r = renderStackTrimmed(vox, a, { outline: 0x05060c });
      expect([r.img.w, r.img.h, r.ax, r.ay]).toEqual([t.img.w, t.img.h, full.ax - t.ox, full.ay - t.oy]);
      expect(r.img.px.every((v, k) => v === t.img.px[k])).toBe(true);
    }
  });
});

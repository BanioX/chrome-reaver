#!/usr/bin/env node
/**
 * Bilder der Figuren im Vergleich (E-083, Regel 11 im gamedev-Regelbuch: keine Bildfehler): Null und je ein Gegner
 * jedes Typs (normal und Elite) in einer Reihe, auf jeder Bildstufe (high, medium, low), bei 844x390 und 1280x720.
 * Je Bild: der Ausschnitt in Originalgrösse, 4fach vergrössert (ohne Glätten) und 4fach mit starkem Kontrast.
 * Dazu Abriss-Reihen: der Schlitzer mit jedem einzelnen abgerissenen Teil (Kopf zuerst usw.).
 *
 *   npm run build && node scripts/shots-figures.mjs --out media/shots/gegner-technik/nachher [--dist dir] [--port 5294]
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const argv = process.argv;
const opt = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const DIST = opt('--dist', '');
const OUT = opt('--out', 'media/shots/gegner-technik/nachher');
const PORT = Number(opt('--port', 5294));
const QS = opt('--q', 'high,medium,low').split(',');
const ROOT = new URL('..', import.meta.url).pathname;
const SIZES = [
  ['844x390', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }],
  ['1280x720', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }],
];
/** row of units right of Null: [kind, variant, elite, partMask] */
const ROW = [['slasher', 0, false, 0], ['slasher', 2, true, 0], ['gunner', 0, false, 0], ['shield_guard', 1, false, 0], ['kamikaze', 0, false, 0], ['ram_drone', 0, false, 0]];
/** tear row: the slasher with each single part torn (weapon arm, torso, head) and all of them */
const TEARS = [['slasher', 0, false, 0], ['slasher', 0, false, 1], ['slasher', 0, false, 2], ['slasher', 0, false, 4], ['slasher', 0, false, 6], ['gunner', 2, false, 4], ['shield_guard', 0, false, 2]];

async function scene(page, row) {
  return page.evaluate(async (row) => {
    const r = window.reaver, w = r.world, rend = r.scene.rend, p = w.player;
    const raf = () => new Promise((res) => requestAnimationFrame(() => res()));
    for (const e of w.enemies) if (e.alive) { e.alive = false; rend.fv?.hide?.(e.idx); }
    for (let i = 0; i < 6; i++) await raf();
    const list = [];
    row.forEach(([id, v, elite, mask], i) => {
      const e = w.spawnEnemy(id, p.x + 30 + i * 30, p.y - 2, { variant: v, elite, spawnT: 0 });
      if (e) { e.partMask = mask; e.tears = 0; list.push(e); }
    });
    // humanoids: wait until the runtime sets draw them all (E-083); then a few frames in place
    const hum = list.filter((e) => e.def.id !== 'ram_drone' && e.def.id !== 'repair_drone');
    for (let f = 0, t0 = performance.now(); performance.now() - t0 < 60000 && r.foes && hum.some((e) => rend.eImg[e.idx]?.texture?.key === 'cast'); f++) {
      list.forEach((e, i) => { e.x = p.x + 30 + i * 30; e.y = p.y - 2; e.vx = e.vy = 0; e.atkCd = 9; e.speed = 0; });
      await raf();
    }
    for (let f = 0; f < 12; f++) {
      list.forEach((e, i) => { e.x = p.x + 30 + i * 30; e.y = p.y - 2; e.vx = e.vy = 0; e.face = Math.PI / 2; e.atkCd = 9; e.state = 'idle'; e.st = 0; e.speed = 0; e.staggerT = 0; e.flinch = 0; });
      p.face = Math.PI / 2; p.aim = Math.PI / 2;
      await raf();
    }
    // screen box of Null and the row (CSS px)
    const cv = r.scene.game.canvas.getBoundingClientRect(), k = rend.zoom * cv.width / rend.screenW;
    const figs = rend.figures();
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const f of figs) { x0 = Math.min(x0, f.x0); y0 = Math.min(y0, f.y0); x1 = Math.max(x1, f.x1); y1 = Math.max(y1, f.y1); }
    const cx = cv.left + cv.width / 2, cy = cv.top + cv.height / 2;
    return { x: cx + x0 * k - 12, y: cy + y0 * k - 12, w: (x1 - x0) * k + 24, h: (y1 - y0) * k + 24 };
  }, row);
}

async function enlarge(browser, png, file, contrast) {
  const page = await browser.newPage();
  try {
    await page.setContent('<canvas id=c></canvas>');
    const b64 = png.toString('base64');
    const dims = await page.evaluate(async ([b64, contrast]) => {
      const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
      const c = document.getElementById('c'); c.width = im.width * 4; c.height = im.height * 4;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      if (contrast) g.filter = 'contrast(2.2) brightness(1.6)';
      g.drawImage(im, 0, 0, c.width, c.height);
      return [c.width, c.height];
    }, [b64, contrast]);
    await page.setViewportSize({ width: Math.min(4000, dims[0]), height: Math.min(4000, dims[1]) });
    await page.locator('#c').screenshot({ path: file });
  } finally { await page.close(); }
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const { preview } = await import('vite');
  const server = await preview({ root: ROOT, configFile: ROOT + 'vite.config.ts', logLevel: 'warn', preview: { port: PORT, strictPort: true }, ...(DIST ? { build: { outDir: DIST } } : {}) });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const [label, ctxOpts] of SIZES) for (const q of QS) {
      const ctx = await browser.newContext({ locale: 'de-DE', ...ctxOpts });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${PORT}/?play&safe&seed=4&q=${q}`);
      await page.waitForFunction(() => !!window.reaver?.world?.player && !!window.reaver.scene?.rend?.pv?.ok, null, { timeout: 90_000 });
      for (const [name, row] of [['reihe', ROW], ['abriss', TEARS]]) {
        const clip = await scene(page, row);
        const vp = page.viewportSize();
        clip.x = Math.max(0, clip.x); clip.y = Math.max(0, clip.y); clip.w = Math.min(vp.width - clip.x, clip.w); clip.h = Math.min(vp.height - clip.y, clip.h);
        const base = `${OUT}/${name}-${label}-${q}`;
        const png = await page.screenshot({ clip: { x: clip.x, y: clip.y, width: clip.w, height: clip.h } });
        await page.screenshot({ path: `${base}-ganz.png` });
        await enlarge(browser, png, `${base}-x4.png`, false);
        await enlarge(browser, png, `${base}-x4-kontrast.png`, true);
        console.log(base);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    await new Promise((res) => server.httpServer.close(res));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });

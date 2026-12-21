#!/usr/bin/env node
/**
 * Grösse der Figuren auf dem Schirm (E-083): Null und jeder Gegnertyp (jede Ausführung, normal und Elite), in
 * CSS-Bildpunkten, bei 844x390 (Touch) und 1280x720. Braucht einen Build (dist/), startet vite preview.
 *
 *   npm run build && npm run measure:figures [-- --port 5293 --dist dir --q high]
 *
 * Gemessen wird der deckende Inhalt der gezeichneten Körperbilder (ohne Waffen, Schatten, Ring), im Stand (idle),
 * die Figuren stehen über Null und schauen zu ihm, also zur Kamera. Ausgabe: eine Zeile je Figur und Grösse,
 * Höhe und Breite in Bildpunkten und das Verhältnis zur Höhe von Null.
 */
import { chromium } from '@playwright/test';

const argv = process.argv;
const opt = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const DIST = opt('--dist', '');
const PORT = Number(opt('--port', 5293)), Q = opt('--q', 'high');
const ROOT = new URL('..', import.meta.url).pathname;
const SIZES = [
  ['844x390', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }],
  ['1280x720', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }],
];

async function measure(browser, [label, ctxOpts]) {
  const ctx = await browser.newContext({ locale: 'de-DE', ...ctxOpts });
  const page = await ctx.newPage();
  try {
    await page.goto(`http://127.0.0.1:${PORT}/?play&safe&seed=4&q=${Q}`);
    await page.waitForFunction(() => !!window.reaver?.world?.player && !!window.reaver.scene?.rend?.pv?.ok, null, { timeout: 90_000 });
    return await page.evaluate(async () => {
      const r = window.reaver, w = r.world, rend = r.scene.rend, p = w.player;
      const raf = () => new Promise((res) => requestAnimationFrame(() => res()));
      // the room empty: every unit leaves, the player stands
      for (const e of w.enemies) if (e.alive) { e.alive = false; rend.fv?.hide?.(e.idx); }
      w.spawnWaves = () => {};
      for (let i = 0; i < 20; i++) await raf();
      const cv = r.scene.game.canvas.getBoundingClientRect();
      const css = cv.width / rend.screenW;
      const k = () => rend.zoom * css;
      const box = (b) => ({ h: (b.y1 - b.y0) * k(), w: (b.x1 - b.x0) * k() });
      // Null: lower and upper (or the full image) in idle
      const nb = rend.figures().filter((f) => f.depth >= rend.pv.body.lower.depth - 0.1 && f.depth <= rend.pv.body.upper.depth + 0.1);
      const u = nb.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
      const out = [{ who: 'Null', ...box(u) }];
      // variants per kind (src/art/cast/enemies.ts, HUMANOIDS; drones have one)
      const NV = { slasher: 5, gunner: 4, shield_guard: 2, kamikaze: 2, ram_drone: 1, repair_drone: 1 };
      for (const [id, nv] of Object.entries(NV)) {
        for (const elite of [false, true]) {
          for (let v = 0; v < nv; v++) {
            const e = w.spawnEnemy(id, p.x + 10, p.y - 60, { variant: v, elite, spawnT: 0 });
            if (!e) continue;
            const hs = [], ws = [];
            // humanoids: wait until the runtime set draws them (E-083; the cast atlas stands in meanwhile)
            const img = () => rend.eImg[e.idx];
            for (let f = 0, t0 = performance.now(); performance.now() - t0 < 30000 && r.foes && id !== 'ram_drone' && id !== 'repair_drone' && img()?.texture?.key === 'cast'; f++) {
              e.x = p.x + 10; e.y = p.y - 60; e.vx = e.vy = 0; e.atkCd = 9; e.speed = 0;
              await raf();
            }
            for (let f = 0; f < 8; f++) {
              e.x = p.x + 10; e.y = p.y - 60; e.vx = e.vy = 0; e.face = Math.PI / 2; e.atkCd = 9; e.state = 'idle'; e.st = 0; e.speed = 0;
              await raf();
              const fig = rend.foeFigure(e.idx);
              if (fig) { const b = rend.foeScreenBox(e.idx); hs.push((b.y1 - b.y0) * k()); ws.push((b.x1 - b.x0) * k()); }
            }
            e.alive = false; rend.fv?.hide?.(e.idx);
            await raf();
            hs.sort((a, b) => a - b); ws.sort((a, b) => a - b);
            if (hs.length) out.push({ who: `${id}${elite ? ' Elite' : ''} v${v}`, h: hs[hs.length >> 1], w: ws[ws.length >> 1], scale: e.scale, src: img()?.texture?.key === 'cast' ? 'cast' : 'lauf' });
          }
        }
      }
      return { zoom: rend.zoom, css, out };
    });
  } finally { await ctx.close(); }
}

async function main() {
  const { preview } = await import('vite');
  const server = await preview({ root: ROOT, configFile: ROOT + 'vite.config.ts', logLevel: 'warn', preview: { port: PORT, strictPort: true }, ...(DIST ? { build: { outDir: DIST } } : {}) });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const s of SIZES) {
      const m = await measure(browser, s);
      const nh = m.out[0].h;
      console.log(`== ${s[0]} (Kamera-Zoom ${m.zoom.toFixed(2)}, CSS je Spielpunkt ${m.css.toFixed(3)})`);
      for (const o of m.out) console.log(`${o.who.padEnd(24)} Höhe ${o.h.toFixed(1).padStart(6)} px  Breite ${o.w.toFixed(1).padStart(6)} px  zu Null ${(o.h / nh).toFixed(2)}${o.src ? '  ' + o.src : ''}`);
    }
  } finally {
    await browser.close();
    await new Promise((res) => server.httpServer.close(res));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });

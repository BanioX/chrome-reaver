#!/usr/bin/env node
/**
 * Stress measurement (design 8, report only, does not gate): ?stress (120 enemies, 600 projectiles, player immune)
 * at 932x430 in Chromium with CDP CPU throttling x4. Prints p50/p95 frame ms, p95 step ms per frame, ticks and
 * the counts on screen. Needs a build (dist/); serves it with vite preview on its own port.
 *
 *   npm run build && node scripts/stress.mjs [--port 5253] [--seconds 8] [--rate 4]
 * Software GL only reports: the numbers of a real phone differ.
 */
import { chromium } from '@playwright/test';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const PORT = arg('--port', 5253), SECONDS = arg('--seconds', 8), RATE = arg('--rate', 4);
/** --q high|low forces the render quality (default: automatic, "low" under a software renderer) */
const Q = (() => { const i = process.argv.indexOf('--q'); return i > 0 ? process.argv[i + 1] : ''; })();
const ROOT = new URL('..', import.meta.url).pathname;

const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };

async function main() {
  const { preview } = await import('vite');
  const server = await preview({ root: ROOT, configFile: ROOT + 'vite.config.ts', logLevel: 'warn', preview: { port: PORT, strictPort: true } });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 932, height: 430 }, deviceScaleFactor: 1 });
    const cdp = await page.context().newCDPSession(page);
    await page.goto(`http://127.0.0.1:${PORT}/?stress&seed=5${Q ? '&q=' + Q : ''}`);
    await page.waitForFunction(() => window.reaver && window.reaver.scene && window.reaver.world, null, { timeout: 60000 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    await page.waitForTimeout(3000);
    await page.evaluate(() => { window.reaver.scene.perf.n = 0; });
    await page.waitForTimeout(SECONDS * 1000);
    const r = await page.evaluate(() => {
      const s = window.reaver.scene, w = s.world, n = Math.min(600, s.perf.n);
      return { quality: window.reaver.quality, renderer: window.reaver.renderer, upd: Array.from(s.perf.upd.slice(0, n)), rnd: Array.from(s.perf.rnd.slice(0, n)), frame: Array.from(s.perf.frame.slice(0, n)), step: Array.from(s.perf.step.slice(0, n)), enemies: w.alive, projs: w.projPool.n, particles: s.rend.parts.alive, lights: s.rend.projLights, ticks: s.ticksLast };
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const out = {
      size: '932x430', quality: r.quality, renderer: r.renderer, throttle: RATE, frames: r.frame.length,
      realFps: +(r.frame.length / (r.frame.reduce((a, b) => a + b, 0) / 1000)).toFixed(1),
      updateMs: { p50: +pct(r.upd, 0.5).toFixed(2), p95: +pct(r.upd, 0.95).toFixed(2) },
      renderMs: { p50: +pct(r.rnd, 0.5).toFixed(2), p95: +pct(r.rnd, 0.95).toFixed(2) },
      frameMs: { p50: +pct(r.frame, 0.5).toFixed(2), p95: +pct(r.frame, 0.95).toFixed(2) },
      stepMsPerFrame: { p50: +pct(r.step, 0.5).toFixed(2), p95: +pct(r.step, 0.95).toFixed(2) },
      enemies: r.enemies, projectiles: r.projs, particles: r.particles, projLights: r.lights,
    };
    console.log(JSON.stringify(out, null, 1));
  } finally {
    await browser.close();
    await new Promise((res) => server.httpServer.close(res));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });

#!/usr/bin/env node
/**
 * Main-thread cost per frame of the stress scene (?stress: 120 enemies, 600 projectiles, player immune), measured in
 * real time. Needs a build (dist/); serves it with vite preview. Chromium with SwiftShader (software GL, like CI).
 *
 *   npm run build && npm run bench:frame [-- --port 5291 --frames 150 --q low --cases phone1,phone4,desk1,desk4 --hidden --dist dir --scene stress|bot]
 * `--scene bot`: a normal room, the bot plays (the budget of 16.7 ms per frame holds here, E-069), instead of ?stress.
 *
 * Per case: update (Phaser prestep -> prerender: input, logic ticks, sprite updates), of it renderer.update (sprite
 * and effect updates) and the logic step, render (prerender -> postrender: Phaser's draw call), each p50 / p95 in ms,
 * the real frame rate (requestAnimationFrame callbacks over performance.now()) and the counts on screen.
 * "at 1 tick" is update + render of the same frames with the logic step counted once: a slow frame here runs up to
 * MAX_TICKS_PER_FRAME logic ticks to catch up, a device at 60 fps runs one per frame.
 * SwiftShader rasterises on the CPU: the real fps say nothing about a phone GPU, the main-thread ms do.
 */
import { chromium } from '@playwright/test';

const argv = process.argv;
const opt = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const HIDE = argv.includes('--hidden');
/** --dist <dir>: serve another build (compare two builds) */
const DIST = opt('--dist', '');
const SCENE = opt('--scene', 'stress');
const PORT = Number(opt('--port', 5291)), FRAMES = Number(opt('--frames', 150)), Q = opt('--q', 'low');
const ROOT = new URL('..', import.meta.url).pathname;
const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 };
const DESK = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 };
const ALL = { phone1: ['844x390 touch', PHONE, 1], phone4: ['844x390 touch', PHONE, 4], desk1: ['1280x720', DESK, 1], desk4: ['1280x720', DESK, 4] };
const CASES = opt('--cases', 'phone1,phone4,desk1,desk4').split(',').map((k) => ALL[k]).filter(Boolean);

async function measure(browser, [size, ctxOpts, rate]) {
  const ctx = await browser.newContext({ locale: 'de-DE', ...ctxOpts });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  try {
    await page.goto(`http://127.0.0.1:${PORT}/?${SCENE === 'bot' ? 'bot' : 'stress'}&seed=4${Q ? '&q=' + Q : ''}`);
    await page.waitForFunction(() => !!window.reaver?.world?.player && !!window.reaver.scene?.rend, null, { timeout: 90_000 });
    if (rate > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    // warm-up: the stress scene is full
    if (SCENE === 'bot') await page.waitForFunction(() => window.reaver.world.alive >= 2, null, { timeout: 60_000, polling: 250 }).catch(() => {});
    else await page.waitForFunction(() => window.reaver.world.alive >= 100 && window.reaver.world.projPool.n >= 400, null, { timeout: 180_000, polling: 250 }).catch(() => {});
    // --hidden: the canvas is not shown, so the software GPU process does not rasterise and present it; what stays is
    // the main thread's own cost without back-pressure from the GPU process (the number a real GPU would leave)
    if (HIDE) await page.evaluate(() => { document.querySelector('canvas').style.visibility = 'hidden'; });
    const m = await page.evaluate((N) => new Promise((res) => {
      const r = window.reaver, s = r.scene, g = s.game;
      const upd = [], ren = [], rup = [], step = [], frame = [], ticks = [], one = [];
      let t0 = 0, t1 = 0, warm = 30, last = -1, rendT = 0;
      const orig = s.rend.update;
      s.rend.update = function (dt) { const a = performance.now(); orig.call(this, dt); rendT = performance.now() - a; };
      const pre = () => { t0 = performance.now(); };
      const prr = () => { t1 = performance.now(); };
      const post = () => {
        const now = performance.now();
        if (warm > 0) { warm--; last = now; return; }
        const st0 = s.perf.step[(s.perf.n + 599) % 600], tk = s.ticksLast;
        upd.push(t1 - t0); ren.push(now - t1); rup.push(rendT); step.push(st0); ticks.push(tk);
        // the same frame with exactly one logic tick (what a 60 fps device runs): slow frames here run several
        one.push(t1 - t0 - st0 + (tk > 0 ? st0 / tk : 0) + (now - t1));
        frame.push(now - last); last = now;
        if (upd.length >= N) {
          g.events.off('prestep', pre); g.events.off('prerender', prr); g.events.off('postrender', post);
          s.rend.update = orig;
          const st = (a) => { const b = a.slice().sort((x, y) => x - y); const q = (p) => +b[Math.min(b.length - 1, Math.floor(b.length * p))].toFixed(2); return { p50: q(0.5), p95: q(0.95) }; };
          const tot = upd.map((u, i) => u + ren[i]);
          const list = s.children.list;
          let vis = 0; for (const o of list) if (o.visible) vis++;
          res({ frames: N, realFps: +(N / (frame.reduce((a, b) => a + b, 0) / 1000)).toFixed(1), total: st(tot), oneTick: st(one), ticks: +(ticks.reduce((a, b) => a + b, 0) / ticks.length).toFixed(2), update: st(upd), rendUpdate: st(rup), step: st(step), render: st(ren),
            objects: list.length, visible: vis, enemies: r.world.alive, projectiles: r.world.projPool.n, particles: s.rend.parts.alive, quality: r.quality });
        }
      };
      g.events.on('prestep', pre); g.events.on('prerender', prr); g.events.on('postrender', post);
    }), FRAMES);
    return { size: size + (HIDE ? ' hidden' : '') + (SCENE === 'bot' ? ' bot' : ''), throttle: rate + 'x', ...m };
  } finally {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
    await ctx.close();
  }
}

async function main() {
  const { preview } = await import('vite');
  const server = await preview({ root: ROOT, configFile: ROOT + 'vite.config.ts', logLevel: 'warn', preview: { port: PORT, strictPort: true }, ...(DIST ? { build: { outDir: DIST } } : {}) });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const c of CASES) {
      const m = await measure(browser, c);
      const f = (o) => `${o.p50}/${o.p95}`;
      console.log(`${m.size.padEnd(14)} cpu ${m.throttle}  q ${m.quality}  fps ${m.realFps}  upd+rnd ${f(m.total)}  at 1 tick ${f(m.oneTick)}  ticks/frame ${m.ticks}  update ${f(m.update)} (rend.update ${f(m.rendUpdate)}, step ${f(m.step)})  render ${f(m.render)}  objects ${m.objects} visible ${m.visible}  enemies ${m.enemies} projs ${m.projectiles} parts ${m.particles}  [p50/p95 ms, ${m.frames} frames]`);
    }
  } finally {
    await browser.close();
    await new Promise((res) => server.httpServer.close(res));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });

// Runs the browser benchmark in headless Chromium: main thread, time-sliced main thread, module worker; each at
// CPU throttling 1x and 4x (CDP Emulation.setCPUThrottlingRate). Starts and stops its own Vite dev server.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');

const PORT = 5317;
const MODES_TAG = () => (process.argv[2] ?? 'all').replace(/,/g, '-') + '-' + (process.argv[3] ?? '1-4').replace(/,/g, '-');
const vite = spawn('node_modules/.bin/vite', [ '--port', String(PORT), '--strictPort'], { cwd: new URL('..', import.meta.url).pathname, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((res, rej) => { vite.stdout.on('data', (d) => { if (String(d).includes('Local')) res(); }); vite.on('exit', rej); setTimeout(() => rej(new Error('vite start timeout')), 30000); });
console.log('vite up');
const results = {};
try {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const MODES = (process.argv[2] ?? 'main,sliced,worker').split(','), RATES = (process.argv[3] ?? '1,4').split(',').map(Number), N = Number(process.argv[4] ?? 3);
  for (const rate of RATES) for (const mode of MODES) {
    const runs = [];
    for (let i = 0; i < N; i++) {
      const page = await browser.newPage();
      page.on('pageerror', (e) => console.error('pageerror', e));
      await page.goto(`http://localhost:${PORT}/`);
      await page.waitForFunction(() => document.getElementById('log')?.textContent === 'ready');
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate });
      console.log('run', mode, rate, i);
      runs.push(await page.evaluate(([m]) => window.__run(m, 4), [mode]));
      await page.close();
    }
    results[`${mode}@${rate}x`] = runs;
    const pick = (r) => (r.r ? { cold: r.r.coldMs, total: r.r.totalMs, first: r.r.firstPlayableMs, upper: r.r.upperRebakeMs } : { wall: r.wallMs, first: r.firstPlayableWallMs, slices: r.slices });
    console.log(mode, rate + 'x', JSON.stringify(runs.map(pick)), 'frames', JSON.stringify(runs.map((r) => r.frames)));
  }
  await browser.close();
} finally {
  vite.kill('SIGTERM');
}
writeFileSync(new URL(`../out/browser-${MODES_TAG()}.json`, import.meta.url).pathname, JSON.stringify(results, null, 1));
process.exit(0);

// Browser part of the Bildprobe measurements (Teil 1.1): builds scripts/art-probe-bench/ with Vite, serves it on
// port 5222, Chromium (SwiftShader) with 4x CPU throttle (CDP, page thread) and a module Worker: whole look and
// part swap (another head: both stance sets until the look switches, then the full-body set). Prints the numbers.
// Usage: node scripts/art-probe-bench.mjs [A,B,C,D,D2]
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ids = (process.argv[2] ?? 'A,B,C,D,D2').split(',');
const out = mkdtempSync(join(tmpdir(), 'art-probe-'));
await build({ configFile: false, root: 'scripts/art-probe-bench', base: './', logLevel: 'error', worker: { format: 'es' }, build: { outDir: out, emptyOutDir: true, target: 'es2022' } });
const server = await preview({ configFile: false, root: 'scripts/art-probe-bench', logLevel: 'error', preview: { port: 5222, strictPort: true }, build: { outDir: out } });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  const cdp = await page.context().newCDPSession(page);
  await page.goto('http://localhost:5222/index.html');
  await page.waitForFunction(() => document.getElementById('log')?.textContent === 'ready');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  // the CDP throttle slows the page thread only (a Worker runs at full speed): the throttled numbers come from the
  // same bake on the page thread, the Worker numbers show the unthrottled time in the game's path
  for (const id of ids) for (const mode of ['main', 'worker']) {
    const r = await page.evaluate(([x, m]) => window.__probe(x, m), [id, mode]);
    console.log(`Chromium ${mode === 'main' ? 'Seiten-Thread, CPU-Drossel 4x' : 'Worker, ohne Drossel'}, Fassung ${id}: ganzer Bau ${r.fullMs} ms, Teiletausch (bis das neue Bild steht) ${r.swapMs} ms, danach Aktionen und Ganzkoerper ${r.swapFullMs} ms`);
  }
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}

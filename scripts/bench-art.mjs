// Browser part of npm run bench:art: builds scripts/bench-art/ with Vite, serves it on port 5221, opens Chromium with
// 4x CPU throttle (CDP) and measures the runtime atlas: Worker and main-thread fallback. Prints the numbers.
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = mkdtempSync(join(tmpdir(), 'bench-art-'));
await build({ configFile: false, root: 'scripts/bench-art', base: './', logLevel: 'error', worker: { format: 'es' }, build: { outDir: out, emptyOutDir: true, target: 'es2022' } });
const server = await preview({ configFile: false, root: 'scripts/bench-art', logLevel: 'error', preview: { port: 5221, strictPort: true }, build: { outDir: out } });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const mode of ['worker', 'main']) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto('http://localhost:5221/index.html');
    await page.waitForFunction(() => document.getElementById('log')?.textContent === 'ready');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const r = await page.evaluate((m) => window.__bench(m), mode);
    console.log(`Chromium, 4x CPU throttle, ${mode === 'worker' ? 'Worker' : 'main-thread fallback'}: first playable ${r.firstPlayableMs} ms (target <= 1000), full look ${r.doneMs} ms, longest frame ${r.longestFrameMs} ms, frames over 20 ms: ${r.framesOver20} of ${r.frames}, pages uploaded ${r.pages}, worker used: ${r.usedWorker}`);
    await ctx.close();
  }
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}

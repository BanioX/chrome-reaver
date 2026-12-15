#!/usr/bin/env node
/**
 * Bildergalerie aus dem echten Spiel: PNG in media/shots/ (Titel, Hangar, Kampf, Stresstest) in zwei Grössen:
 * 1280x720 (Desktop) und 844x390 (Handy quer, mit Touch-Steuerung).
 *
 *   npm run shots
 *
 * Startet einen eigenen Vite-Dev-Server (Port 5192, ohne HMR) und Chromium mit Software-WebGL und stoppt beides am Ende.
 * Jede Szene wird mit festem Startwert aufgebaut, darum sehen die Bilder bei jedem Lauf fast gleich aus (bis auf Zufall im Kampf).
 * Ist ffmpeg vorhanden, werden die PNG auf eine Palette von 128 Farben verkleinert (Dateien bleiben klein).
 */
import { mkdirSync, rmSync, statSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = join(ROOT, 'media', 'shots');
const TMP = join(ROOT, 'shots');
const PORT = 5192;
const BASE = `http://127.0.0.1:${PORT}`;

const SIZES = [
  { id: 'desktop', width: 1280, height: 720, touch: false },
  { id: 'phone', width: 844, height: 390, touch: true },
];

/** Szenen: Name, Adresse, Aufbau im Browser */
const SCENES = [
  { id: 'title' },
  { id: 'hangar', menu: 'hangar' },
  { id: 'arena', url: '/?bot&seed=21', wait: 14 },
  { id: 'stress', url: '/?stress&seed=5', stress: true, wait: 6 },
];

async function main() {
  const { createServer } = await import('vite');
  const vite = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), cacheDir: join(ROOT, 'node_modules/.vite-shots'), logLevel: 'warn', clearScreen: false, server: { port: PORT, strictPort: true, hmr: false, watch: null } });
  await vite.listen();
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const errs = [];
  try {
    for (const z of SIZES) for (const s of SCENES) {
      const ctx = await browser.newContext({ viewport: { width: z.width, height: z.height }, hasTouch: z.touch, isMobile: z.touch, locale: 'de-DE' });
      const page = await ctx.newPage();
      const name = `${s.id}-${z.id}`;
      page.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(`${name}: ${m.text()}`); });
      // pictures for people: full render quality (the software renderer would start at "low")
      const url = s.url ?? '/';
      await page.goto(BASE + url + (url.includes('?') ? '&' : '?') + 'q=high');
      if (s.url) {
        await page.waitForFunction(() => !!window.reaver?.world?.player, null, { timeout: 60_000 });
        if (s.stress) await page.waitForFunction(() => (window.reaver.world.alive ?? 0) >= 110, null, { timeout: 60_000 });
        await page.evaluate(() => { const p = window.reaver.world.player; p.hp = p.maxHp = 1e9; });
      } else {
        await page.waitForSelector('.title-screen', { timeout: 60_000 });
        if (s.menu) {
          await page.evaluate(async () => {
            const S = await import('/src/core/save.ts');
            const s = S.fresh(0);
            s.credits = 3480; s.scrap = 260;
            s.last = { win: true, time: 214, kills: 61, rank: 'A', credits: 240, scrap: 32 };
            window.reaver.app.settings.music = 0;
            window.reaver.app.open(s);
          });
        }
        await page.waitForTimeout(1200);
      }
      if (s.wait) await page.evaluate((t) => window.reaver.scene.fast(t), s.wait);
      await page.waitForTimeout(900);
      const png = join(TMP, name + '.png');
      await page.screenshot({ path: png });
      await ctx.close();
      const dst = join(OUT, name + '.png');
      const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none', dst]);
      if (r.status !== 0) renameSync(png, dst);
      console.log(`${name}: ${(statSync(dst).size / 1024).toFixed(0)} KB`);
    }
  } finally {
    await browser.close();
    await vite.close();
    rmSync(TMP, { recursive: true, force: true });
  }
  if (errs.length) { console.error('Fehler im Spiel:\n' + errs.join('\n')); process.exit(1); }
}

main().catch((e) => { console.error(e); process.exit(1); });

#!/usr/bin/env node
/**
 * Bildergalerie aus dem echten Spiel: PNG in media/shots/ in zwei Grössen, 1280x720 (Desktop) und 844x390 (Handy quer,
 * mit Touch-Steuerung), immer mit voller Bildqualität (?q=high):
 * - title: Titel
 * - hangar: Hangar nach dem ersten Einsatz (der Bot hat ihn gespielt), mit getragenen Funden und der Signatur
 * - combat: Kampf in einem Raum
 * - tearoff: der Abriss-Moment (der Bot reisst der Elite das erste Teil ab)
 * - legend: ein legendärer Fund in seiner Lichtsäule
 * - boss: das Mahlwerk in der Schredderhalle
 *
 *   npm run shots
 *
 * Startet einen eigenen Vite-Dev-Server (Port 5192, ohne HMR) und Chromium mit Software-WebGL und stoppt beides am Ende.
 * Jede Szene wird mit festem Startwert aufgebaut. Gewartet wird nie eine feste Zeit: das Skript bewegt die Spielzeit
 * mit window.reaver.fast und fragt den Spielstand ab, bis der Moment da ist.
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

/** Bilder bis der Browser sicher gezeichnet hat */
const frames = (page, n = 6) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i > k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);

/** Spielzeit in kleinen Schritten vorwärts, bis cond(reaver) wahr ist (höchstens max Sekunden Spielzeit).
 *  Je Aufruf höchstens 1 s Spielzeit, dann ein Bild: Raumwechsel brauchen die Szene. */
async function until(page, cond, step, max) {
  for (let t = 0; t < max; t += 1) {
    const ok = await page.evaluate(({ c, st }) => {
      const r = window.reaver, f = new Function('r', 'return (' + c + ')(r)');
      for (let k = 0; k < 1; k += st) { if (r.world && r.scene?.sys.isActive() && f(r)) return true; r.fast?.(st); }
      return false;
    }, { c: cond.toString(), st: step });
    if (ok) return;
    await frames(page, 2);
  }
  throw new Error('Moment nicht erreicht: ' + cond.toString());
}

/** Kampf-Szene: Adresse laden, Bot an, unverwundbar */
async function fight(page, url) {
  await page.goto(BASE + url + '&q=high');
  await page.waitForFunction(() => !!window.reaver?.world?.player && window.reaver.scene?.sys.isActive(), null, { timeout: 60_000 });
  await page.evaluate(() => { const r = window.reaver; r.scene.autoBot(true); r.app?.settings && (r.app.settings.music = 0); });
}

const SCENES = {
  async title(page) {
    await page.goto(BASE + '/?q=high');
    await page.waitForSelector('.title-screen', { timeout: 60_000 });
  },
  async hangar(page) {
    await page.goto(BASE + '/?q=high');
    await page.waitForSelector('.title-screen', { timeout: 60_000 });
    // the first mission, played by the average bot through the session (same as tests/unit/slice.test.ts)
    const won = await page.evaluate(async () => {
      const [{ Session }, { fresh }, { Bot }, { MissionBot }] = await Promise.all([
        import('/src/core/session.ts'), import('/src/core/save.ts'), import('/src/core/bot.ts'), import('/src/core/botmission.ts'),
      ]);
      const s = Session.start(fresh(0, 'normal'), { seed: 1 });
      const mb = new MissionBot(new Bot('average', 1, 'mixed'), 8);
      for (let t = 0; t < 1500 && s.state === 'room'; t += 1 / 60) { s.step(1 / 60, mb.think(s, 1 / 60)); s.takeEvents(); }
      window.reaver.app.settings.music = 0;
      window.reaver.app.open(s.save);
      return s.state;
    });
    if (won !== 'won') throw new Error('erster Einsatz nicht gewonnen: ' + won);
    await page.waitForSelector('.hangar-screen canvas.doll', { timeout: 30_000 });
  },
  async combat(page) {
    await fight(page, '/?play&seed=21');
    await until(page, (r) => r.world.enemies.some((e) => e.alive) && r.world.time > 7, 0.5, 40);
  },
  async tearoff(page) {
    // the fixed first mission: its elite carries the scatter arm
    await fight(page, '/?bot&room=elite&seed=1');
    await until(page, (r) => r.world.enemies.some((e) => e.elite && e.tears > 0), 0.05, 120);
    // a moment later: the torn part flies, the staging is on screen
    await page.evaluate(() => window.reaver.fast(0.12));
  },
  async legend(page) {
    await fight(page, '/?bot&seed=1');
    await until(page, (r) => r.world.fieldItems.some((f) => f.alive && f.seed?.rarity === 'legendary'), 0.1, 900);
    await page.evaluate(() => window.reaver.fast(0.4));
  },
  async boss(page) {
    await fight(page, '/?bot&room=boss&seed=3');
    await until(page, (r) => { const b = r.world.enemies.find((e) => e.alive && e.boss); return !!b && r.world.time > 14 && b.bossRt.wind > 0; }, 0.05, 90);
  },
};

async function main() {
  const { createServer } = await import('vite');
  const vite = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), cacheDir: join(ROOT, 'node_modules/.vite-shots'), logLevel: 'warn', clearScreen: false, server: { port: PORT, strictPort: true, hmr: false, watch: null } });
  await vite.listen();
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
  const only = process.argv.slice(2);
  // the whole gallery is made anew (old pictures go); single scenes (npm run shots -- boss) replace only themselves
  if (!only.length) rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const errs = [];
  try {
    for (const z of SIZES) for (const [id, make] of Object.entries(SCENES)) {
      if (only.length && !only.includes(id)) continue;
      const ctx = await browser.newContext({ viewport: { width: z.width, height: z.height }, hasTouch: z.touch, isMobile: z.touch, locale: 'de-DE' });
      const page = await ctx.newPage();
      const name = `${id}-${z.id}`;
      page.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(`${name}: ${m.text()}`); });
      await make(page);
      await page.evaluate(() => document.fonts?.ready);
      await frames(page);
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

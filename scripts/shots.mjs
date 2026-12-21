#!/usr/bin/env node
/**
 * Bildergalerie aus dem echten Spiel: PNG in media/shots/ in zwei Grössen, 1280x720 (Desktop) und 844x390 (Handy quer,
 * mit Touch-Steuerung), immer mit voller Bildqualität (?q=high):
 * - title: Titel
 * - bench: Werkbank nach dem ersten Einsatz (der Bot hat ihn gespielt), mit getragenen Funden und der Signatur
 * - combat: Kampf in einem Raum
 * - tearoff: der Abriss-Moment (der Bot reisst der Elite das erste Teil ab)
 * - signature: die Signatur des Mahlwerks in ihrer goldenen Lichtsäule (Teil 3.1b: es gibt keine legendären Funde mehr)
 * - boss: das Mahlwerk in der Schredderhalle
 *
 *   npm run shots
 *
 * Startet einen eigenen Vite-Dev-Server (Port 5192, ohne HMR) und Chromium mit Software-WebGL und stoppt beides am Ende.
 * Jede Szene wird mit festem Startwert aufgebaut. Gewartet wird nie eine feste Zeit: das Skript bewegt die Spielzeit
 * mit window.reaver.fast und fragt den Spielstand ab, bis der Moment da ist. Kurze Momente (Abriss, Signatur, Boss)
 * werden Bild für Bild gestellt: die Spielschleife schläft (game.loop.sleep), das Skript rechnet und zeichnet jedes
 * Bild selbst (game.step) bis genau zu dem Bild, das gezeigt werden soll; so läuft zwischen Moment und Aufnahme nichts
 * weiter.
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

/** Spielschleife anhalten: ab jetzt rechnet und zeichnet nur noch step() (je Aufruf ein Bild von 1/60 s) */
const sleep = (page) => page.evaluate(() => { const g = window.reaver.scene.game; g.loop.sleep(); window.__shotT = performance.now(); });
/** Bild für Bild weiter (Schleife schläft), bis cond(reaver) wahr ist; höchstens max Bilder */
async function stepUntil(page, cond, max) {
  for (let n = 0; n < max; n += 60) {
    const ok = await page.evaluate((c) => {
      const r = window.reaver, g = r.scene.game, f = new Function('r', 'return (' + c + ')(r)');
      for (let k = 0; k < 60; k++) { if (f(r)) return true; window.__shotT += 1000 / 60; g.step(window.__shotT, 1000 / 60); }
      return f(r);
    }, cond.toString());
    if (ok) return;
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
    // the boot splash fades out over the title (0.6 s) and is then removed: wait for that, or its lettering shows through the logo
    await page.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 30_000 });
  },
  async bench(page) {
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
    await page.waitForSelector('.bench-screen canvas.doll', { timeout: 30_000 });
    // the worker has baked the body and every unit picture
    await page.waitForFunction(() => Number(document.querySelector('canvas.doll')?.dataset.baked ?? 0) > 0 && !document.querySelector('img.upic.ph'), null, { timeout: 60_000 });
  },
  async combat(page) {
    await fight(page, '/?play&seed=21');
    await until(page, (r) => r.world.enemies.some((e) => e.alive) && r.world.time > 7, 0.5, 40);
  },
  async tearoff(page) {
    // the fixed first mission: its elite carries the scatter arm; from the start of the fight every frame by hand
    await fight(page, '/?bot&room=elite&seed=1');
    await sleep(page);
    // the first full tear-off, then on to the top of the arc: the part in the air next to the elite, the close-up on
    await stepUntil(page, (r) => r.scene.rend.tearFx.started > 0, 60 * 60);
    await stepUntil(page, (r) => { const f = r.scene.rend.tearFx.fl.find((q) => q.live && q.full); return !f || f.t >= 0.16 + 0.75 * 0.42; }, 120);
  },
  async signature(page) {
    // fast up to the signature tear at the boss, then by hand to the risen gold pillar with SIGNATUR GEBORGEN
    await fight(page, '/?bot&room=boss&seed=3');
    await until(page, (r) => r.session.staging.waiting.some((s) => s.kind === 'signature') || r.session.staging.current?.kind === 'signature' || r.world.fieldItems.some((f) => f.alive && f.seed?.unit === 'shredder_fist'), 0.02, 900);
    await sleep(page);
    await stepUntil(page, (r) => { const v = r.scene.stage; return v.shown > 0 && v.dur > 0 && v.t >= v.dur * 0.3; }, 60 * 8);
  },
  async boss(page) {
    // the Mahlwerk winds up its attack: by hand from the first windup after 14 s, a few frames into it
    await fight(page, '/?bot&room=boss&seed=3');
    await until(page, (r) => { const b = r.world.enemies.find((e) => e.alive && e.boss); return !!b && r.world.time > 13.5; }, 0.05, 90);
    await sleep(page);
    await stepUntil(page, (r) => { const b = r.world.enemies.find((e) => e.alive && e.boss); return !!b && b.bossRt.mode === 'windup'; }, 60 * 20);
    // a quarter second into the windup: the telegraph is drawn
    await stepUntil(page, () => (window.__shotN = (window.__shotN ?? 0) + 1) > 15, 60);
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

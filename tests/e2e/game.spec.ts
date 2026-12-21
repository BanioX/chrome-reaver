import { test, expect, watch, fresh, waitWorld, frames, newPage, type RV } from './helpers';

/**
 * Browser-Tests gegen den gebauten Stand. Jeder Test sammelt Konsolenfehler und verlangt am Ende: keine.
 * Kein Test wartet eine feste Zeit und prueft dann: er fragt den Spielstand ab (expect.poll, waitForFunction) und
 * bewegt die Spielzeit mit window.reaver.fast. ?safe: die Spielerfigur nimmt keinen Schaden.
 */
test('Titel, neues Spiel, Werkbank, Einsatz: Raum gesaeubert, Tuer, Abbruch, zurueck an der Werkbank', async ({ page }) => {
  const errs = watch(page);
  await fresh(page);
  await expect(page.locator('.title-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.title-screen .logo img')).toHaveAttribute('alt', 'Chrome Reaver');
  // Das Logo ist geladen (kein kaputtes Bild)
  await expect.poll(() => page.locator('.title-screen .logo img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await expect(page.locator('.bench-screen')).toBeVisible();
  await expect(page.locator('.bench-screen .pilot b')).toHaveText('Null');
  await expect(page.locator('.bench-screen .btn.big')).toHaveText('Einsatz starten');
  await page.locator('.bench-screen .btn.big').click();
  // Kampf läuft: Welt und Spielerfigur existieren
  await waitWorld(page);
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(3));
  const hp = await page.evaluate(() => (window as unknown as RV).reaver.world.player.hp);
  expect(hp).toBeGreaterThan(0);
  const room1 = await page.evaluate(() => { const r = (window as unknown as RV).reaver as any; return { kind: r.session.node.kind, id: r.session.node.id }; });
  expect(room1.kind).toBe('fight');
  // the bot clears the room and walks through a door (fast-forward in steps: fast() stops at the door)
  await page.evaluate(() => (window as unknown as RV).reaver.scene.autoBot());
  for (let k = 0; k < 40; k++) {
    const id = await page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.scene.fast(5); return r.session.node.id; });
    if (id !== room1.id) break;
  }
  // the next room is on screen (scene restarted after the fade)
  await expect.poll(() => page.evaluate((id) => { const r = (window as unknown as RV).reaver as any; return r.world === r.session.world && r.session.node.id !== id; }, room1.id), { timeout: 60_000 }).toBe(true);
  // abort in the pause menu: the mission ends, the result screen says nothing is lost, "Werkbank" goes back
  await page.evaluate(() => (window as unknown as RV).reaver.scene.abort());
  await expect(page.locator('.result-screen .res-keep')).toBeVisible({ timeout: 20_000 });
  await page.locator('.result-screen [data-act=bench]').click();
  await expect(page.locator('.bench-screen .last-result:not(.dim)')).toBeVisible({ timeout: 20_000 });
  const runs = await page.evaluate(() => (window as unknown as RV).reaver.app.save.stats.runs);
  expect(runs).toBe(1);
  // Spielstand übersteht Neuladen
  await page.reload();
  await expect(page.locator('.title-screen')).toBeVisible({ timeout: 30_000 });
  await page.locator('.title-screen .btn.big').first().click();
  await expect(page.locator('.slot').first()).toContainText('Null');
  expect(errs).toEqual([]);
});

test('Einstellungen: öffnen, Sprache wechseln, Textgrösse, Tastenbelegung, schliessen', async ({ page }) => {
  const errs = watch(page);
  await fresh(page);
  await expect(page.locator('.title-screen')).toBeVisible({ timeout: 30_000 });
  await page.locator('.title-screen .btn.big').nth(1).click();
  await expect(page.locator('.settings-screen')).toBeVisible();
  await page.locator('[data-key="tab-game"]').click();
  // auto → de → en
  await page.locator('[data-key="c-set.lang"]').click();
  await page.locator('[data-key="c-set.lang"]').click();
  await expect(page.locator('.settings-screen h1')).toHaveText('Settings');
  await page.locator('[data-key="tab-access"]').click();
  await page.locator('[data-key="r-textSize"]').fill('1.3');
  await page.locator('[data-key="r-textSize"]').dispatchEvent('input');
  const ui = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui').trim());
  expect(Number(ui)).toBeCloseTo(1.3, 2);
  await page.locator('[data-key="tab-controls"]').click();
  await page.locator('[data-key="k-dash-0"]').click();
  // the key capture starts a moment after the click: press until it is taken
  await expect.poll(async () => { await page.keyboard.press('KeyL'); return page.evaluate(() => (window as unknown as RV).reaver.app.settings.keys.dash[0]); }, { timeout: 15_000 }).toBe('KeyL');
  await page.locator('.settings-screen .btn.back').click();
  await expect(page.locator('.title-screen .btn.big').first()).toHaveText('Play');
  // Einstellungen bleiben nach dem Neuladen
  await page.reload();
  await expect(page.locator('.title-screen .btn.big').first()).toHaveText('Play', { timeout: 30_000 });
  expect(errs).toEqual([]);
});

test('?play&bot: der Bot spielt die Arena ohne Fehler', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&bot&seed=3');
  await waitWorld(page);
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(40));
  const st = await page.evaluate(() => { const w = (window as unknown as RV).reaver.world; return { kills: w.kills, hp: w.player.hp }; });
  expect(st.kills).toBeGreaterThan(5);
  expect(errs).toEqual([]);
});

test('?play&bot: Starter-Build aus buildKit, Beute faellt als Gegenstaende ins Feld', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&bot&seed=3');
  await waitWorld(page);
  const kit = await page.evaluate(() => (window as unknown as RV).reaver.world.player.kit.abilities.map((a: { id: string } | null) => a?.id));
  expect(kit).toEqual(['whirl_cut', 'storm_thrust', 'burst_volley', 'stasis_mine']);
  // fast() stops at a door: step on room by room (items: rolled in this room plus the finds in the save)
  let st = { items: 0, tears: 0 };
  for (let k = 0; k < 30 && st.items === 0; k++) {
    // after a door the scene restarts on the next room (fade): wait for it, then step on
    await page.waitForFunction(() => { const r = (window as unknown as RV).reaver as any; return r.world === r.session.world && !r.scene.leaving; }, null, { timeout: 30_000 });
    st = await page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.scene.fast(5); return { items: r.session.loot.items + r.session.save.stash.length, tears: r.world.player.tears }; });
  }
  console.log(`Bot: ${st.items} Gegenstaende, ${st.tears} Abrisse`);
  expect(st.items).toBeGreaterThan(0);
  expect(errs).toEqual([]);
});

test('?play: rechte Maustaste feuert, linke schlaegt', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=5');
  await waitWorld(page);
  const c = page.locator('canvas').first();
  const box = (await c.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5);
  await page.mouse.down({ button: 'right' });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.shots), { timeout: 30_000 }).toBeGreaterThan(0);
  await page.mouse.up({ button: 'right' });
  // a click as short as the machine allows: the press reaches a tick even when the release follows at once
  await page.mouse.down({ button: 'left' });
  await page.mouse.up({ button: 'left' });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.swing), { timeout: 30_000 }).toBeGreaterThan(0);
  expect(errs).toEqual([]);
});

test('?play: Q wirkt die erste Faehigkeit', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=5');
  await waitWorld(page);
  await page.keyboard.press('KeyQ');
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.abilityCasts), { timeout: 30_000 }).toBe(1);
  expect(errs).toEqual([]);
});

test('Stresstest: viele Gegner, gemessene Bildrate und Hauptthread-Zeit', async ({ page }) => {
  const errs = watch(page);
  const vp = page.viewportSize()!;
  await page.goto('/?stress&seed=5');
  await page.waitForFunction(() => ((window as unknown as RV).reaver?.world?.alive ?? 0) >= 110, null, { timeout: 60_000 });
  // measure real frames: reset the ring, then wait for 20 frames (the frame rate depends on the machine)
  const t0 = await page.evaluate(() => { (window as unknown as RV).reaver.scene.perf.n = 0; return performance.now(); });
  await page.waitForFunction(() => (window as unknown as RV).reaver.scene.perf.n >= 21, null, { timeout: 60_000 });
  const m = await page.evaluate((start) => {
    const r = (window as unknown as RV).reaver, s = r.scene, w = r.world, n = Math.min(600, s.perf.n) - 1;
    const pct = (a: Float32Array, q: number): number => { const v = Array.from(a.slice(0, n)).sort((x, y) => x - y); return v[Math.min(v.length - 1, Math.floor(q * v.length))]; };
    return {
      fps: n / ((performance.now() - start) / 1000), updP50: pct(s.perf.upd, 0.5), updP95: pct(s.perf.upd, 0.95), rndP50: pct(s.perf.rnd, 0.5), rndP95: pct(s.perf.rnd, 0.95),
      step: pct(s.perf.step, 0.5), alive: w.alive as number, projs: w.projPool.n as number, quality: r.quality, renderer: r.renderer,
    };
  }, t0);
  console.log(`Stresstest ${vp.width}x${vp.height}, Qualitaet ${m.quality}, Renderer ${m.renderer || '?'}${process.env.E2E_CPU ? ', CPU-Drossel ' + process.env.E2E_CPU + 'x' : ''}: ` +
    `${m.alive} Gegner, ${m.projs} Geschosse, ${m.fps.toFixed(1)} echte Bilder/s, Hauptthread je Bild: Update p50 ${m.updP50.toFixed(1)} / p95 ${m.updP95.toFixed(1)} ms, ` +
    `Render p50 ${m.rndP50.toFixed(1)} / p95 ${m.rndP95.toFixed(1)} ms, Logikschritte je Bild p50 ${m.step.toFixed(2)} ms`);
  expect(m.alive).toBeGreaterThanOrEqual(100);
  expect(m.projs).toBeGreaterThanOrEqual(400);
  expect(errs).toEqual([]);
});

type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('HUD (844 x 390, Tastatur): drei Abwehr-Leisten, vier Faehigkeiten, nichts ueberlappt', async ({ browser }) => {
  const page = await newPage(browser, { viewport: { width: 844, height: 390 } });
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4');
  await waitWorld(page);
  // layout only: game time stands still (speed 0), the HUD keeps drawing
  await page.evaluate(() => { const r = (window as unknown as RV).reaver; r.scene.speed = 0; const p = r.world.player; p.combo = 25; p.mixedT = 3; });
  await expect(page.locator('.h-combo')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.h-ly')).toHaveCount(3);
  await expect(page.locator('.h-abs > .abs')).toHaveCount(4);
  // Teil 2.2: the two hand keys beside the abilities, each with the glyph of its weapon
  await expect(page.locator('.h-hands .abs.hand')).toHaveCount(2);
  await expect(page.locator('.h-abs > .abs .key .kc').first()).toHaveText('Q');
  const sel = ['.h-life', '.h-obj', '.h-combo', '.h-abs'];
  const boxes = await Promise.all(sel.map((q) => page.locator(q).boundingBox()));
  for (let a = 0; a < sel.length; a++) for (let b = a + 1; b < sel.length; b++) expect(overlap(boxes[a]!, boxes[b]!), `${sel[a]} / ${sel[b]}`).toBe(false);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('Handy quer (844 x 390): Touch-Steuerung, Feuern und Faehigkeit per Finger', async ({ browser }) => {
  const page = await newPage(browser, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4');
  await waitWorld(page);
  await expect(page.locator('.touch .tpad')).toBeVisible();
  await expect(page.locator('.rotate')).toHaveCount(0);
  // layout first, with game time standing still
  await page.evaluate(() => { (window as unknown as RV).reaver.scene.speed = 0; });
  const btns = ['atk', 'fire', 'dash', 'abq'];
  const boxes: Box[] = [];
  for (const b of btns) {
    const box = (await page.locator('.touch .tbtn.' + b).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(844); expect(box.y + box.height).toBeLessThanOrEqual(390);
    boxes.push(box);
  }
  // round buttons: centres at least the sum of the radii apart
  const circ = (p: Box, q: Box): boolean => Math.hypot(p.x + p.width / 2 - q.x - q.width / 2, p.y + p.height / 2 - q.y - q.height / 2) < (p.width + q.width) / 2;
  for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) expect(circ(boxes[a], boxes[b]), `${btns[a]} / ${btns[b]}`).toBe(false);
  // nothing to interact with at the start: the button hides, the ult stays hidden
  await expect(page.locator('.touch .tbtn.int')).toBeHidden();
  await expect(page.locator('.touch .tbtn.ult')).toBeHidden();
  // combo counter and pause button do not overlap
  await page.evaluate(() => { (window as unknown as RV).reaver.world.player.combo = 30; });
  await expect(page.locator('.h-combo')).toBeVisible({ timeout: 30_000 });
  // the counter slides in (CSS transition): poll until it stands
  await expect.poll(async () => overlap((await page.locator('.h-combo').boundingBox())!, (await page.locator('.touch .pau').boundingBox())!), { timeout: 30_000 }).toBe(false);
  // controls: game time runs again
  await page.evaluate(() => { (window as unknown as RV).reaver.scene.speed = 1; });
  const cdp = await page.context().newCDPSession(page);
  const centre = async (q: string) => { const b = (await page.locator(q).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  // hold the fire control: shots in the look direction (Teil 2.4: no auto target)
  const f = await centre('.touch .tbtn.fire');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...f, id: 1 }] });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.shots), { timeout: 30_000 }).toBeGreaterThan(0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  // drag an ability: preview while dragging, cast on release
  const a = await centre('.touch .tbtn.abq');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...a, id: 2 }] });
  for (let k = 1; k <= 4; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x - 14 * k, y: a.y - 8 * k, id: 2 }] });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.scene.input2.tch.aimSlot), { timeout: 30_000 }).toBe(0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.abilityCasts), { timeout: 30_000 }).toBe(1);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('Handy hochkant (390 x 844): Hinweis zum Drehen, der Kampf wartet', async ({ browser }) => {
  const page = await newPage(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4');
  await waitWorld(page);
  await expect(page.locator('.rotate')).toBeVisible();
  const t0 = await page.evaluate(() => (window as unknown as RV).reaver.world.time);
  await frames(page, 10);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.time)).toBe(t0);
  // turned to landscape: the overlay goes and the fight runs
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator('.rotate')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.time), { timeout: 30_000 }).toBeGreaterThan(t0);
  expect(errs).toEqual([]);
  await page.context().close();
});

import { test, expect, type Page } from '@playwright/test';

/** Browser-Tests gegen den gebauten Stand. Jeder Test sammelt Konsolenfehler und verlangt am Ende: keine. */

type RV = { reaver: { app: any; world: any; scene: any } };

function watch(page: Page): string[] {
  const errs: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  return errs;
}

async function fresh(page: Page, url = '/'): Promise<void> {
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.goto(url);
}

test('Titel, neues Spiel, Hangar, Einsatz: Raum gesaeubert, Tuer, Abbruch, zurueck im Hangar', async ({ page }) => {
  const errs = watch(page);
  await fresh(page);
  await expect(page.locator('.title-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.title-screen .logo img')).toHaveAttribute('alt', 'Chrome Reaver');
  // Das Logo ist geladen (kein kaputtes Bild)
  await expect.poll(() => page.locator('.title-screen .logo img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await expect(page.locator('.hangar-screen')).toBeVisible();
  await expect(page.locator('.hangar-screen .pilot b')).toHaveText('Null');
  await expect(page.locator('.hangar-screen .btn.big')).toHaveText('Einsatz starten');
  await page.locator('.hangar-screen .btn.big').click();
  // Kampf läuft: Welt und Spielerfigur existieren
  await page.waitForFunction(() => !!(window as unknown as RV).reaver?.world?.player, null, { timeout: 30_000 });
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
  await expect.poll(() => page.evaluate((id) => { const r = (window as unknown as RV).reaver as any; return r.world === r.session.world && r.session.node.id !== id; }, room1.id), { timeout: 10_000 }).toBe(true);
  // abort in the pause menu: the mission ends, the result line shows in the hangar
  await page.evaluate(() => (window as unknown as RV).reaver.scene.abort());
  await expect(page.locator('.hangar-screen .last-result:not(.dim)')).toBeVisible({ timeout: 20_000 });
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
  await page.waitForTimeout(200);
  await page.keyboard.press('KeyL');
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.app.settings.keys.dash[0])).toBe('KeyL');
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
  await page.waitForFunction(() => !!(window as unknown as RV).reaver?.world?.player, null, { timeout: 30_000 });
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(40));
  const st = await page.evaluate(() => { const w = (window as unknown as RV).reaver.world; return { kills: w.kills, hp: w.player.hp }; });
  expect(st.kills).toBeGreaterThan(5);
  expect(errs).toEqual([]);
});

test('?play&bot: Starter-Build aus buildKit, Beute faellt als Gegenstaende ins Feld', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&bot&seed=3');
  await page.waitForFunction(() => !!(window as unknown as RV).reaver?.world?.player, null, { timeout: 30_000 });
  const kit = await page.evaluate(() => (window as unknown as RV).reaver.world.player.kit.abilities.map((a: { id: string } | null) => a?.id));
  expect(kit).toEqual(['whirl_cut', 'storm_thrust', 'burst_volley', 'stasis_mine']);
  // fast() stops at a door: step on room by room (items: rolled in this room plus the finds in the save)
  let st = { items: 0, tears: 0 };
  for (let k = 0; k < 30 && st.items === 0; k++) {
    await page.waitForTimeout(300);
    st = await page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.scene.fast(5); return { items: r.session.loot.items + r.session.save.stash.length, tears: r.world.player.tears }; });
  }
  console.log(`Bot: ${st.items} Gegenstaende, ${st.tears} Abrisse`);
  expect(st.items).toBeGreaterThan(0);
  expect(errs).toEqual([]);
});

test('?play: rechte Maustaste feuert, linke schlaegt', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&seed=5');
  await page.waitForFunction(() => !!(window as unknown as RV).reaver?.world?.player, null, { timeout: 30_000 });
  const c = page.locator('canvas').first();
  const box = (await c.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5);
  await page.mouse.down({ button: 'right' });
  await page.waitForTimeout(600);
  await page.mouse.up({ button: 'right' });
  await page.mouse.down({ button: 'left' });
  await page.waitForTimeout(80);
  await page.mouse.up({ button: 'left' });
  await page.waitForTimeout(300);
  const st = await page.evaluate(() => { const p = (window as unknown as RV).reaver.world.player; return { shots: p.shots, swings: p.swing }; });
  expect(st.shots).toBeGreaterThan(0);
  expect(st.swings).toBeGreaterThan(0);
  expect(errs).toEqual([]);
});

test('?play: Q wirkt die erste Faehigkeit', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&seed=5');
  await page.waitForFunction(() => !!(window as unknown as RV).reaver?.world?.player, null, { timeout: 30_000 });
  await page.waitForTimeout(300);
  await page.keyboard.down('KeyQ');
  await page.waitForTimeout(120);
  await page.keyboard.up('KeyQ');
  await page.waitForTimeout(300);
  const n = await page.evaluate(() => (window as unknown as RV).reaver.world.player.abilityCasts);
  expect(n).toBeGreaterThan(0);
  expect(errs).toEqual([]);
});

test('Stresstest: viele Gegner, Bildrate wird protokolliert', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?stress');
  await page.waitForFunction(() => ((window as unknown as RV).reaver?.world?.alive ?? 0) >= 110, null, { timeout: 60_000 });
  // Die Bildrate hängt am Rechner (hier Software-Rendering), darum nur ausgeben, nicht prüfen.
  await page.waitForTimeout(3000);
  const m = await page.evaluate(() => {
    const r = (window as unknown as RV).reaver, w = r.world;
    const i = { mx: 0, my: 0, ax: 0, ay: 0 } as any;
    const projs = w.projPool.n as number;
    const t0 = performance.now();
    for (let k = 0; k < 120; k++) w.step(1 / 60, i);
    return { fps: r.scene.fps as number, alive: w.alive as number, projs, stepMs: (performance.now() - t0) / 120 };
  });
  console.log(`Stresstest: ${m.alive} Gegner, ${m.projs} Geschosse, ${Math.round(m.fps)} FPS (Software-Rendering), Logikschritt ${m.stepMs.toFixed(2)} ms`);
  expect(m.alive).toBeGreaterThanOrEqual(100);
  expect(m.projs).toBeGreaterThanOrEqual(400);
  expect(errs).toEqual([]);
});

type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('HUD (844 x 390, Tastatur): drei Abwehr-Leisten, vier Faehigkeiten, nichts ueberlappt', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, locale: 'de-DE' });
  const page = await ctx.newPage();
  const errs = watch(page);
  await page.goto('/?play&seed=4');
  await page.waitForFunction(() => !!(window as unknown as RV).reaver?.world?.player, null, { timeout: 30_000 });
  await page.evaluate(() => { const p = (window as unknown as RV).reaver.world.player; p.combo = 25; p.mixedT = 3; });
  await page.waitForTimeout(300);
  await expect(page.locator('.h-ly')).toHaveCount(3);
  await expect(page.locator('.h-abs .abs')).toHaveCount(4);
  await expect(page.locator('.h-abs .abs .key .kc').first()).toHaveText('Q');
  const sel = ['.h-life', '.h-obj', '.h-combo', '.h-abs'];
  const boxes = await Promise.all(sel.map((q) => page.locator(q).boundingBox()));
  for (let a = 0; a < sel.length; a++) for (let b = a + 1; b < sel.length; b++) expect(overlap(boxes[a]!, boxes[b]!), `${sel[a]} / ${sel[b]}`).toBe(false);
  expect(errs).toEqual([]);
  await ctx.close();
});

test('Handy quer (844 x 390): Touch-Steuerung, Feuern und Faehigkeit per Finger', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
  const page = await ctx.newPage();
  const errs = watch(page);
  await page.goto('/?play&seed=4');
  await page.waitForFunction(() => !!(window as unknown as RV).reaver?.world?.player, null, { timeout: 30_000 });
  await expect(page.locator('.touch .tpad')).toBeVisible();
  await expect(page.locator('.rotate')).toHaveCount(0);
  const btns = ['atk', 'fire', 'dash', 'ab1', 'ab2', 'ab3', 'ab4'];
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
  await page.waitForTimeout(250);
  expect(overlap((await page.locator('.h-combo').boundingBox())!, (await page.locator('.touch .pau').boundingBox())!)).toBe(false);
  const cdp = await ctx.newCDPSession(page);
  const centre = async (q: string) => { const b = (await page.locator(q).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  // hold the fire control: shots at the assist target
  const f = await centre('.touch .tbtn.fire');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...f, id: 1 }] });
  await page.waitForTimeout(700);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  // drag an ability: preview while dragging, cast on release
  const a = await centre('.touch .tbtn.ab1');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...a, id: 2 }] });
  for (let k = 1; k <= 4; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x - 14 * k, y: a.y - 8 * k, id: 2 }] }); await page.waitForTimeout(30); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(300);
  const st = await page.evaluate(() => { const p = (window as unknown as RV).reaver.world.player; return { shots: p.shots, casts: p.abilityCasts }; });
  expect(st.shots).toBeGreaterThan(0);
  expect(st.casts).toBeGreaterThan(0);
  expect(errs).toEqual([]);
  await ctx.close();
});

test('Handy hochkant (390 x 844): Hinweis zum Drehen, der Kampf wartet', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
  const page = await ctx.newPage();
  const errs = watch(page);
  await page.goto('/?play&seed=4');
  await page.waitForFunction(() => !!(window as unknown as RV).reaver?.world?.player, null, { timeout: 30_000 });
  await expect(page.locator('.rotate')).toBeVisible();
  const t0 = await page.evaluate(() => (window as unknown as RV).reaver.world.time);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.time)).toBe(t0);
  // turned to landscape: the overlay goes and the fight runs
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator('.rotate')).toHaveCount(0);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.time)).toBeGreaterThan(t0);
  expect(errs).toEqual([]);
  await ctx.close();
});

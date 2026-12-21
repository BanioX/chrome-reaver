import { test, expect, watch, waitWorld, newPage, fresh, type RV } from './helpers';
import type { Page } from '@playwright/test';

/**
 * Teil 2.4 «Einfache Steuerung»: vier Knöpfe am Handy (keine Wischgeste), Feuer als zweiter Stick, Abriss-Wahl per
 * Touch und Tastatur, blauer Wegweiser (abschaltbar), Autopilot aus dem Pausenmenü.
 */
const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };

/** the elite room with only the elite left, staggered right in front of the player (who looks at it) */
async function staggeredElite(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.fast(0.1); return r.world.enemies.some((e: any) => e.alive && e.elite && e.spawnT <= 0); }), { timeout: 30_000 }).toBe(true);
  await page.evaluate(() => {
    const r = (window as unknown as RV).reaver as any, w = r.world, p = w.player;
    for (const e of w.enemies) if (e.alive && !e.elite) e.alive = false;
    const e = w.enemies.find((q: any) => q.alive && q.elite);
    const L = w.level;
    e.x = L.cols * 8; e.y = L.rows * 8; e.vx = e.vy = 0;
    p.x = e.x - 26; p.y = e.y; p.aim = p.face = 0;
    e.staggerT = 30; e.posture = e.postureMax;
  });
}
const pickState = (page: Page) => page.evaluate(() => { const p = ((window as unknown as RV).reaver as any).world.player; return { on: p.pickOn as boolean, parts: [...p.pickParts] as number[], sel: p.pickSel as number, state: p.state as string }; });
/**
 * Press the melee key until the tear-off choice opens. Under CPU throttling a single key press can fall between two
 * input samples, or the pair drifts apart in the frames between the setup and the press: so the pair is put back next
 * to each other before every try (the elite stays staggered with full posture).
 */
async function openPick(page: Page): Promise<void> {
  await expect.poll(async () => {
    if ((await pickState(page)).on) return true;
    await page.evaluate(() => {
      const w = ((window as unknown as RV).reaver as any).world, e = w.enemies.find((q: any) => q.alive && q.elite), p = w.player;
      if (!e || p.state === 'finisher') return;
      p.x = e.x - 26; p.y = e.y; p.aim = p.face = 0; e.vx = e.vy = 0; e.staggerT = Math.max(e.staggerT, 10); e.posture = e.postureMax;
    });
    await page.keyboard.down('KeyJ');
    await page.evaluate(() => ((window as unknown as RV).reaver as any).fast(0.05));
    await page.keyboard.up('KeyJ');
    return (await pickState(page)).on;
  }, { timeout: 30_000 }).toBe(true);
}

test('Handy: vier Knöpfe, keine Wischgeste; Feuer tippen = Blickrichtung, ziehen = Zugrichtung', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4&q=low');
  await waitWorld(page);
  await expect(page.locator('.touch .tpad')).toBeVisible();
  // exactly four action buttons (strike, fire, dodge, one ability); interact and ult only when needed
  const shown = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.touch .tpad .tbtn')].filter((b) => getComputedStyle(b).display !== 'none').map((b) => b.dataset.a));
  expect(shown.sort()).toEqual(['ab1', 'attack', 'dash', 'fire']);
  // no swipe left in the touch layer (the old gesture fields are gone)
  expect(await page.evaluate(() => { const t = ((window as unknown as RV).reaver as any).scene.input2.tch; return 'nextX' in t; })).toBe(false);
  // tap fire: the shot goes in the look direction, even with an enemy off to the side (no auto target)
  await page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.scene.speed = 0; const p = r.world.player; p.aim = p.face = 0; });
  const cdp = await page.context().newCDPSession(page);
  const b = (await page.locator('.touch .tbtn.fire').boundingBox())!;
  const f = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await page.evaluate(() => { (window as unknown as RV).reaver.scene.speed = 1; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...f, id: 1 }] });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.shots), { timeout: 30_000 }).toBeGreaterThan(0);
  const look = await page.evaluate(() => (window as unknown as RV).reaver.world.player.aim);
  expect(Math.abs(Math.atan2(Math.sin(look), Math.cos(look)))).toBeLessThan(0.2);
  // drag the fire control up: aim follows the drag (screen up = north, the camera does not turn)
  for (let k = 1; k <= 5; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: f.x, y: f.y - 9 * k, id: 1 }] });
  await expect.poll(() => page.evaluate(() => { const a = (window as unknown as RV).reaver.world.player.aim; return Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))); }), { timeout: 30_000 }).toBeLessThan(0.2);
  await expect(page.locator('.touch .tbtn.fire')).toHaveClass(/drag/);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  // the one ability button casts the ability chosen in the pause menu
  const a = (await page.locator('.touch .tbtn.abq').boundingBox())!;
  const before = await page.evaluate(() => (window as unknown as RV).reaver.world.player.abilityCasts);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x + a.width / 2, y: a.y + a.height / 2, id: 3 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.abilityCasts), { timeout: 30_000 }).toBe(before + 1);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('Abriss-Wahl per Touch: Teil antippen, genau dieses geht ab', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const errs = watch(page);
  await page.goto('/?play&room=elite&safe&seed=1&q=low');
  await waitWorld(page);
  await staggeredElite(page);
  const atk = (await page.locator('.touch .tbtn.atk').boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: atk.x + atk.width / 2, y: atk.y + atk.height / 2, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(async () => (await pickState(page)).on, { timeout: 30_000 }).toBe(true);
  await expect(page.locator('.h-pick.on')).toBeVisible();
  const cards = page.locator('.h-pick .pk');
  const n = await cards.count();
  expect(n).toBeGreaterThanOrEqual(2);
  expect(n).toBeLessThanOrEqual(3);
  const st = await pickState(page);
  const card = (await cards.nth(1).boundingBox())!;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: card.x + card.width / 2, y: card.y + card.height / 2, id: 2 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(async () => (await pickState(page)).on, { timeout: 30_000 }).toBe(false);
  await page.evaluate(() => ((window as unknown as RV).reaver as any).fast(1.5));
  const torn = await page.evaluate(() => { const w = ((window as unknown as RV).reaver as any).world, e = w.enemies.find((q: any) => q.elite); return { last: e.lastTorn, tears: e.tears }; });
  expect(torn.last).toBe(st.parts[1]);
  expect(torn.tears).toBe(1);
  await expect(page.locator('.h-pick.on')).toHaveCount(0);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('Abriss-Wahl per Tastatur: Pfeil weiter, Hieb-Taste reisst ab; ohne Wahl nach 2 s das erste Teil', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&room=elite&safe&seed=1&q=low');
  await waitWorld(page);
  await staggeredElite(page);
  await openPick(page);
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await pickState(page)).sel, { timeout: 30_000 }).toBe(1);
  await page.keyboard.up('ArrowRight');
  await expect(page.locator('.h-pick .pk.sel')).toHaveCount(1);
  const st = await pickState(page);
  await page.keyboard.press('KeyJ');
  await expect.poll(async () => (await pickState(page)).on, { timeout: 30_000 }).toBe(false);
  await page.evaluate(() => ((window as unknown as RV).reaver as any).fast(1.5));
  expect(await page.evaluate(() => ((window as unknown as RV).reaver as any).world.enemies.find((q: any) => q.elite).lastTorn)).toBe(st.parts[1]);
  // second tear: no choice made, the first part on offer goes after about 2 s
  await page.evaluate(() => { const w = ((window as unknown as RV).reaver as any).world, e = w.enemies.find((q: any) => q.elite), p = w.player; p.x = e.x - 26; p.y = e.y; p.aim = p.face = 0; e.staggerT = 30; e.posture = e.postureMax; });
  await openPick(page);
  const st2 = await pickState(page);
  await page.evaluate(() => ((window as unknown as RV).reaver as any).fast(2.2));
  expect((await pickState(page)).on).toBe(false);
  await page.evaluate(() => ((window as unknown as RV).reaver as any).fast(1.5));
  expect(await page.evaluate(() => ((window as unknown as RV).reaver as any).world.enemies.find((q: any) => q.elite).lastTorn)).toBe(st2.parts[0]);
  expect(errs).toEqual([]);
});

test('Wegweiser: zeigt nach dem Räumen zur offenen Tür und lässt sich abschalten', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4&q=low');
  await waitWorld(page);
  // clear the room: every enemy goes, the waves run out
  await expect.poll(() => page.evaluate(() => {
    const r = (window as unknown as RV).reaver as any;
    for (const e of r.world.enemies) if (e.alive) { e.structure = 0; e.alive = false; }
    r.fast(0.5);
    return r.session.room.phase;
  }), { timeout: 60_000 }).toBe('clear');
  // the player in the lower middle of the room: the arrow points up towards the exits (north = negative y)
  await page.evaluate(() => { const r = (window as unknown as RV).reaver as any, p = r.world.player, L = r.world.level; p.x = L.cols * 8; p.y = L.rows * 16 - 64; r.fast(0.1); });
  await expect.poll(() => page.evaluate(() => ((window as unknown as RV).reaver as any).scene.guide.shown), { timeout: 30_000 }).toBe(true);
  expect(await page.evaluate(() => ((window as unknown as RV).reaver as any).scene.guide.dy)).toBeLessThan(-0.3);
  // switched off in the settings: no arrow
  await page.evaluate(() => { ((window as unknown as RV).reaver as any).scene.cfg.guide = false; });
  await expect.poll(() => page.evaluate(() => ((window as unknown as RV).reaver as any).scene.guide.shown), { timeout: 30_000 }).toBe(false);
  expect(errs).toEqual([]);
});

test('Autopilot: im Pausenmenü schalten, «Autopilot» steht im Bild, er räumt den Raum allein', async ({ page }) => {
  const errs = watch(page);
  // the pause menu belongs to the app: title, slot, workbench, start
  await fresh(page, '/?q=low');
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await page.locator('.bench-screen .btn.big').click();
  await waitWorld(page);
  await expect(page.locator('.h-auto.on')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.pause [data-act=autopilot]')).toBeVisible();
  await page.locator('.pause [data-act=autopilot]').click();
  await expect(page.locator('.pause [data-act=autopilot]')).toHaveClass(/on/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.pause')).toHaveCount(0);
  await expect(page.locator('.h-auto.on')).toBeVisible();
  expect(await page.evaluate(() => !!((window as unknown as RV).reaver as any).scene.bot)).toBe(true);
  expect(await page.evaluate(() => ((window as unknown as RV).reaver as any).app.settings.autopilot)).toBe(true);
  // the bot clears the room on its own (game time moved by fast)
  await expect.poll(() => page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.world.player.structure = r.world.player.structureMax; r.fast(4); return r.session.room.phase; }), { timeout: 120_000 }).toBe('clear');
  // and off again
  await page.keyboard.press('Escape');
  await page.locator('.pause [data-act=autopilot]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.h-auto.on')).toHaveCount(0);
  expect(await page.evaluate(() => !!((window as unknown as RV).reaver as any).scene.bot)).toBe(false);
  expect(errs).toEqual([]);
});

import { test, expect, watch, fresh, waitWorld, newPage, type RV } from './helpers';
import type { Page } from '@playwright/test';

/**
 * Screen findings of the second playtest (S1 to S6). No fixed waits: every check polls the game state and moves game
 * time with window.reaver.fast.
 */
const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };

/** a fake standard gamepad the test presses (navigator.getGamepads) */
async function fakePad(page: Page): Promise<(i: number) => Promise<void>> {
  await page.addInitScript(() => {
    const pad = { connected: true, id: 'test pad', index: 0, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    (window as unknown as { __pad: typeof pad }).__pad = pad;
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true });
  });
  const raf = (): Promise<unknown> => page.waitForFunction(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  return async (i: number): Promise<void> => {
    await page.evaluate((b) => { (window as any).__pad.buttons[b].pressed = true; }, i);
    await raf();
    await page.evaluate((b) => { (window as any).__pad.buttons[b].pressed = false; }, i);
    await raf();
  };
}

/** the equip button lies completely inside the viewport */
const equipInView = (page: Page): Promise<boolean> => page.evaluate(() => {
  const b = document.querySelector('.item-card [data-act=equip]');
  if (!b) return false;
  const r = b.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
});

test('S1: nach dem ersten Einsatz mit Fund: Ausrüsten am Handy sichtbar, mit Gamepad und Touch bedienbar', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const press = await fakePad(page);
  const errs = watch(page);
  await fresh(page, '/?safe&q=low');
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await expect(page.locator('.hangar-screen')).toBeVisible();
  await page.locator('.hangar-screen .btn.big').click();
  await waitWorld(page);
  // two head units with their fixed effect and stat rows are found and taken (the first mission's head slot is empty)
  for (let k = 0; k < 2; k++) {
    const n = await page.evaluate(() => ((window as unknown as RV).reaver.session as any).save.stash.length);
    await page.evaluate((i) => {
      const w = (window as unknown as RV).reaver.world as any, p = w.player;
      const u = i ? { base: 'nivex_head', maker: 'nivex', unit: 'glass_visor', prop: 'p_crit_chance' } : { base: 'ferrox_head', maker: 'ferrox', unit: 'rivet_head', prop: 'p_armor' };
      w.dropItem({ base: u.base, slot: 'head', maker: u.maker, rarity: 'normal', gs: 3, quality: 60, props: [{ id: u.prop, roll: 0.6 }], unit: u.unit }, p.x + 6, p.y + 4);
    }, k);
    await expect.poll(() => page.evaluate(() => !!((window as unknown as RV).reaver.session as any).offer), { timeout: 30_000 }).toBe(true);
    await page.evaluate(() => ((window as unknown as RV).reaver.session as any).take());
    await expect.poll(() => page.evaluate(() => ((window as unknown as RV).reaver.session as any).save.stash.length)).toBe(n + 1);
  }
  await expect.poll(() => page.evaluate(() => !!((window as unknown as RV).reaver as any).app.runScene()?.sys.isActive())).toBe(true);
  await page.evaluate(() => ((window as unknown as RV).reaver as any).app.runScene().abort());
  await expect(page.locator('.result-screen')).toBeVisible({ timeout: 30_000 });
  await page.locator('.result-screen [data-act=hangar]').click();
  await expect(page.locator('.hangar-screen')).toBeVisible();
  // the hangar opens on the find: a unit card with its fixed effect, the equip button fully in view
  await expect(page.locator('.item-card .cc-fx')).toBeVisible();
  expect(await equipInView(page)).toBe(true);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(() => equipInView(page)).toBe(true);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => equipInView(page)).toBe(true);
  const headEquipped = (): Promise<boolean> => page.evaluate(() => !!document.querySelector('.own-btn.eq'));
  expect(await headEquipped()).toBe(false);
  // gamepad (nav layer): from "Einsatz starten" right and down to the equip button, A equips
  const seen: string[] = [];
  for (let k = 0; k < 8; k++) {
    const act = await page.evaluate(() => (document.activeElement as HTMLElement)?.dataset.act);
    seen.push(await page.evaluate(() => { const e = document.activeElement as HTMLElement; return (e?.dataset.act ?? e?.dataset.key ?? e?.className ?? '') + ''; }));
    if (act === 'equip') break;
    await press(k === 0 ? 15 : 13);
  }
  await expect.poll(() => page.evaluate(() => (document.activeElement as HTMLElement)?.dataset.act), { message: seen.join(' > ') }).toBe('equip');
  await press(0);
  await expect.poll(headEquipped).toBe(true);
  // touch: tap the other find, its equip button is in view, tap equips it
  const other = page.locator('.own-btn:not(.eq)').first();
  await other.tap();
  await expect.poll(() => equipInView(page)).toBe(true);
  const uid = await other.getAttribute('data-uid');
  await page.locator('.item-card [data-act=equip]').tap();
  await expect(page.locator(`.own-btn.eq[data-uid="${uid}"]`)).toBeVisible();
  expect(errs).toEqual([]);
  await page.context().close();
});

test('S2: Kombo und Pause-Knopf am Handy getrennt, auch wenn die Tastatur benutzt wird', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const errs = watch(page);
  await page.goto('/?play&safe&q=low&seed=3');
  await waitWorld(page);
  const boxes = () => page.evaluate(() => {
    const a = document.querySelector('.h-combo')!.getBoundingClientRect(), b = document.querySelector('.touch .pau')!.getBoundingClientRect();
    const hit = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    return { hit, on: document.querySelector('.h-combo')!.classList.contains('on') };
  });
  for (const kb of [false, true]) {
    if (kb) await page.keyboard.press('KeyJ');
    await page.evaluate(() => { const p = ((window as unknown as RV).reaver.world as any).player; p.combo = 19; p.rank = 3; });
    await expect.poll(async () => (await boxes()).on).toBe(true);
    await expect.poll(async () => (await boxes()).hit).toBe(false);
  }
  // the renderer keeps elite plates clear of the same box
  expect(await page.evaluate(() => (window as unknown as RV).reaver.scene.rend.comboW)).toBeGreaterThan(0);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('S4: im Elite-Raum steht der Ausweich-Hinweis, bis einmal ausgewichen wurde', async ({ page }) => {
  const errs = watch(page);
  // the first mission from a new save (hints on), then straight to its elite room
  await fresh(page, '/?safe&q=low');
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await page.locator('.hangar-screen .btn.big').click();
  await waitWorld(page);
  await page.evaluate(() => { const s = (window as unknown as RV).reaver.session as any; s.jump(s.graph.nodes.find((n: any) => n.kind === 'elite').id); });
  await expect.poll(() => page.evaluate(() => ((window as unknown as RV).reaver.session as any).node.kind), { timeout: 30_000 }).toBe('elite');
  await waitWorld(page);
  await expect(page.locator('.h-hint.on')).toContainText('Perfekt-Ausweichen', { timeout: 20_000 });
  // it names the dash key and stays while time passes (no rest cycle)
  await expect(page.locator('.h-hint.on')).toContainText('[');
  await page.evaluate(() => ((window as unknown as RV).reaver as any).fast(15));
  await expect(page.locator('.h-hint.on')).toContainText('Perfekt-Ausweichen');
  // one dodge: the hint is done (pressed until the dash went through: the figure can be busy at the first press)
  await expect.poll(async () => {
    await page.keyboard.press('Space');
    return page.evaluate(() => document.querySelector('.h-hint.on')?.textContent ?? '');
  }).not.toContain('Perfekt-Ausweichen');
  expect(errs).toEqual([]);
});

test('S6: Ladeleiste zeigt leer und GELADEN (Zustand, auch beim Entladen), der Feuer-Knopf ebenso; ruhig ohne Pulsieren', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const errs = watch(page);
  await page.goto('/?q=low');
  await page.evaluate(() => localStorage.setItem('reaver-settings', JSON.stringify({ calm: true })));
  await page.goto('/?play&safe&q=low&seed=3');
  await waitWorld(page);
  const set = (f: number) => page.evaluate((k) => { const p = ((window as unknown as RV).reaver.world as any).player; p.charge = p.stats.chargeMax * k; }, f);
  await set(0);
  await expect(page.locator('.h-chg.empty')).toHaveCount(1);
  await expect(page.locator('.touch .fire.empty')).toHaveCount(1);
  await expect(page.locator('.h-chg .lbl')).toBeHidden();
  await set(1);
  await expect(page.locator('.h-chg.full .lbl')).toBeVisible();
  await expect(page.locator('.h-chg .lbl')).toHaveText('GELADEN');
  await expect(page.locator('.touch .fire.full')).toHaveCount(1);
  // reduce motion: steady glow, no animation on the bar or the fire button
  const anim = await page.evaluate(() => [getComputedStyle(document.querySelector('.h-chg .cb')!).animationName, getComputedStyle(document.querySelector('.touch .fire')!).animationName]);
  expect(anim).toEqual(['none', 'none']);
  // the state, not the fill (E-048): GELADEN stays while the discharge drains the bar, a bar filling up is not GELADEN
  await set(0.5);
  await expect(page.locator('.h-chg.full .lbl')).toBeVisible();
  await expect(page.locator('.touch .fire.full')).toHaveCount(1);
  await set(0);
  await expect(page.locator('.h-chg.full')).toHaveCount(0);
  await set(0.6);
  await expect(page.locator('.h-chg.full')).toHaveCount(0);
  await expect(page.locator('.touch .fire.full')).toHaveCount(0);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('F3: der erste volle Balken im ersten Einsatz erklärt den Zyklus, bis die erste starke Kugel fliegt', async ({ page }) => {
  const errs = watch(page);
  await fresh(page, '/?safe&q=low');
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await page.locator('.hangar-screen .btn.big').click();
  await waitWorld(page);
  await page.evaluate(() => ((window as unknown as RV).reaver as any).fast(2));
  await expect(page.locator('.h-hint.on')).not.toContainText('Ladung voll');
  // the bar fills: GELADEN, the hint names the fire key in the sentence and stays while time passes
  await page.evaluate(() => { const p = ((window as unknown as RV).reaver.world as any).player; p.charge = p.stats.chargeMax; ((window as unknown as RV).reaver as any).fast(0.1); });
  await expect(page.locator('.h-hint.on')).toContainText('Ladung voll', { timeout: 20_000 });
  await expect(page.locator('.h-hint.on')).toContainText('starke Schüsse');
  await page.evaluate(() => { const p = ((window as unknown as RV).reaver.world as any).player; ((window as unknown as RV).reaver as any).fast(12); p.charge = p.stats.chargeMax; });
  await expect(page.locator('.h-hint.on')).toContainText('Ladung voll');
  // the first strong round (fire pressed in ranged stance): the hint is done
  const box = page.locator('canvas').first();
  const b = (await box.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.7, b.y + b.height / 2);
  await page.mouse.down({ button: 'right' });
  await expect.poll(() => page.evaluate(() => ((window as unknown as RV).reaver.world as any).player.chargedShots), { timeout: 20_000 }).toBeGreaterThan(0);
  await page.mouse.up({ button: 'right' });
  await expect.poll(() => page.evaluate(() => document.querySelector('.h-hint.on')?.textContent ?? '')).not.toContain('Ladung voll');
  expect(errs).toEqual([]);
});

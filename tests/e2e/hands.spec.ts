import { test, expect, watch, waitWorld, newPage, fresh, type RV } from './helpers';

/** Zwei Hände (Zielbild R1, R2, Teil 2.1): ?hands= legt die Waffen in die Hände, rechte Hand zuerst */
test('?hands=blade,blade: die rechte Maustaste schlaegt mit der linken Klinge, kein Schuss', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=5&hands=blade,blade');
  await waitWorld(page);
  const hands = await page.evaluate(() => (window as unknown as RV).reaver.world.player.kit.hands.map((h: any) => h.melee?.base ?? h.gun?.base));
  expect(hands).toEqual(['blade', 'blade']);
  const c = page.locator('canvas').first();
  const box = (await c.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5);
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.swing), { timeout: 30_000 }).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.mHand)).toBe(1);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.shots)).toBe(0);
  expect(errs).toEqual([]);
});

test('?hands=fist,fist: beide Faeuste schlagen, Taste R wirkt die dritte Faust-Faehigkeit', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=5&hands=fist,fist');
  await waitWorld(page);
  const abs = await page.evaluate(() => (window as unknown as RV).reaver.world.player.kit.abilities.map((a: any) => a?.id));
  expect(abs).toEqual(['rocket_jab', 'ground_pound', 'shock_palm', 'fist_flurry']);
  await page.mouse.down({ button: 'left' });
  await page.mouse.up({ button: 'left' });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.swing), { timeout: 30_000 }).toBeGreaterThan(0);
  await page.keyboard.press('KeyR');
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.abilityCasts), { timeout: 30_000 }).toBe(1);
  expect(errs).toEqual([]);
});

/** Teil 2.2 Bild und Bedienung: jede Waffe in jeder Hand, Hand-Tasten, Touch, Werkbank */
test('?hands=pulse,scatter am Handy quer: beide Knöpfe zeigen das Fadenkreuz, beide Waffen feuern zugleich, die Figur hält beide', async ({ browser }) => {
  const page = await newPage(browser, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const errs = watch(page);
  await page.goto('/?play&safe&seed=5&hands=pulse,scatter');
  await waitWorld(page);
  // the big right-hand button and the left-hand button both carry the gun glyph (2.1: the right one showed a blade)
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.touch .atk .gl, .touch .fire .gl')].map((i) => (i as HTMLImageElement).src).filter((s, i, a) => a.indexOf(s) === i).length)).toBe(1);
  // the figure: both weapons in the hands, one shared stance set for two guns
  await expect.poll(() => page.evaluate(() => { const l = ((window as unknown as RV).reaver as any).lookSets(); return l ? [l.wR, l.wL, l.upR, l.upL].join() : ''; }), { timeout: 60_000 }).toBe('wpn:R,wpn:L,ranged:dual,ranged:dual');
  // both triggers held: both guns fire (each with its own cooldown)
  await page.evaluate(() => { const w = (window as unknown as RV).reaver.world; w.player.gunCd[0] = 0; w.player.gunCd[1] = 0; });
  const btn = async (sel: string) => (await page.locator(sel).boundingBox())!;
  const a = await btn('.touch .atk'), f = await btn('.touch .fire');
  const cdp = await page.context().newCDPSession(page);
  const pt = (b: { x: number; y: number; width: number; height: number }, id: number) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2, id });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt(a, 1), pt(f, 2)] });
  await expect.poll(() => page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.fast(0.5); return r.world.player.fireMask; }), { timeout: 30_000 }).toBe(3);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.shots)).toBeGreaterThan(1);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('Werkbank: eine Waffe in die linke Hand legen und die Hand wieder leeren', async ({ page }) => {
  const errs = watch(page);
  await fresh(page, '/?safe');
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await expect(page.locator('.bench-screen')).toBeVisible();
  await page.locator('[data-key="slot-handL"]').click();
  // the start blade into the left hand: the right hand is a fist now
  await page.locator('.own-btn', { hasText: /Klinge|Blade/ }).first().click();
  await page.locator('.sheet [data-hand=handL]').click();
  await expect(page.locator('canvas.doll')).toHaveAttribute('data-left', 'blade');
  await expect(page.locator('.slot-btn[data-key=slot-handR] b')).toHaveText(/Faust|Fist/);
  // the fist stands at the end of the row: it empties the hand
  await page.locator('.own-btn[data-uid="0"]').click();
  await page.locator('.sheet [data-act=unequip]').click();
  await expect(page.locator('canvas.doll')).toHaveAttribute('data-left', '');
  expect(errs).toEqual([]);
});

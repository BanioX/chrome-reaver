import { test, expect, watch, waitWorld, newPage, type RV } from './helpers';
import type { Page } from '@playwright/test';

/**
 * The tear-off close-up must show the tear (stage TEARFIX, E-047). A full tear on a staggered elite, played frame by
 * frame (the game loop sleeps, every step is one drawn frame of 1/60 s): from the tear until the part has landed the
 * flying part is completely on screen between the HUD bands (rule 1), never behind a figure, no text and no plate
 * lies across the part or the torn body (rule 2), the plate never crosses "ABGERISSEN" (rule 3), and the close-up
 * holds until the landing (rule 5). With rend.tearFx.recOn the renderer records every flight frame in rend.tearFx.rec
 * (canvas px).
 */
const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };

/** the elite room, only the elite left, the loop asleep */
async function eliteRoom(page: Page): Promise<void> {
  await page.goto('/?play&room=elite&safe&seed=1&q=low');
  await waitWorld(page);
  await expect.poll(() => page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.fast(0.1); return r.world.enemies.some((e: any) => e.alive && e.elite && e.spawnT <= 0); }), { timeout: 30_000 }).toBe(true);
  await page.evaluate(() => {
    const r = (window as unknown as RV).reaver as any;
    for (const e of r.world.enemies) if (e.alive && !e.elite) e.alive = false;
    r.scene.rend.tearFx.recOn = true; // the flight record is test-only
    r.world.tearPick = false; // the close-up, not the tear-off choice (Teil 2.4, tests/e2e/controls.spec.ts)
    r.scene.game.loop.sleep(); (window as any).__T = performance.now();
  });
}

/** put the elite at (where) and the player 22 px south of it, stagger it, press the finisher, step until landed */
async function tearAt(page: Page, where: 'wall' | 'open'): Promise<{ frames: any[]; landedInCloseUp: boolean; state: string; ey: number; wallY: number }> {
  return page.evaluate((wh) => {
    const r = (window as unknown as RV).reaver as any, w = r.world, p = w.player, g = r.scene.game, R = r.scene.rend;
    const e = w.enemies.find((q: any) => q.alive && q.elite);
    const L = w.level, o = [0, 0], cx = L.cols * 16 / 2;
    // the top wall above the middle of the room
    let y = L.rows * 16 / 2;
    while (y > 0 && !L.collide(cx, y, e.r, o)) y -= 1;
    const wallY = y;
    e.x = cx; e.y = wh === 'wall' ? wallY + 3 : L.rows * 16 / 2; e.vx = e.vy = 0;
    p.x = e.x; p.y = e.y + 22; p.aim = p.face = -Math.PI / 2;
    e.staggerT = 3; e.posture = e.postureMax;
    const step = (): void => { (window as any).__T += 1000 / 60; g.step((window as any).__T, 1000 / 60); };
    for (let i = 0; i < 20; i++) step(); // the camera settles on the new spot
    const n0 = R.tearFx.started, r0 = R.tearFx.rec.length;
    r.scene.tick({ ...r.scene.intent, attackP: true, attack: true });
    const state = p.state;
    let landedInCloseUp = false;
    for (let i = 0; i < 240; i++) {
      step();
      const f = R.tearFx.fl.find((q: any) => q.live && q.full);
      if (R.tearFx.landed) landedInCloseUp = R.tearFx.cu.on;
      if (R.tearFx.started > n0 && !f) break;
    }
    return { frames: R.tearFx.rec.slice(r0), landedInCloseUp, state, ey: e.y, wallY };
  }, where);
}

function rules(res: { frames: any[]; landedInCloseUp: boolean; state: string }): void {
  expect(res.state).toBe('finisher');
  const fr = res.frames.filter((q) => q.full);
  expect(fr.length).toBeGreaterThan(30); // the whole flight, frame by frame
  for (const q of fr) {
    const [x0, y0, x1, y1] = q.part, [, top, W, bottom] = q.safe;
    expect({ k: q.k, x0, y0, x1, y1 }).toEqual({ k: q.k, x0: Math.max(0, x0), y0: Math.max(top, y0), x1: Math.min(W, x1), y1: Math.min(bottom, y1) });
    expect({ k: q.k, behind: q.behind, over: q.over, plateOver: q.plateOver, cu: q.cu }).toEqual({ k: q.k, behind: 0, over: 0, plateOver: 0, cu: true });
  }
  expect(res.landedInCloseUp).toBe(true);
}

test('Abriss an der oberen Wand: das Teil fliegt sichtbar zur Seite, die Nahaufnahme hält bis zur Landung', async ({ page }) => {
  const errs = watch(page);
  await eliteRoom(page);
  const res = await tearAt(page, 'wall');
  expect(res.ey - res.wallY).toBeLessThan(12); // the elite stands at the wall
  rules(res);
  expect(errs).toEqual([]);
});

test('Abriss im offenen Raum, Schlag nach Norden: das Teil bleibt im Bild und vor den Figuren', async ({ page }) => {
  const errs = watch(page);
  await eliteRoom(page);
  rules(await tearAt(page, 'open'));
  expect(errs).toEqual([]);
});

test('Abriss an der oberen Wand am Handy (844 x 390)', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const errs = watch(page);
  await eliteRoom(page);
  rules(await tearAt(page, 'wall'));
  expect(errs).toEqual([]);
  await page.context().close();
});

test('Abriss: der Hinweis-Kasten verdeckt die Nahaufnahme nicht (Paket 0)', async ({ page }) => {
  const errs = watch(page);
  await eliteRoom(page);
  const res = await page.evaluate(() => {
    const r = (window as unknown as RV).reaver as any, w = r.world, p = w.player, g = r.scene.game, R = r.scene.rend, hud = r.scene.hud;
    const hint = document.querySelector('.h-hint') as HTMLElement;
    const e = w.enemies.find((q: any) => q.alive && q.elite);
    const L = w.level;
    e.x = L.cols * 16 / 2; e.y = L.rows * 16 / 2; e.vx = e.vy = 0;
    p.x = e.x; p.y = e.y + 22; p.aim = p.face = -Math.PI / 2;
    e.staggerT = 3; e.posture = e.postureMax;
    const step = (): void => { (window as any).__T += 1000 / 60; g.step((window as any).__T, 1000 / 60); };
    // a hint on screen before the tear (the first rooms show them)
    // (the steps run faster than real time: no fade, so the opacity is the end state of every frame)
    hint.style.transition = 'none';
    hud.showHint('Hinweis', 1e9);
    for (let i = 0; i < 20; i++) step();
    const before = getComputedStyle(hint).opacity;
    r.scene.tick({ ...r.scene.intent, attackP: true, attack: true });
    let cuFrames = 0, shown = 0, after = '';
    for (let i = 0; i < 400; i++) {
      step();
      if (R.tearFx.cu.on) { cuFrames++; if (hint.classList.contains('on') && getComputedStyle(hint).opacity !== '0') shown++; }
      else if (cuFrames > 0) { for (let k = 0; k < 30; k++) step(); after = hint.classList.contains('on') ? getComputedStyle(hint).opacity : 'off'; break; }
    }
    return { before, cuFrames, shown, after, on: hint.classList.contains('on') };
  });
  expect(res.before).toBe('1');
  expect(res.cuFrames).toBeGreaterThan(30);
  expect(res.shown).toBe(0);
  // the hint is back after the close-up (it still has its time)
  expect(res.after).not.toBe('0');
  expect(errs).toEqual([]);
});

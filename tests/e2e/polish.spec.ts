import { test, expect, watch, fresh, waitWorld, newPage, type RV } from './helpers';
import type { Page } from '@playwright/test';

/**
 * Polish of the screen after the playtest (finding numbers in the names): what must not break again. No fixed waits:
 * every check polls the game state and moves game time with window.reaver.fast.
 */
const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };

async function toBench(page: Page, url = '/?safe&q=low'): Promise<void> {
  await fresh(page, url);
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await expect(page.locator('.bench-screen')).toBeVisible();
}

/** top of the drawn boss (body and part images, client px) and the bottom of the HUD band above it */
function bossVsHud(page: Page): Promise<{ top: number; bottom: number; hud: number; feet: number }> {
  return page.evaluate(() => {
    const r = (window as unknown as RV).reaver as any, sc = r.scene, rend = sc.rend, cam = sc.cameras.main;
    const rect = sc.game.canvas.getBoundingClientRect(), k = rect.height / sc.game.scale.height;
    const toY = (y: number): number => rect.top + (y - cam.worldView.y) * cam.zoom * k;
    const idx = r.world.enemies.findIndex((e: any) => e.alive && e.boss);
    const imgs = [rend.eImg[idx], ...rend.bv.part].filter((im: any) => im.visible);
    let top = 1e9, bottom = -1e9;
    for (const im of imgs) { const b = im.getBounds(); top = Math.min(top, toY(b.y)); bottom = Math.max(bottom, toY(b.y + b.height)); }
    let hud = 0;
    for (const sel of ['.h-boss', '.h-obj']) { const el = document.querySelector(sel) as HTMLElement | null; if (el && getComputedStyle(el).display !== 'none') hud = Math.max(hud, el.getBoundingClientRect().bottom); }
    const p = r.world.player;
    const feet = rect.top + (rend.view.vy(p.x, p.y) - cam.worldView.y) * cam.zoom * k;
    return { top, bottom, hud, feet };
  });
}

test('Befund 1: Boss am Handy (844 x 390) ganz unter dem HUD, auch nah am Spieler', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const errs = watch(page);
  await page.goto('/?play&room=boss&safe&q=low&seed=3');
  await waitWorld(page);
  await expect.poll(() => page.evaluate(() => ((window as unknown as RV).reaver.world as any).enemies.some((e: any) => e.alive && e.boss)), { timeout: 30_000 }).toBe(true);
  // the player stands close below, beside and far below the boss; the camera follows (damped): poll after a step
  for (const [dx, dy] of [[0, 60], [30, 45], [-40, 120]]) {
    await page.evaluate(([x, y]) => { const w = (window as unknown as RV).reaver.world as any; const b = w.enemies.find((e: any) => e.alive && e.boss); w.player.x = b.x + x; w.player.y = b.y + y; }, [dx, dy]);
    await expect.poll(async () => {
      const m = await bossVsHud(page);
      return m.top >= m.hud - 2 && m.feet <= 390;
    }, { timeout: 20_000 }).toBe(true);
  }
  // the slim boss bar: no part icons, no mission strip during the boss
  await expect(page.locator('.h-boss .bparts')).toBeHidden();
  await expect(page.locator('.h-obj')).toBeHidden();
  expect(errs).toEqual([]);
  await page.context().close();
});

test('Befund 5: Werkbank am Handy nach einem Einsatz: nichts laeuft ueber, Ausgeruestetes und neue Funde im Bild', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const errs = watch(page);
  await toBench(page);
  // 30 finds as after a mission (copies of owned items with new uids), then the workbench opens on them
  const n = await page.evaluate(() => {
    const a = (window as unknown as RV).reaver.app as any, s = a.save;
    let uid = Math.max(...s.stash.map((i: any) => i.uid)) + 1;
    const base = s.stash.slice();
    const add: number[] = [];
    for (let k = 0; k < 30; k++) { const src = base[k % base.length]; const it = { ...src, uid: uid++ }; s.stash.push(it); add.push(it.uid); }
    s.last = { win: true, time: 300, kills: 40, rank: '-', credits: 50, scrap: 5 };
    a.lastFinds = add; a.freshFinds = true; a.bench();
    return add.length;
  });
  await expect(page.locator('.bench-screen')).toBeVisible();
  // nothing of the screen leaves the viewport (scrolling lists and the card's scrolling stat rows excepted; the
  // card itself and its actions are checked: playtest 2, S1)
  const out = await page.evaluate(() => {
    const bad: string[] = [];
    for (const e of document.querySelectorAll('.bench-screen *')) {
      if ((e as HTMLElement).closest('.owned, .sh-body')) continue;
      const r = e.getBoundingClientRect();
      if (r.width && r.height && (r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1)) bad.push((e as HTMLElement).className);
    }
    return bad;
  });
  expect(out).toEqual([]);
  // the equipped item and a new find stand inside the visible part of the list
  const inList = (sel: string) => page.evaluate((q) => {
    const box = document.querySelector('.owned')!.getBoundingClientRect(), el = document.querySelector(q);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && r.left >= box.left - 1 && r.right <= box.right + 1;
  }, sel);
  expect(await inList('.own-btn.eq')).toBe(true);
  expect(await inList('.own-btn:not(.eq) .new')).toBe(true);
  // all eight primary slots are listed; the finds count of the last mission equals the result screen's way
  await expect(page.locator('.slot-btn')).toHaveCount(8);
  await expect(page.locator('.last-result')).toContainText(`${n} Funde`);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('H1: Schalter aus dem Hash (#play, #stress-low) und lesbare Debug-Anzeige', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const errs = watch(page);
  await page.goto('/#play');
  await waitWorld(page);
  expect(await page.evaluate(() => ((window as unknown as RV).reaver.scene as any).cfg.mode)).toBe('play');
  await page.goto('about:blank');
  await page.goto('/#stress-low');
  await page.waitForFunction(() => ((window as unknown as RV).reaver?.world?.alive ?? 0) >= 100, null, { timeout: 60_000 });
  expect(await page.evaluate(() => (window as unknown as RV).reaver.scene.rend.quality)).toBe('low');
  await expect(page.locator('.debug')).toContainText('FPS', { timeout: 10_000 });
  await expect(page.locator('.debug')).toContainText('low');
  const fs = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.debug')!).fontSize));
  expect(fs).toBeGreaterThanOrEqual(11);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('H7: Bewegung reduzieren: kein Blitz, kein Wackeln, kein Zoom, keine Funken', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?q=low');
  await page.evaluate(() => localStorage.setItem('reaver-settings', JSON.stringify({ calm: true })));
  await page.goto('/?play&bot&safe&q=low&seed=7');
  await waitWorld(page);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.scene.rend.settings.calm)).toBe(true);
  for (let k = 0; k < 12; k++) {
    await page.evaluate(() => ((window as unknown as RV).reaver as any).fast(1));
    const m = await page.evaluate(() => {
      const r = (window as unknown as RV).reaver as any, rend = r.scene.rend, cam = r.scene.cameras.main;
      const sparks = rend.parts.imgs.filter((i: any) => i.visible && i.frame.name === 'fx/spark').length;
      return { flash: rend.flashA as number, sparks, zoom: cam.zoom / rend.baseZoom, mid: Math.abs(cam.midPoint.x) + Math.abs(cam.midPoint.y) };
    });
    expect(m.flash).toBe(0);
    expect(m.sparks).toBe(0);
    expect(m.zoom).toBeLessThanOrEqual(1.0001);
    expect(m.mid).toBeLessThan(0.01);
  }
  expect(await page.evaluate(() => ((window as unknown as RV).reaver.world as any).kills ?? 1)).toBeGreaterThanOrEqual(0);
  expect(errs).toEqual([]);
});

test('H7: Vergleichskarte mit dem Gamepad (Navigations-Schicht): Steuerkreuz und A', async ({ page }) => {
  const errs = watch(page);
  // a fake pad the test presses (navigator.getGamepads)
  await page.addInitScript(() => {
    const pad = { connected: true, id: 'test pad', index: 0, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    (window as unknown as { __pad: typeof pad }).__pad = pad;
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true });
  });
  const press = async (i: number): Promise<void> => {
    await page.evaluate((b) => { (window as any).__pad.buttons[b].pressed = true; }, i);
    await page.waitForFunction(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
    await page.evaluate((b) => { (window as any).__pad.buttons[b].pressed = false; }, i);
    await page.waitForFunction(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  };
  await toBench(page);
  await page.locator('.bench-screen .btn.big').click();
  await waitWorld(page);
  const before = await page.evaluate(() => ((window as unknown as RV).reaver.session as any).save.stash.length);
  await page.evaluate(() => {
    const r = (window as unknown as RV).reaver as any, s = r.session, w = s.world, p = w.player;
    const it = s.save.stash.find((i: any) => i.slot === 'melee');
    const seed = { ...it, unit: 'rust_edge', abilities: ['whirl_cut', 'leap_strike'] }; delete seed.uid;
    w.dropItem(seed, p.x + 6, p.y + 4);
  });
  await expect(page.locator('.h-offer.on')).toBeVisible({ timeout: 30_000 });
  await page.locator('.h-offer.on').click();
  await expect(page.locator('.compare')).toBeVisible();
  // the find is a weapon: its damage lines stand in the card (lead note H4)
  await expect(page.locator('.compare .drow.wl').first()).toBeVisible();
  // pad: the focus starts on "equip" (the default hand); the d-pad reaches "take" (Teil 2.2: the other hand's button
  // stands between them), A presses it
  const act = () => page.evaluate(() => (document.activeElement as HTMLElement)?.dataset.act);
  await expect.poll(act).toBe('equip');
  const seen: string[] = [];
  for (let i = 0; i < 6 && (await act()) !== 'take'; i++) { await press(i < 3 ? 15 : 13); seen.push(String(await act())); }
  expect(await act(), seen.join(' > ')).toBe('take');
  await press(0);
  await expect(page.locator('.compare')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => ((window as unknown as RV).reaver.session as any).save.stash.length)).toBe(before + 1);
  expect(errs).toEqual([]);
});

test('H6: jedes Einsatz-Ende meldet sich genau einmal bei der automatischen Qualitaet', async ({ page }) => {
  const errs = watch(page);
  await toBench(page);
  const seam = () => page.evaluate(() => ({ ...((window as unknown as RV).reaver as any).qualitySeam }));
  const abort = async (): Promise<void> => {
    await waitWorld(page);
    await expect.poll(() => page.evaluate(() => !!((window as unknown as RV).reaver as any).app.runScene()?.sys.isActive())).toBe(true);
    await page.evaluate(() => ((window as unknown as RV).reaver as any).app.runScene().abort());
    await expect(page.locator('.result-screen')).toBeVisible({ timeout: 30_000 });
  };
  await page.locator('.bench-screen .btn.big').click();
  await abort();
  expect(await seam()).toEqual({ starts: 1, ends: 1 });
  await page.locator('.result-screen [data-act=again]').click();
  await abort();
  expect(await seam()).toEqual({ starts: 2, ends: 2 });
  await page.locator('.result-screen [data-act=bench]').click();
  await expect(page.locator('.bench-screen')).toBeVisible();
  expect(await seam()).toEqual({ starts: 2, ends: 2 });
  expect(errs).toEqual([]);
});

// Spieltest 21.12.2026 (E-077): no aim lines of ordinary enemies by default, the light around Null samples smooth
test('Spieltest 21.12.: Ziel-Linien aus, Licht und Schein ohne Pixelblöcke', async ({ browser }) => {
  for (const q of ['medium', 'low']) {
    const page = await newPage(browser, PHONE);
    const errs = watch(page);
    await fresh(page, `/?play&safe&seed=7&q=${q}`);
    await waitWorld(page);
    const st = await page.evaluate(() => { const r = (window as unknown as RV).reaver.scene.rend; return { aim: !!r.settings.aimLines, light: r.lightTex?.smoothPixelArt, glow: r.glowTex?.smoothPixelArt }; });
    expect(st).toEqual({ aim: false, light: false, glow: false });
    // an enemy still aims at Null: the line telegraph stays in the logic (the bot reads it), only the screen drops it
    await expect.poll(() => page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.fast(0.1); return r.world.areas.some((a: any) => a.alive && a.kind === 'telegraph' && a.shape === 1); }), { timeout: 60_000 }).toBe(true);
    expect(errs).toEqual([]);
    await page.context().close();
  }
});

// Spieltest 21.12.2026 (E-077): the cache container looked usable, but the phone had no button for it
test('Spieltest 21.12.: am Handy öffnet die Aufheben-Taste den Vorrat', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const errs = watch(page);
  await fresh(page, '/?play&room=cache&safe&seed=7&q=low');
  await waitWorld(page);
  const btn = page.locator('.tbtn.int');
  await expect(btn).toHaveClass(/hide/);
  await page.evaluate(() => { const r = (window as unknown as RV).reaver as any, c = r.session.layout.container, p = r.world.player; p.x = c.x; p.y = c.y + 26; r.fast(0.2); });
  await expect(btn).not.toHaveClass(/hide/);
  await expect(page.locator('body')).toContainText('Vorrat öffnen');
  await btn.dispatchEvent('pointerdown');
  await expect.poll(() => page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.fast(0.05); return r.session.layout.container.open; })).toBe(true);
  await btn.dispatchEvent('pointerup');
  expect(errs).toEqual([]);
  await page.context().close();
});

// Spieltest 21.12.2026 (E-077): the see-through view of Null is a thin outline at his true size, only when covered
test('Spieltest 21.12.: Röntgen-Umriss nur verdeckt und in richtiger Grösse', async ({ browser }) => {
  const page = await newPage(browser, PHONE);
  const errs = watch(page);
  await fresh(page, '/?play&room=cache&safe&seed=7&q=low');
  await waitWorld(page);
  const sil = () => page.evaluate(() => { const rend = ((window as unknown as RV).reaver as any).scene.rend, im = rend.pSil.img, b = rend.pv.body.lower; return { on: im.visible, hidden: rend.playerHidden, n: rend.pSil.n, scale: rend.pSil.helpers[0].scaleX / b.scaleX }; });
  await expect.poll(async () => (await sil()).on).toBe(false);
  // behind the pillar of this room (seed 7: one pillar), then back in the open
  const ok = await page.evaluate(() => { const r = (window as unknown as RV).reaver as any, q = r.world.level.props.find((p: any) => p.model === 'pillar'); if (!q) return false; const p = r.world.player; p.x = q.x; p.y = q.y - 14; r.fast(0.3); p.x = q.x; p.y = q.y - 14; return true; });
  expect(ok).toBe(true);
  await expect.poll(async () => { const s = await sil(); return s.on && s.hidden; }).toBe(true);
  const s = await sil();
  // the whole figure (legs and upper body at least), at the scale of the body images (3x texture resolution)
  expect(s.n).toBeGreaterThanOrEqual(2);
  expect(s.scale).toBe(3);
  await page.evaluate(() => { const r = (window as unknown as RV).reaver as any, p = r.world.player; p.x -= 70; p.y += 40; r.fast(0.3); });
  await expect.poll(async () => (await sil()).on).toBe(false);
  expect(errs).toEqual([]);
  await page.context().close();
});

/**
 * Null's light share: the frame with his light minus the frame without it (body, shadow and ring hidden, game loop
 * asleep, the same frame drawn again), on screen around his feet and on the light and glow maps themselves. Pixels
 * that differ between two equal frames (pulsing ring, guide arrows) are left out. Returns the darkest change on screen
 * (his light must never take light away) and per map the darkest change and the biggest change on a band two texels
 * wide just inside the border of his stamp's square quad: a soft round light has nothing left there, a box shows.
 */
type Share = { brightest: number; darkest: number; maps: { darkest: number; border: number }[] };
async function nullLightShare(page: Page): Promise<Share> {
  return page.evaluate(async () => {
    const r = (window as unknown as RV).reaver as any, R = r.scene.rend, g = r.game, w = r.world;
    const flags = { off: false };
    const maps = (R.tier.glowMap ? [R.lightTex, R.glowTex] : [R.lightTex]).filter(Boolean);
    const quad = maps.map(() => ({ x: 0, y: 0, h: 0 }));
    maps.forEach((t: any, mi: number) => {
      const st = t.stamp.bind(t);
      t.stamp = (k: string, f: string, x: number, y: number, o: any) => {
        if (o.tint !== 0x9fb4e0) return st(k, f, x, y, o);
        Object.assign(quad[mi], { x, y, h: 64 * o.scale });
        return flags.off ? t : st(k, f, x, y, o);
      };
    });
    const dp = R.drawPlayer.bind(R);
    R.drawPlayer = (...a: unknown[]) => { dp(...a); R.pShadow.setVisible(false); R.pRing.setVisible(false); for (const k of ['lower', 'back', 'upper', 'wR', 'wL', 'wTrophy']) R.pv.body[k]?.setVisible(false); R.gBlade.clear(); };
    g.loop.sleep();
    const T = performance.now(), cam = R.sc.cameras.main, cv = g.canvas as HTMLCanvasElement;
    const k = cv.width / g.scale.width;
    const cx = Math.round((R.view.vx(w.player.x, w.player.y) - cam.worldView.x) * cam.zoom * k), cy = Math.round((R.view.vy(w.player.x, w.player.y) - cam.worldView.y) * cam.zoom * k);
    const half = Math.round(56 * 1.3 * cam.zoom * k), n = half * 2;
    const pixels = (img: HTMLImageElement, wd: number, ht: number): Uint8ClampedArray => {
      const c = document.createElement('canvas'); c.width = wd; c.height = ht;
      const x = c.getContext('2d')!; x.drawImage(img, 0, 0);
      return x.getImageData(0, 0, wd, ht).data;
    };
    const dims: number[][] = [];
    const grab = async (off: boolean): Promise<{ scr: Float32Array; maps: Uint8ClampedArray[] }> => {
      flags.off = off;
      for (const d of R.dyn) d.t = d.life;
      const scr = new Promise<Float32Array>((res) => g.renderer.snapshotArea(cx - half, cy - half, n, n, (img: HTMLImageElement) => {
        const px = pixels(img, n, n), l = new Float32Array(n * n);
        for (let i = 0; i < l.length; i++) l[i] = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3;
        res(l);
      }));
      for (let i = 0; i < 3; i++) g.step(T, 0);
      const s = await scr;
      const m: Uint8ClampedArray[] = [];
      for (const t of maps) m.push(await new Promise<Uint8ClampedArray>((res) => t.snapshot((img: HTMLImageElement) => { dims.push([img.width, img.height]); res(pixels(img, img.width, img.height)); })));
      return { scr: s, maps: m };
    };
    const a = await grab(false), b = await grab(true), a2 = await grab(false);
    g.loop.wake();
    let darkest = 0, brightest = 0;
    for (let i = 0; i < n * n; i++) {
      if (Math.abs(a.scr[i] - a2.scr[i]) > 2) continue;
      const d = a.scr[i] - b.scr[i];
      darkest = Math.min(darkest, d); brightest = Math.max(brightest, d);
    }
    const out = maps.map((t: any, mi: number) => {
      const A = a.maps[mi], B = b.maps[mi], C = a2.maps[mi], W = dims[mi][0], H = dims[mi][1], q = quad[mi];
      // the corners of his stamp's square, outside its round light: centre = centroid of his share, half side scaled
      // from the texture to the framebuffer the snapshot reads
      let sw = 0, mx = 0, my = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, d = Math.abs(A[i * 4] - B[i * 4]) + Math.abs(A[i * 4 + 2] - B[i * 4 + 2]); sw += d; mx += d * x; my += d * y; }
      const qx = mx / Math.max(1, sw) + 0.5, qy = my / Math.max(1, sw) + 0.5, h = q.h * W / t.width;
      let dk = 0, border = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        let still = true;
        for (let c = 0; c < 3; c++) if (Math.abs(A[i * 4 + c] - C[i * 4 + c]) > 1) still = false;
        if (!still) continue;
        const dx = x + 0.5 - qx, dy = y + 0.5 - qy;
        const corner = Math.max(Math.abs(dx), Math.abs(dy)) <= h * 0.97 && Math.hypot(dx, dy) >= h * 1.08;
        for (let c = 0; c < 3; c++) {
          const d = A[i * 4 + c] - B[i * 4 + c];
          dk = Math.min(dk, d);
          if (corner) border = Math.max(border, Math.abs(d));
        }
      }
      return { darkest: dk, border };
    });
    return { brightest, darkest, maps: out };
  });
}

// Spieltest 21.12.2026 (E-077 addendum): a box with hard edges ran along with Null. Cause: the glow map started
// see-through and Phaser's ADD is (ONE, DST_ALPHA), so the square quad of his light dimmed the room's glow inside it
test('Spieltest 21.12.: um Null kein Viereck, sein Licht nur weich und hell', async ({ browser }) => {
  for (const q of ['high', 'medium', 'low']) {
    const page = await newPage(browser, PHONE);
    const errs = watch(page);
    await fresh(page, `/?play&room=cache&safe&seed=7&q=${q}`);
    await waitWorld(page);
    await page.evaluate(() => { const r = (window as unknown as RV).reaver as any; r.world.player.x = 140; r.world.player.y = 200; r.fast(0.5); });
    const s = await nullLightShare(page);
    // his light is there and never darkens the screen
    expect(s.brightest, q).toBeGreaterThan(3);
    expect(s.darkest, q).toBeGreaterThanOrEqual(-2);
    // on the maps: no texel loses light; on the glow map (high, medium) nothing changes in the corners of his stamp's
    // square (the light map runs into its ceiling of 1 around him, so the centroid of his share is not his centre there)
    for (const m of s.maps) expect(m.darkest, q).toBeGreaterThanOrEqual(-1);
    if (s.maps[1]) expect(s.maps[1].border, q).toBeLessThanOrEqual(1);
    expect(errs).toEqual([]);
    await page.context().close();
  }
});

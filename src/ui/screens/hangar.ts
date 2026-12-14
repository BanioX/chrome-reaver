/**
 * Hangar: noch bewusst leer. Überschrift, Null als langsam drehende Figur in der Mitte (Ruhebilder durch alle
 * 16 Richtungen aus dem Atlas), Name, letztes Ergebnis, Einsatz starten, Einstellungen.
 * Bau, Lager und Werkstatt folgen in späteren Ausbaustufen. Vom Hangar in den Kampf: ein Tipp.
 */
import type { App } from '../app';
import { h, fmtTime, fmtNum } from '../dom';
import { glyph } from '../glyphs';
import { t } from '../../i18n';
import { topBar } from './common';

export function hangarScreen(app: App): void {
  const s = app.save!;
  const last = s.last;
  const result = last
    ? h('p.last-result', glyph(last.win ? 'check' : 'cross', 18), ' ',
      t(last.win ? 'hangar.lastWin' : 'hangar.lastLose', { r: last.rank, k: last.kills, t: fmtTime(last.time) }),
      h('span.dim', '  +', fmtNum(last.credits), ' ', t('ui.credits'), ' · +', fmtNum(last.scrap), ' ', t('ui.scrap')))
    : h('p.last-result.dim', t('hangar.noRun'));
  const el = h('div.hangar-screen',
    topBar(app, t('hangar.title'), () => app.title()),
    h('div.hangar-body',
      h('div.bay', turntable('hero')),
      h('div.hangar-side',
        h('div.pilot', h('small', t('hangar.pilot')), h('b', s.name)),
        result,
        h('button.btn.big.go', { 'data-autofocus': true, onclick: () => app.play() }, t('hangar.start')),
        h('button.btn', { onclick: () => app.openSettings() }, t('ui.settings')),
      ),
    ),
  );
  app.show(el, { onBack: () => app.title() }, 'hub');
}

// ------------------------------------------------------------------------------------- Drehteller
interface AtlasFrame { filename: string; frame: { x: number; y: number; w: number; h: number }; pivot: { x: number; y: number } }
interface AtlasJson { textures: { image: string; frames: AtlasFrame[] }[] }
interface Pic { img: HTMLImageElement; f: AtlasFrame }
let atlas: Promise<Map<string, Pic>> | null = null;
/** Atlas einmal laden (Bilder und Ankerpunkte), für scharfes Zeichnen auf einer Leinwand */
function loadAtlas(): Promise<Map<string, Pic>> {
  atlas ??= (async () => {
    const base = 'assets/gen/';
    const j = (await (await fetch(base + 'atlas.json')).json()) as AtlasJson;
    const out = new Map<string, Pic>();
    await Promise.all(j.textures.map(async (tex) => {
      const img = new Image();
      img.src = base + tex.image;
      await img.decode().catch(() => undefined);
      for (const f of tex.frames) out.set(f.filename, { img, f });
    }));
    return out;
  })();
  return atlas;
}

/** Figur aus dem Atlas, die sich langsam dreht und dabei die Ruhebilder abspielt. Hält an, sobald sie entfernt ist. */
function turntable(fig: string): HTMLCanvasElement {
  const cv = h<'canvas'>('canvas.turntable', { 'aria-hidden': 'true' });
  const ctx = cv.getContext('2d');
  const DIRS = 16, TURN_MS = 6400, IDLE_MS = 140;
  let pics: Map<string, Pic> | null = null, frames = 0, mounted = false;
  void loadAtlas().then((m) => { pics = m; while (m.has(`${fig}/idle/${frames}/0`)) frames++; });
  const t0 = performance.now();
  const draw = (now: number): void => {
    if (!cv.isConnected) { if (mounted) return; requestAnimationFrame(draw); return; }
    mounted = true;
    requestAnimationFrame(draw);
    if (!ctx || !pics || !frames) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    const el = now - t0;
    // Blickrichtung: dreht im Uhrzeigersinn, beginnt schräg zur Kamera
    const d = (Math.floor((el / TURN_MS) * DIRS) + 5) % DIRS;
    const fi = Math.floor(el / IDLE_MS) % frames;
    const p = pics.get(`${fig}/idle/${fi}/${d}`);
    if (!p) return;
    const sc = Math.max(1, Math.min(Math.round(8 * dpr), Math.floor(Math.min((H * 0.8) / 40, (W * 0.8) / 30))));
    const cx = W / 2, by = H * 0.86;
    // Bodenplatte: Schatten und Kühlmittel-Ring
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.beginPath(); ctx.ellipse(cx, by, sc * 11, sc * 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(63,224,255,.55)'; ctx.lineWidth = Math.max(1, sc * 0.5);
    ctx.beginPath(); ctx.ellipse(cx, by, sc * 15, sc * 5.6, 0, 0, Math.PI * 2); ctx.stroke();
    const f = p.f.frame;
    const x = Math.round(cx - p.f.pivot.x * f.w * sc), y = Math.round(by - p.f.pivot.y * f.h * sc);
    ctx.drawImage(p.img, f.x, f.y, f.w, f.h, x, y, f.w * sc, f.h * sc);
  };
  requestAnimationFrame(draw);
  return cv;
}

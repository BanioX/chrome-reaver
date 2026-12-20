/**
 * Render quality tiers (design 8, lead facts F1/F2) and the automatic quality.
 *
 * Tiers are data: high = the desktop picture, medium = the touch picture (bloom with fewer blur steps, no colour
 * fringes), low = no camera filters (a tint rectangle gives the colour feedback), smaller particle and light budgets.
 * Start tier by device: desktop high, touch medium, software rasterizer low. The URL switch ?q=high|medium|low forces
 * a tier, a manual choice in the settings ("Bildqualitaet") too; both switch the automatic controller off.
 * The automatic controller steps one tier down when the median real frame interval of the last 3 s lies above 20 ms
 * (at most once per 5 s, never on frames distorted by a pause, a finisher, slow motion or a staging freeze) and
 * never up during a mission; after a whole mission well above 58 fps it tries one tier up (at most to the device
 * tier). The reached tier is remembered per device (localStorage) and the next start begins there.
 */
import { switches } from '../game/switches';
export type Quality = 'high' | 'medium' | 'low';
export type QualityPref = 'auto' | Quality;
export const QUALITIES: readonly Quality[] = ['high', 'medium', 'low'];
export const QUALITY_PREFS: readonly QualityPref[] = ['auto', 'high', 'medium', 'low'];

export interface QualityTier {
  /** camera filters: colour matrix, bloom, vignette (off: tint rectangle for overclock / low structure) */
  filters: boolean;
  bloomRadius: number;
  bloomSteps: number;
  /** colour fringes on heavy hits */
  chroma: boolean;
  /** particle cap (the pool size of the device is the upper bound) */
  particles: number;
  /** projectile lights per frame (nearest to the player) */
  projLights: number;
  /** resolution of the light and glow maps relative to the view */
  lightScale: number;
  /** pooled damage numbers in use */
  dmgTexts: number;
  /** new damage numbers per frame (labels such as broken armour always show) */
  numbersPerFrame: number;
  /** spark trails behind projectiles */
  trails: boolean;
  /** coloured additive glow map over the floor (a second set of light stamps) */
  glowMap: boolean;
  /**
   * warm rim copies of the enemies only while at most this many are drawn (Paket 0, perf: a crowd of the stress test
   * pays one image less per enemy; the rooms of the game keep at most a dozen alive, so they always have their rims)
   */
  rimCrowd: number;
}

export const TIERS: Record<Quality, QualityTier> = {
  high: { filters: true, bloomRadius: 3, bloomSteps: 4, chroma: true, particles: 1400, projLights: 24, lightScale: 0.5, dmgTexts: 48, numbersPerFrame: 99, trails: true, glowMap: true, rimCrowd: 64 },
  medium: { filters: true, bloomRadius: 2, bloomSteps: 2, chroma: false, particles: 700, projLights: 24, lightScale: 0.5, dmgTexts: 48, numbersPerFrame: 99, trails: true, glowMap: true, rimCrowd: 48 },
  low: { filters: false, bloomRadius: 0, bloomSteps: 0, chroma: false, particles: 320, projLights: 8, lightScale: 0.25, dmgTexts: 24, numbersPerFrame: 3, trails: false, glowMap: false, rimCrowd: 32 },
};

/** the automatic controller (numbers of the stage brief) */
export const AUTO_Q = { windowMs: 3000, slowMs: 20, gapMs: 5000, checkMs: 500, upFps: 58, minMissionFrames: 600 } as const;

const rank = (q: Quality): number => QUALITIES.indexOf(q);
const lower = (q: Quality): Quality => QUALITIES[Math.min(QUALITIES.length - 1, rank(q) + 1)];
const higher = (q: Quality): Quality => QUALITIES[Math.max(0, rank(q) - 1)];
export const isQuality = (v: unknown): v is Quality => v === 'high' || v === 'medium' || v === 'low';

const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|microsoft basic render|lavapipe|mesa offscreen/i;

/** Pure start tier: forced value of the URL switch wins, else low for a software renderer, medium on touch, high */
export function qualityFor(renderer: string, forced: string | null, touch = false): Quality {
  if (isQuality(forced)) return forced;
  if (SOFTWARE.test(renderer)) return 'low';
  return touch ? 'medium' : 'high';
}

/**
 * Pure automatic controller: real frame intervals in, tier changes out. No allocation per frame (ring buffers;
 * the median sorts a scratch copy at most every AUTO_Q.checkMs).
 */
export class AutoQuality {
  tier: Quality;
  /** upper bound for steps up (the device tier) */
  readonly cap: Quality;
  private ms = new Float32Array(1024);
  private at = new Float64Array(1024);
  private head = 0; private n = 0;
  private scratch = new Float32Array(1024);
  /** clock: sum of all frame intervals seen (ms) */
  private t = 0;
  private winStart = 0; private lastChange = -Infinity; private lastCheck = 0;
  /** mission statistics: undistorted frames and their time */
  private mFrames = 0; private mMs = 0; private mDown = false;

  constructor(start: Quality, cap: Quality = 'high') {
    this.cap = cap;
    this.tier = rank(start) < rank(cap) ? cap : start;
  }

  /** one real frame interval; distorted = pause, finisher, slow motion, staging freeze. Returns the new tier or null */
  frame(ms: number, distorted: boolean): Quality | null {
    if (!(ms > 0)) return null;
    this.t += ms;
    if (distorted) { this.reset(); return null; }
    this.mFrames++; this.mMs += ms;
    const i = this.head; this.ms[i] = ms; this.at[i] = this.t;
    this.head = (i + 1) % this.ms.length; if (this.n < this.ms.length) this.n++;
    if (this.t - this.lastCheck < AUTO_Q.checkMs) return null;
    this.lastCheck = this.t;
    if (this.tier === 'low' || this.t - this.winStart < AUTO_Q.windowMs || this.t - this.lastChange < AUTO_Q.gapMs) return null;
    if (this.median(this.t - AUTO_Q.windowMs) <= AUTO_Q.slowMs) return null;
    this.tier = lower(this.tier);
    this.lastChange = this.t; this.mDown = true;
    this.reset();
    return this.tier;
  }

  /** a new mission begins: fresh statistics */
  missionStart(): void { this.mFrames = 0; this.mMs = 0; this.mDown = false; }

  /** the mission ended: one tier up when it ran well above AUTO_Q.upFps without a step down. Returns the tier or null */
  missionEnd(): Quality | null {
    const ok = !this.mDown && this.mFrames >= AUTO_Q.minMissionFrames && this.mMs > 0 && (this.mFrames * 1000) / this.mMs > AUTO_Q.upFps;
    this.missionStart();
    if (!ok || rank(this.tier) <= rank(this.cap)) return null;
    this.tier = higher(this.tier);
    this.reset();
    return this.tier;
  }

  /** forget the window (after a tier change or a distorted frame the timing starts again) */
  private reset(): void { this.n = 0; this.winStart = this.t; }

  private median(from: number): number {
    let k = 0;
    const L = this.ms.length;
    for (let j = 0; j < this.n; j++) {
      const i = (this.head - 1 - j + L) % L;
      if (this.at[i] < from) break;
      this.scratch[k++] = this.ms[i];
    }
    if (!k) return 0;
    const a = this.scratch.subarray(0, k).sort();
    return k % 2 ? a[(k - 1) >> 1] : (a[k / 2 - 1] + a[k / 2]) / 2;
  }
}

// ---------------------------------------------------------------- the device-wide state (boot, settings, run scene)

const STORE_KEY = 'reaver-quality';
function stored(): Quality | null {
  try { const v = localStorage.getItem(STORE_KEY); return isQuality(v) ? v : null; } catch { return null; }
}
function store(q: Quality): void { try { localStorage.setItem(STORE_KEY, q); } catch { /* embedded frame */ } }

let renderer = '';
let device: Quality | null = null;
let forced: Quality | null = null;
let pref: QualityPref = 'auto';
let auto: AutoQuality | null = null;
let mission: object | null = null;
let listener: ((q: Quality) => void) | null = null;

/** Unmasked renderer string of a WebGL context ('' when the browser hides it or there is none) */
function rendererOf(gl: WebGLRenderingContext | WebGL2RenderingContext | null | undefined): string {
  if (!gl) return '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
  } catch { return ''; }
}
function isTouch(): boolean {
  try { return ('ontouchstart' in window || navigator.maxTouchPoints > 0) && matchMedia('(pointer: coarse)').matches; } catch { return false; }
}

/** Active tier and the renderer string; the first call with a context reads the renderer and the URL switch */
export function renderQuality(gl?: WebGLRenderingContext | WebGL2RenderingContext | null): { q: Quality; renderer: string; auto: boolean } {
  if (device === null) {
    const f = switches().q;
    forced = isQuality(f) ? f : null;
    renderer = rendererOf(gl);
    device = qualityFor(renderer, null, isTouch());
    const s = stored();
    auto = new AutoQuality(s ?? device, device);
  }
  return { q: currentQuality(), renderer, auto: isAuto() };
}

/** the tier the renderer uses now */
export function currentQuality(): Quality {
  if (forced) return forced;
  if (pref !== 'auto') return pref;
  return auto?.tier ?? device ?? 'high';
}
/** true while the automatic controller decides */
export const isAuto = (): boolean => !forced && pref === 'auto';

/** settings: "Bildqualitaet" (auto or a fixed tier); a fixed tier switches the controller off */
export function setQualityPref(p: QualityPref): void {
  const before = device === null ? null : currentQuality();
  pref = QUALITY_PREFS.includes(p) ? p : 'auto';
  if (before !== null && currentQuality() !== before) listener?.(currentQuality());
}

/** the live renderer listens for tier changes (one at a time); returns the unsubscribe */
export function onQualityChange(fn: (q: Quality) => void): () => void {
  listener = fn;
  return () => { if (listener === fn) listener = null; };
}

function changed(q: Quality | null): void {
  if (!q) return;
  store(q);
  listener?.(q);
}

/** run scene: one real frame interval (ms) and whether something distorts the timing */
export function qualityFrame(ms: number, distorted: boolean): void {
  if (!auto || !isAuto()) return;
  changed(auto.frame(ms, distorted));
}
/** missions started and ended (lead note H6: every end exactly once per start; read by the browser tests) */
export const qualitySeam = { starts: 0, ends: 0 };
/** run scene: a room of `session` starts; a new session object = a new mission */
export function qualityMission(session: object): void {
  if (session === mission) return;
  mission = session;
  qualitySeam.starts++;
  auto?.missionStart();
}
/** run scene: the mission ended (result) */
export function qualityMissionEnd(): void {
  qualitySeam.ends++;
  mission = null;
  if (!auto || !isAuto()) return;
  changed(auto.missionEnd());
}

/** short renderer name for the debug display: 'SwiftShader', 'Adreno 650', 'Apple GPU' ... */
export function shortRenderer(s: string): string {
  s = s.replace(/\((TM|R)\)/gi, "");
  const m = /(SwiftShader|llvmpipe|Adreno[^,()]*|Mali[^,()]*|PowerVR[^,()]*|Apple [A-Z0-9]+[^,()]*|Apple GPU|Intel[^,()]*|NVIDIA [^,()]*|GeForce[^,()]*|Radeon[^,()]*)/i.exec(s);
  return (m ? m[1] : s).replace(/\s+/g, ' ').trim().slice(0, 28) || '?';
}

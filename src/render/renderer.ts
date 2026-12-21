/**
 * Darstellung einer Welt mit Phaser 4: eigene Ansichts-Drehung, Sprite-Stacks, gestellte Figuren, Energieklingen,
 * Hieb-Bögen, Treffer- und Zerfallseffekte, Lichtkarte (multiplizierend), Bloom, Nebel, Kamera-Wackeln und -Zoom.
 * Farbrollen: Kühlmittel-Cyan für Null und Freundliches, Ofen-Orange für KILN und Feindliches (foe()).
 * Liest nur die Welt; Ereignisse (FxBuffer) lösen Effekte, Töne und Vibration aus.
 */
import { finishable } from '../core/combat/posture';
import { finisherTarget } from '../core/combat/finisher';
import { t } from '../i18n';
import Phaser from 'phaser';
import type { World } from '../core/world';
import { PICKUP_LIFE } from '../core/world';
import type { Enemy } from '../core/entities';
import type { FxEvent } from '../core/fx';
import { TILE } from '../core/level';
import { TAU, clamp, damp } from '../core/math';
import { P } from '../art/palette';
import { AFFIXES } from '../data/enemies';
import { lookOf } from './theme';
import { addChroma, type Chroma } from './chroma';
import { BoltBatch } from './boltbatch';
import { poolLayer, layerImage } from './layers';
import { renderQuality, onQualityChange, TIERS, type Quality, type QualityTier } from './quality';
import { View } from './view';
import { ATLAS, figFrame, stackFrame, animLen, ptsOf, hasStack } from './meta';
import { Particles, Debris, DEPTH_GLOW } from './particles';
import { paintGround } from './roomground';
import { combatFx } from './combatfx';
import { abilityEvent, drawCasts, abilityProj } from './abilityfx';
import { drawStates, stateTint } from './statusfx';
import { PlayerView } from './playerview';
import { PICKUP_LOOK, BUDGET, CAMERA, SHAKE, FLASH_LIMIT, OWN, FOE, TEAR } from './feel';
import { isTouchDevice } from '../input/touch';
import { FoeView } from './foeview';
import { OwnRim, RIM, foeRim, foeRimImage } from './rim';
import { XRayOutline } from './xray';
import { dmgFont, bitmapable, DMG_SIZES } from './dmgfont';
import { BossView, bossTornFrame } from './bossview';
import { bossFx, suctionStreaks } from './bossfx';
import { MAHLWERK_ATK } from '../data/balance';
import { JETS, JET_KINDS } from '../data/jets';
import { jetDef as jetDefOf } from '../core/combat/jet';
import { CAST, castPart, castMeta, castInv, dirOf } from './cast';
import { LootView } from './lootview';
import { TearFx } from './tearfx';
import type { Sfx, SfxOpts } from '../audio/api';

export interface RenderSettings {
  shake: number;
  /** Farbschwäche-Hilfe: Warnflächen orange und gestreift */
  colorblind?: boolean;
  /** Ziel-Linien der Gegner quer durch den Raum (aus: nur ein Aufblitzen am Gegner vor dem Schuss, E-077) */
  aimLines?: boolean;
  bloom: boolean;
  /** Weniger Blitze (Barrierefreiheit) */
  calm: boolean;
  /** Chromatische Aberration bei Treffern */
  chroma: boolean;
  dmgNumbers: boolean;
  /** Aus den gespeicherten Einstellungen übernommen; die Fabrik hat keinen Regen, derzeit ohne Wirkung */
  lights: boolean;
}
export const defaultRenderSettings = (): RenderSettings => ({ shake: 1, bloom: true, calm: false, chroma: true, dmgNumbers: true, lights: true });
/** Aus den gespeicherten Einstellungen */
export const renderSettingsFrom = (s: { shake: number; bloom: boolean; calm: boolean; chroma: boolean; dmgNumbers: boolean; lights: boolean; colorblind?: boolean; aimLines?: boolean }): RenderSettings => ({ shake: s.shake, bloom: s.bloom, calm: s.calm || osReducedMotion(), chroma: s.chroma, dmgNumbers: s.dmgNumbers, lights: s.lights, colorblind: s.colorblind, aimLines: !!s.aimLines });
/** the system setting "reduce motion" counts as the game's own setting */
function osReducedMotion(): boolean { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } }

/**
 * "Bewegung reduzieren" (calm, D2 of the playtest decisions): no sparks at all. A thin filter over the particle pool,
 * so every effect module that spawns sparks obeys it without knowing the setting.
 */
class CalmParticles extends Particles {
  calm = false;
  override spawn(o: Parameters<Particles['spawn']>[0]): void { if (this.calm && o.frame === 'fx/spark') return; super.spawn(o); }
}

export const DEPTH_GROUND = -1e7, DEPTH_DECAL = -4e5, DEPTH_LIGHT = -3e5, DEPTH_FOG = 4e6, DEPTH_TEXT = 5e6;

interface Slash { on: boolean; x: number; y: number; z: number; a: number; r: number; arc: number; side: number; kind: number; t: number; life: number; color: number; core: number; w: number; }
interface Bolt { on: boolean; x1: number; y1: number; z1: number; x2: number; y2: number; z2: number; t: number; life: number; color: number; w: number; seed: number; beam?: boolean; }
interface DynLight { x: number; y: number; r: number; color: number; t: number; life: number; }
/** Farbrolle Feind: Farbtöne aus der Logik (frühere Rosa- und Rottöne) auf die Ofenfarben von KILN abbilden */
/** boss camera (finding 1 of the playtest): how far the boss reaches above its feet with its part meters (world px),
 *  room below the player's feet, margin under the HUD, pull toward the midpoint (1 = exactly the midpoint), side margin,
 *  and how far the view may zoom out so the pair fits */
const BOSS_VIEW = { top: 86, below: 14, margin: 6, mid: 1, side: 30, minZoom: 0.8 } as const;
/** telegraph fill: start alpha and growth to the hit (at most 0.25 together, drawn below the figures) */
const TEL_FILL0 = 0.07, TEL_FILL = 0.18;
/** seconds before the shot in which the enemy flashes instead of the aim line (E-077) */
const AIM_FLASH = 0.35;
/** floating labels: merge window (s), "same spot" distance (world px, manhattan), labels per spot */
const LABEL_MERGE = 0.4, LABEL_NEAR = 26, LABEL_MAX = 3;
const FOE_MAP: Record<number, number> = { 0xff2f6e: P.hostile, 0xff7ad9: P.molten, 0xff3355: P.red, 0xff8a2a: P.orange };
const foe = (c: number | undefined, d: number = P.hostile): number => (c ? FOE_MAP[c] ?? c : d);

export interface DmgText {
  tx: Phaser.GameObjects.Text;
  /** the same slot as a bitmap number (Paket 0, perf): shown instead of tx when `num` */
  bt: Phaser.GameObjects.BitmapText; num: boolean; k: number; x: number; y: number; z: number; vz: number; t: number; on: boolean; s: number; life: number;
  /** wanted look; the canvas is redrawn once per frame when dirty (perf stage) */
  str: string; color: string; stroke: string; size: string; dirty: boolean;
  /** label without the repeat count, and how often it came (merged labels read "PANZER WEG x2") */
  base: string; n: number;
  /** stays where it was put (no rise and fall; the tear-off label, E-047) */
  still?: boolean;
}

/** projectile kinds with their own look; every other enemy projectile is a plain bolt (BoltBatch) */
const SHAPED = new Set(['wave', 'laser', 'bomb', 'ring', 'shot', 'charged', 'reflect']);

export class Renderer {
  readonly view = new View();
  settings: RenderSettings;
  rot = 0;
  private beamSfxT = 0;
  rotTarget = 0;
  camX = 0; camY = 0;
  baseZoom = 2;
  zoom = 2;
  halfW = 320; halfH = 180;
  /** world px (at base zoom) that the HUD covers at the top and the touch pad at the bottom: the boss camera keeps the
   *  boss below the top band and the player above the bottom band (run scene sets them on layout) */
  hudTop = 0; hudBottom = 0;
  /** world px (at base zoom) of the combo box at the top right: elite plates keep clear of it */
  comboW = 0; comboH = 0;
  /** Wird für Töne aufgerufen */
  onSfx: (s: Sfx, o?: SfxOpts) => void = () => {};
  /** room events (cover, press, pods, doors ...) go to the room view first; true = handled */
  onRoomFx: (e: FxEvent) => boolean = () => false;
  onRumble: (strength: number, ms: number) => void = () => {};
  /** the player was hit; dir = world angle of the hit (attacker -> player) */
  onHurt: (dir: number) => void = () => {};
  /** Texte/Ansagen (Welle, Boss …) an das HUD */
  onText: (key: string, v: number) => void = () => {};
  private sc: Phaser.Scene;
  private w: World;
  private ground!: Phaser.GameObjects.Image;
  private eImg: Phaser.GameObjects.Image[] = [];
  private eOver: Phaser.GameObjects.Image[] = [];
  private eShadow: Phaser.GameObjects.Image[] = [];
  private eGlow: Phaser.GameObjects.Image[] = [];
  private eRim: Phaser.GameObjects.Image[] = [];
  /** enemies drawn in the last frame and in this one (the rim crowd rule) */
  private drawnFoes = 0;
  private drawnNow = 0;
  private shadowL!: Phaser.GameObjects.Layer;
  private glowL!: Phaser.GameObjects.Layer;
  private projL!: Phaser.GameObjects.Layer;
  /**
   * Images of enemy slot i, created the first time the slot is used (Paket 0, perf): the pools hold 320 enemies,
   * 700 projectiles and 240 pickups, a room uses a fraction; images that never exist cost no sort and no render check.
   */
  private foeSlot(i: number): Phaser.GameObjects.Image {
    let img = this.eImg[i];
    if (img) return img;
    const sc = this.sc;
    this.eShadow[i] = layerImage(this.shadowL, ATLAS, 'fx/shadow').setVisible(false).setDepth(DEPTH_DECAL + 1).setAlpha(0.8);
    this.eGlow[i] = layerImage(this.glowL, ATLAS, 'fx/glow').setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_DECAL + 2);
    img = this.eImg[i] = sc.add.image(0, 0, ATLAS, 'fx/px').setVisible(false);
    this.eOver[i] = sc.add.image(0, 0, ATLAS, 'fx/px').setVisible(false).setBlendMode(Phaser.BlendModes.ADD);
    this.eRim[i] = foeRimImage(sc);
    this.fv.ensure(i);
    return img;
  }
  private projSlot(i: number): Phaser.GameObjects.Image {
    return this.prImg[i] ??= layerImage(this.projL, ATLAS, 'fx/glowS').setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_GLOW);
  }
  private pickupSlot(i: number): Phaser.GameObjects.Image {
    return this.puImg[i] ??= this.sc.add.image(0, 0, ATLAS, 'fx/hex').setVisible(false).setBlendMode(Phaser.BlendModes.ADD);
  }
  private pRim!: OwnRim;
  private pImg!: Phaser.GameObjects.Image;
  /** see-through outline of Null behind tall pieces (E-077) */
  private pSil!: XRayOutline;
  private pShadow!: Phaser.GameObjects.Image;
  /** Leuchtring unter der Spielerfigur: macht ihn im Gewühl sofort auffindbar */
  private pRing!: Phaser.GameObjects.Image;
  private glowTex: Phaser.Textures.DynamicTexture | null = null;
  private glowImg: Phaser.GameObjects.Image | null = null;
  private pPhase = 0;
  private gImg: Phaser.GameObjects.Image[] = [];
  private prImg: Phaser.GameObjects.Image[] = [];
  private puImg: Phaser.GameObjects.Image[] = [];
  private loot!: LootView;
  /** units of the cast atlas (body, weapon, elite overlay, wrecks, plates, beams) */
  fv!: FoeView;
  bv!: BossView;
  /** enemy index of the touch / assist target (its bar shows), -1 none */
  aimTarget = -1;
  /** the room view hides the player behind a tall prop: show the silhouette */
  playerHidden = false;
  /** top of Null's drawn body over his feet (screen px, negative), for the covering test of the room */
  get playerTop(): number { return this.pv.body.top; }
  private gTel!: Phaser.GameObjects.Graphics;
  private gGround!: Phaser.GameObjects.Graphics;
  private gBlade!: Phaser.GameObjects.Graphics;
  private gFx!: Phaser.GameObjects.Graphics;
  private gTop!: Phaser.GameObjects.Graphics;
  readonly parts: CalmParticles;
  /** the tear-off: lit part, its flight into the pickup (tearfx.ts) */
  readonly tearFx: TearFx;
  private debris: Debris;
  private slashes: Slash[] = [];
  private bolts: Bolt[] = [];
  private dyn: DynLight[] = [];
  private texts: DmgText[] = [];
  private lightTex: Phaser.Textures.DynamicTexture | null = null;
  private lightImg: Phaser.GameObjects.Image | null = null;
  bloom: { parallelFilters: Phaser.Filters.ParallelFilters } | null = null;
  private grade: Phaser.Filters.ColorMatrix | null = null;
  vignette: Phaser.Filters.Vignette | null = null;
  t = 0;
  private flashA = 0; private flashC = 0xffffff;
  private flashImg!: Phaser.GameObjects.Rectangle;
  private lastRank = 0;
  private seed = 1;
  /** Kamerafahrt: eigenes Ziel statt der Spielerfigur */
  cine: { x: number; y: number; zoom: number } | null = null;
  /** aim comes from a stick or touch (bigger look-ahead) */
  leadStick = false;

  constructor(scene: Phaser.Scene, world: World, settings: RenderSettings) {
    this.sc = scene; this.w = world; this.settings = settings;
    this.quality = renderQuality(scene.renderer.type === Phaser.WEBGL ? (scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl : null).q;
    this.tier = TIERS[this.quality];
    this.offQuality = onQualityChange((q) => this.setQuality(q));
    this.buildGround();
    this.arrow = scene.add.image(0, 0, ATLAS, 'fx/arrow').setDepth(DEPTH_TEXT - 1).setTint(P.cyanL).setScale(1.6).setVisible(false);
    this.gGround = scene.add.graphics().setDepth(DEPTH_LIGHT + 2);
    this.shadowL = poolLayer(scene, DEPTH_DECAL + 1); this.glowL = poolLayer(scene, DEPTH_DECAL + 2);
    this.fv = new FoeView(scene, world, DEPTH_DECAL);
    this.bv = new BossView(scene, DEPTH_DECAL);
    this.pShadow = scene.add.image(0, 0, ATLAS, 'fx/shadow').setDepth(DEPTH_DECAL + 1);
    this.pRing = scene.add.image(0, 0, ATLAS, 'fx/ringS').setDepth(DEPTH_DECAL + 2).setTint(P.cyan).setBlendMode(Phaser.BlendModes.ADD);
    this.pImg = scene.add.image(0, 0, ATLAS, figFrame('hero', 'idle', 0, 0));
    this.pv = new PlayerView(this, scene);
    this.pRim = new OwnRim(scene, 3);
    this.pSil = new XRayOutline(scene, DEPTH_GLOW - 10, 0x3ff0ff);
    for (let i = 0; i < world.ghosts.length; i++) this.gImg.push(scene.add.image(0, 0, ATLAS, 'fx/px').setVisible(false).setBlendMode(Phaser.BlendModes.ADD));
    this.boltBatch = new BoltBatch(scene, world.projs.length, DEPTH_GLOW, DEPTH_GLOW + 1.9, FOE.core, 0.9);
    this.projL = poolLayer(scene, DEPTH_GLOW);
    this.loot = new LootView(scene, world);
    this.gBlade = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.gFx = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_GLOW + 2);
    this.gTop = scene.add.graphics().setDepth(DEPTH_TEXT - 1);
    // enemy telegraphs: above every effect, below texts (design: always readable)
    this.gTel = scene.add.graphics().setDepth(DEPTH_GLOW + 3);
    this.parts = new CalmParticles(scene, isTouchDevice() ? BUDGET.particlesTouch : BUDGET.particlesDesktop);
    this.parts.calm = !!settings.calm;
    this.parts.limit = Math.min(this.parts.n, this.tier.particles);
    this.debris = new Debris(scene, 180);
    this.tearFx = new TearFx(scene, this, world);
    for (let i = 0; i < 28; i++) this.slashes.push({ on: false, x: 0, y: 0, z: 0, a: 0, r: 0, arc: 0, side: 1, kind: 0, t: 0, life: 0, color: 0, core: 0, w: 0 });
    for (let i = 0; i < 64; i++) this.bolts.push({ on: false, x1: 0, y1: 0, z1: 0, x2: 0, y2: 0, z2: 0, t: 0, life: 0, color: 0, w: 1, seed: 0 });
    for (let i = 0; i < 40; i++) this.dyn.push({ x: 0, y: 0, r: 0, color: 0, t: 0, life: 0 });
    const textL = poolLayer(scene, DEPTH_TEXT);
    for (let i = 0; i < BUDGET.dmgTexts; i++) {
      const tx = new Phaser.GameObjects.Text(scene, 0, 0, '', { fontFamily: 'monospace', fontSize: '9px', fontStyle: 'bold', color: '#ffffff', stroke: '#05060c', strokeThickness: 3, resolution: 3 }).setOrigin(0.5).setDepth(DEPTH_TEXT).setVisible(false);
      textL.add(tx);
      const bt = new Phaser.GameObjects.BitmapText(scene, 0, 0, dmgFont(scene, DMG_SIZES[0])?.key ?? '', '').setOrigin(0.5).setDepth(DEPTH_TEXT).setVisible(false);
      textL.add(bt);
      this.texts.push({ tx, bt, num: false, k: 1, x: 0, y: 0, z: 0, vz: 0, t: 0, on: false, s: 1, life: 0.75, str: '', color: '#ffffff', stroke: '#05060c', size: '9px', dirty: false, base: '', n: 0 });
    }
    // Lichtkarte
    if (scene.renderer.type === Phaser.WEBGL) {
      const key = 'lightmap';
      if (scene.textures.exists(key)) scene.textures.remove(key);
      this.lightTex = scene.textures.addDynamicTexture(key, 400, 240);
      this.lightImg = scene.add.image(0, 0, key).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(DEPTH_LIGHT).setOrigin(0.5);
      // Farbiger Lichtschein (additiv) über dem Boden: Ofenglut färbt die Stahlplatten
      if (scene.textures.exists('glowmap')) scene.textures.remove('glowmap');
      this.glowTex = scene.textures.addDynamicTexture('glowmap', 400, 240);
      this.glowImg = scene.add.image(0, 0, 'glowmap').setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_LIGHT + 1).setOrigin(0.5);
      // the maps are smooth gradients drawn 2x (medium, high) to 4x (low) enlarged: without this the game-wide
      // smoothPixelArt samples them as blocks, and the light around Null shows as a grey box with hard edges
      // (playtest 21.12.2026 on iPhone, E-077); bilinear makes it run out soft and round on every tier
      for (const t of [this.lightTex, this.glowTex]) if (t) { t.setSmoothPixelArt(false); t.setFilter(Phaser.Textures.FilterMode.LINEAR); }
    }
    this.flashImg = scene.add.rectangle(0, 0, 4000, 4000, 0xffffff, 1).setDepth(DEPTH_TEXT + 10).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    this.gradeRect = scene.add.rectangle(0, 0, 4000, 4000, 0x000000, 1).setDepth(DEPTH_TEXT + 9).setAlpha(0).setVisible(false);
    this.applyFilters();
    this.camX = world.player.x; this.camY = world.player.y;
  }

  /** Bloom, Farbstimmung, Vignette (nur WebGL) */
  applyFilters(): void {
    const cam = this.sc.cameras.main;
    if (this.sc.renderer.type !== Phaser.WEBGL || !cam.filters) return;
    cam.filters.external.clear();
    this.bloom = null; this.grade = null; this.vignette = null; this.chroma = null;
    // tier without filters (low, software renderer): the grade becomes a cheap tint rectangle
    if (!this.tier.filters) return;
    this.grade = cam.filters.external.addColorMatrix();
    if (this.settings.bloom) {
      // blur radius and steps per tier (design 8: medium = the touch tier with 2 steps)
      const [b] = Phaser.Actions.AddEffectBloom(cam, { threshold: 0.62, blurRadius: this.tier.bloomRadius, blurSteps: this.tier.bloomSteps, blendAmount: 0.85 }) as unknown as { parallelFilters: Phaser.Filters.ParallelFilters }[];
      this.bloom = b;
    }
    this.vignette = cam.filters.external.addVignette(0.5, 0.5, 0.9, 0.45, 0x05060c);
    this.chroma = this.settings.chroma && this.tier.chroma ? addChroma(this.sc, cam) : null;
  }
  /** switch the tier live (automatic quality or the settings): filters, particle cap, light budget */
  setQuality(q: Quality): void {
    if (q === this.quality) return;
    this.quality = q; this.tier = TIERS[q];
    this.parts.limit = Math.min(this.parts.n, this.tier.particles);
    if (this.tier.filters) this.gradeRect?.setAlpha(0).setVisible(false);
    this.applyFilters();
    const r = (globalThis as { reaver?: { quality?: string } }).reaver;
    if (r) r.quality = q;
  }
  private offQuality: () => void;
  /** plain enemy bolts, batched */
  private boltBatch: BoltBatch;
  chroma: Chroma | null = null;
  /** render quality tier (src/render/quality.ts): high, medium (touch), low (software renderer, no camera filters) */
  quality: Quality;
  tier: QualityTier;
  /** quality low: overclock and low structure tint the screen through this rectangle instead of the colour matrix */
  private gradeRect: Phaser.GameObjects.Rectangle | null = null;
  private chromaT = 0;
  /** Farbsaum-Stoss (0..1) */
  aberrate(v: number): void { if (!this.settings.calm) this.chromaT = Math.max(this.chromaT, v); }
  private fog: Phaser.GameObjects.Image[] = [];
  private arrow!: Phaser.GameObjects.Image;
  /** Wohin die Spielerfigur muss; null = kein Pfeil */
  target: { x: number; y: number } | null = null;

  /** Ziele, Ausgang und Zielpfeil */
  private drawMarkers(): void {
    const v = this.view, w = this.w, L = w.level, g = this.gGround, p = w.player;
    for (const m of L.markers) {
      if (m.kind !== 'exit') continue;
      const sx = v.vx(m.x, m.y), sy = v.vy(m.x, m.y);
      const k = (this.t * 0.8) % 1;
      g.lineStyle(2, P.green, 0.7).strokeEllipse(sx, sy, 30, 15);
      g.lineStyle(1, P.green, 0.6 * (1 - k)).strokeEllipse(sx, sy, 30 + k * 20, 15 + k * 10);
    }
    // Zielpfeil: am Rand, wenn das Ziel ausserhalb liegt; sonst hüpfend über dem Ziel
    const t = this.target;
    if (!t || p.state === 'dead') { this.arrow.setVisible(false); return; }
    const tx = v.vx(t.x, t.y), ty = v.vy(t.x, t.y);
    const mx = this.halfW - 24, my = this.halfH - 30;
    if (Math.abs(tx) < mx && Math.abs(ty) < my) {
      this.arrow.setVisible(true).setPosition(tx, ty - 34 - Math.abs(Math.sin(this.t * 4)) * 6).setRotation(Math.PI / 2).setAlpha(0.9);
    } else {
      const a = Math.atan2(ty, tx);
      const k = Math.min(mx / Math.max(1e-3, Math.abs(Math.cos(a))), my / Math.max(1e-3, Math.abs(Math.sin(a))));
      this.arrow.setVisible(true).setPosition(Math.cos(a) * k, Math.sin(a) * k).setRotation(a).setAlpha(0.6 + Math.sin(this.t * 6) * 0.3);
    }
  }

  private buildGround(): void {
    const key = 'ground';
    if (this.sc.textures.exists(key)) this.sc.textures.remove(key);
    this.sc.textures.addCanvas(key, paintGround(this.sc, this.w.level));
    this.ground = this.sc.add.image(0, 0, key).setOrigin(0, 0).setDepth(DEPTH_GROUND);
  }

  resize(viewW: number, viewH: number): void {
    this.halfW = viewW / 2; this.halfH = viewH / 2;
  }
  /** Kamera um 45° drehen */
  turn(dir: number): void { this.rotTarget += dir * Math.PI / 4; }

  // ======================================================================================== Ereignisse
  handle(e: FxEvent): void {
    const w = this.w, p = w.player, calm = this.settings.calm;
    const kcol = P.cyan; void p;
    if (bossFx(this, e) || abilityEvent(this, e) || combatFx(this, e) || this.onRoomFx(e)) return;
    switch (e.type) {
      case 'slash': {
        if (e.id === -1 || e.k === 'enemy') { this.onSfx('whoosh', { pitch: 1.3, vol: 0.5 }); break; }
        this.onSfx(e.k === 'heavy' ? 'slashHeavy' : e.k === 'atk2' || e.k === 'atk4' ? 'slash2' : 'slash1');
        break;
      }
      case 'arc': {
        const side = e.k === 'atk2' || e.k === 'air' ? -1 : 1;
        const kind = e.k === 'atk5' || e.k === 'slam' || e.x2 >= 359 ? 2 : e.k === 'atk4' ? 3 : e.k === 'launch' ? 4 : e.k === 'atk3' ? 5 : e.k === 'heavy' ? 1 : 0;
        this.addSlash(e.x, e.y, e.z + 9, e.a, e.v * 1.08, (e.x2 * Math.PI) / 180, side, kind, kcol, 0xffffff, kind === 1 ? 0.24 : 0.17);
        break;
      }
      case 'block':
        for (let i = 0; i < 6; i++) { const a = e.a + Math.PI + (Math.random() - 0.5); this.parts.spawn({ x: e.x, y: e.y, z: 8, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: 0.2, frame: 'fx/spark', color: 0x7fd8ff, orient: 1, stretch: 1 }); }
        this.onSfx('block');
        break;
      case 'kill': this.killFx(e); break;
      case 'cut': this.addSlash(e.x, e.y, 10, e.a, 26, 0.3, 1, 3, kcol, 0xffffff, 0.2); this.onSfx('cut'); break;
      case 'dash': {
        const col = e.k === 'enemy' ? P.hostile : P.cyan;
        if (e.k === 'jump') { this.ring(e.x, e.y, 0.4, col, 0.25); this.onSfx('launch'); break; }
        const sx = e.k === 'counter' ? e.x - Math.cos(e.a) * e.v : p.dashSx || e.x, sy = e.k === 'counter' ? e.y - Math.sin(e.a) * e.v : p.dashSy || e.y;
        if (e.k !== 'enemy') this.addBolt(sx, sy, 10, e.k === 'counter' ? e.x : e.x + Math.cos(e.a) * e.v, e.k === 'counter' ? e.y : e.y + Math.sin(e.a) * e.v, 10, col, 0.22, 2);
        for (let i = 0; i < 10; i++) this.parts.spawn({ x: e.x + (Math.random() - 0.5) * 8, y: e.y + (Math.random() - 0.5) * 8, z: 4 + Math.random() * 14, vx: -Math.cos(e.a) * 60 + (Math.random() - 0.5) * 60, vy: -Math.sin(e.a) * 60 + (Math.random() - 0.5) * 60, life: 0.3, frame: 'fx/glowS', color: col, s0: 0.6, s1: 0 });
        if (e.k !== 'enemy') { this.onSfx(e.k === 'counter' ? 'counter' : 'dash'); this.afterTrail(); }
        break;
      }
      case 'perfect': {
        this.flash(0x9ff6ff, calm ? 0.15 : 0.45);
        this.aberrate(1);
        this.ring(e.x, e.y, 2.2, P.cyan, 0.5);
        this.ring(e.x, e.y, 1.2, 0xffffff, 0.3);
        this.onSfx('perfect');
        this.onRumble(0.7, 120);
        this.dmgText(e.x, e.y, 30, 0, '#3ff0ff', true, t(e.k === 'injector' ? 'hud.overclock' : 'hud.perfect'));
        break;
      }
      case 'ghostBoom':
        this.explode(e.x, e.y, e.v, e.k === 'stun' ? P.cyanL : P.cyan, 0.6);
        this.onSfx('afterimageBoom', { pan: this.pan(e.x, e.y) });
        break;
      case 'launch': this.ring(e.x, e.y, 0.5, kcol, 0.2); this.onSfx('launch'); break;
      case 'land': this.ring(e.x, e.y, 0.3, P.graph4, 0.2, false); this.onSfx('land', { vol: 0.5 }); break;
      case 'jet': {
        // jet flight (E-078): k 'up' lift-off, 'land' touchdown (v = radius), 'gain' = new jet kind from a torn back
        const d = JETS[JET_KINDS[e.c] ?? 'thermal'];
        if (e.k === 'gain') { this.dmgText(p.x, p.y, 34, 0, '#' + d.core.toString(16).padStart(6, '0'), true, t('hud.jetKind', { k: t('jet.' + d.id) })); break; }
        const land = e.k === 'land', n = calm ? 8 : 16;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + Math.random() * 0.3, sp = (land ? 120 : 80) + Math.random() * 50;
          this.parts.spawn({ x: e.x + Math.cos(a) * 4, y: e.y + Math.sin(a) * 4, z: 1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 8 + Math.random() * 22, life: 0.45 + Math.random() * 0.25, frame: 'fx/glow', color: d.id === 'thermal' ? 0x8b8f95 : d.edge, s0: 0.35, s1: 0.9, a0: 0.55, drag: 0.04, grav: 40, add: false });
        }
        if (land) {
          const r = (e.v || 40) / 30;
          this.ring(e.x, e.y, r, d.id === 'thermal' ? P.orange : d.edge, 0.3);
          if (d.id === 'thermal') {
            // ring of fire on the floor
            for (let i = 0; i < (calm ? 10 : 22); i++) { const a = (i / (calm ? 10 : 22)) * TAU; this.parts.spawn({ x: e.x + Math.cos(a) * 6, y: e.y + Math.sin(a) * 6, z: 2, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, vz: 30 + Math.random() * 40, life: 0.45, frame: 'fx/glow', color: i & 1 ? 0xffb347 : 0xff6a1f, s0: 0.7, s1: 0.1, drag: 0.02 }); }
          } else if (d.id === 'kinetic') {
            this.ring(e.x, e.y, r * 1.5, 0xffffff, 0.22);
            for (let i = 0; i < 10; i++) { const a = Math.random() * TAU; this.parts.spawn({ x: e.x, y: e.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, vz: 60 + Math.random() * 70, life: 0.45, frame: 'fx/shard', color: P.graph4, grav: 420, add: false, orient: 2, spin: 10 }); }
          } else {
            for (let i = 0; i < 8; i++) { const a = Math.random() * TAU; this.parts.spawn({ x: e.x, y: e.y, z: 3, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: 0.3, frame: 'fx/spark', color: d.core, orient: 1, stretch: 1 }); }
          }
          this.addLight(e.x, e.y, 90, d.id === 'thermal' ? 0xff8a2a : d.edge, 0.25);
          this.onSfx('slam', { vol: 0.6, pan: this.pan(e.x, e.y) });
          this.onRumble(0.6, 100);
        } else {
          this.ring(e.x, e.y, 0.55, d.edge, 0.22);
          for (let i = 0; i < 10; i++) this.parts.spawn({ x: e.x + (Math.random() - 0.5) * 6, y: e.y + (Math.random() - 0.5) * 6, z: 6, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 50, vz: -40 - Math.random() * 40, life: 0.25, frame: 'fx/glowS', color: i & 1 ? d.core : 0xffffff, s0: 0.8, s1: 0 });
          this.onSfx('launch');
        }
        break;
      }
      case 'quake': case 'slam':
        this.ring(e.x, e.y, (e.v || 40) / 30, e.k ? P.orange : kcol, 0.35);
        this.ring(e.x, e.y, (e.v || 40) / 45, 0xffffff, 0.2);
        for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; this.parts.spawn({ x: e.x, y: e.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, vz: 60 + Math.random() * 80, life: 0.5, frame: 'fx/shard', color: P.graph4, grav: 420, add: false, orient: 2, spin: 10 }); }
        this.onSfx('slam', { pan: this.pan(e.x, e.y) });
        this.onRumble(0.8, 140);
        break;
      case 'hurt':
        this.flash(P.red, calm ? 0.1 : 0.28);
        this.aberrate(0.9);
        for (let i = 0; i < 10; i++) { const a = Math.random() * TAU; this.parts.spawn({ x: e.x, y: e.y, z: 12, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, life: 0.3, frame: 'fx/spark', color: P.red, orient: 1, stretch: 1 }); }
        this.dmgText(e.x, e.y, 26, e.v, '#ff3355', false);
        this.onSfx('hurt');
        this.onRumble(0.9, 160);
        this.onHurt(e.a);
        break;
      case 'shield': this.ring(e.x, e.y, 0.6, 0x3fa8ff, 0.2); this.onSfx('block'); break;
      case 'deathPlayer':
        this.flash(0xffffff, 0.6);
        this.explode(e.x, e.y, 60, P.cyan, 1);
        this.onSfx('death');
        this.onRumble(1, 400);
        break;
      case 'spark':
        for (let i = 0; i < 6; i++) { const a = Math.random() * TAU; this.parts.spawn({ x: e.x, y: e.y, z: 8, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: 0.22, frame: 'fx/spark', color: e.c || 0xffffff, orient: 1 }); }
        break;
      case 'chain': if (e.k === 'jet' && calm) { this.addBolt(e.x, e.y, e.z || 10, e.x2, e.y2, 6, e.c, 0.1, 1); break; } this.addBolt(e.x, e.y, e.z || 10, e.x2, e.y2, e.k === 'jet' ? 6 : e.z || 10, e.c || kcol, 0.2, 1.5); if (e.k !== 'hack') this.onSfx('chain', { vol: 0.6, pan: this.pan(e.x, e.y) }); break;
      case 'boss':
        // Auftritt (v=0) oder Zusammenbruch (v=1) eines Wächters
        if (e.v === 1) { this.ring(e.x, e.y, 3, P.hostile, 1.2); this.ring(e.x, e.y, 2, 0xffffff, 0.8); this.flash(0xffffff, calm ? 0.08 : 0.35); this.onSfx('bossDie'); this.onRumble(1, 600); this.aberrate(1); }
        else { this.ring(e.x, e.y, 2.5, P.hostile, 0.9); this.onSfx('boss'); this.onRumble(0.6, 300); }
        break;
      case 'phase':
        this.ring(e.x, e.y, 2.2, P.hostile, 0.6); this.ring(e.x, e.y, 1.4, 0xffffff, 0.4);
        this.flash(P.hostile, calm ? 0.05 : 0.2); this.aberrate(0.8); this.onSfx('bossPhase'); this.onRumble(0.9, 250);
        break;
      case 'beam':
        if (e.k === 'boss') { this.addBolt(e.x, e.y, (e.z || 0) + 6, e.x2, e.y2, 6, foe(e.c), 1 / 40, 7, true); if (this.t - this.beamSfxT > 0.25) { this.beamSfxT = this.t; this.onSfx('laser', { pan: this.pan(e.x, e.y), vol: 0.6 }); } break; }
        if (e.k === 'bolt') { this.addBolt(e.x2, e.y2, 200, e.x2, e.y2, 0, e.c || 0xffd84a, 0.25, 3); this.addLight(e.x2, e.y2, 110, e.c || 0xffd84a, 0.2); this.onSfx('skillThunder', { pan: this.pan(e.x2, e.y2) }); this.flash(0xffffff, calm ? 0.04 : 0.12); }
        else { this.addBolt(e.x, e.y, (e.z || 0) + 8, e.x2, e.y2, 8, foe(e.c, P.red), 0.18, 2.5); this.onSfx('laser', { pan: this.pan(e.x, e.y) }); }
        break;
      case 'explode': {
        const big = e.v > 60 || e.k === 'nova' || e.k === 'plasma';
        this.explode(e.x, e.y, e.v, foe(e.c, P.orange), big ? 1 : 0.7);
        this.onSfx(big ? 'explodeBig' : 'explode', { pan: this.pan(e.x, e.y) });
        if (big) { this.onRumble(0.8, 160); this.flash(e.c || 0xffffff, calm ? 0.05 : 0.15); }
        break;
      }
      case 'emp': this.ring(e.x, e.y, e.v / 30, 0x7fd8ff, 0.4); this.ring(e.x, e.y, e.v / 45, 0xffffff, 0.25); this.onSfx('emp'); break;
      case 'shot': this.onSfx('enemyShot', { pan: this.pan(e.x, e.y), vol: 0.6 }); break;
      case 'spawn':
        this.ring(e.x, e.y, 0.5, P.hostile, 0.35);
        for (let i = 0; i < 6; i++) this.parts.spawn({ x: e.x + (Math.random() - 0.5) * 12, y: e.y + (Math.random() - 0.5) * 12, z: 0, vz: 60 + Math.random() * 80, life: 0.5, frame: 'fx/spark', color: Math.random() < 0.5 ? P.hostile : P.molten, orient: 1 });
        break;
      case 'status':
        if (e.k === 'shock') this.onSfx('zap', { vol: 0.4, pan: this.pan(e.x, e.y) });
        break;
      case 'heal': this.ring(e.x, e.y, 0.4, P.green, 0.3); if (e.k !== 'enemy') this.onSfx('heal'); break;
      case 'pickup': this.onSfx('pickup', { vol: 0.5 }); break;
      case 'skill': this.ring(e.x, e.y, 1, e.c || kcol, 0.35); this.onSfx(skillSfx(e.k)); break;
      case 'text': this.onText(e.k, e.v); break;
      default: break;
    }
  }

  pan(x: number, y: number): number { return clamp(this.view.vx(x, y) / (this.halfW * 1.2), -1, 1); }

  /** full-screen flash, at most FLASH_LIMIT.perSecond per second (epilepsy safety); none with "Bewegung reduzieren" */
  flash(c: number, a: number): void {
    if (this.settings.calm) return;
    if (this.t - this.flashWin > 1) { this.flashWin = this.t; this.flashN = 0; }
    if (this.flashN >= FLASH_LIMIT.perSecond) return;
    this.flashN++;
    this.flashC = c; this.flashA = Math.max(this.flashA, this.settings.calm ? a * 0.5 : a);
  }
  private flashWin = 0; private flashN = 0;
  ring(x: number, y: number, s: number, c: number, life: number, add = true): void {
    this.parts.spawn({ x, y, z: 0, life, frame: 'fx/ring', color: c, s0: s * 0.2, s1: s, a0: 0.9, ground: true, add });
  }
  private explode(x: number, y: number, r: number, c: number, k: number): void {
    this.parts.spawn({ x, y, z: 6, life: 0.22, frame: 'fx/glow', color: 0xffffff, s0: r / 24, s1: r / 40, a0: this.settings.calm ? 0.4 : 0.9 });
    this.parts.spawn({ x, y, z: 6, life: 0.35, frame: 'fx/glow', color: c, s0: r / 18, s1: r / 30, a0: 0.8 });
    this.ring(x, y, r / 28, c, 0.3);
    const n = Math.round(14 * k);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = r * (2 + Math.random() * 3);
      this.parts.spawn({ x, y, z: 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: Math.random() * 120, life: 0.3 + Math.random() * 0.3, frame: 'fx/spark', color: i % 2 ? c : 0xffffff, orient: 1, stretch: 1, drag: 0.05 });
    }
    for (let i = 0; i < n / 2; i++) {
      const a = Math.random() * TAU;
      this.parts.spawn({ x: x + Math.cos(a) * r * 0.3, y: y + Math.sin(a) * r * 0.3, z: 6, vx: Math.cos(a) * 20, vy: Math.sin(a) * 20, vz: 20, life: 0.8 + Math.random() * 0.5, frame: 'fx/glow', color: 0x30324a, s0: r / 50, s1: r / 30, a0: 0.5, add: false, drag: 0.2 });
    }
    this.addLight(x, y, r * 2.4, c, 0.3);
  }
  /** add screen shake (world px), scaled by the setting in update */
  kick(v: number): void { this.shakeV = Math.min(SHAKE.max, Math.max(this.shakeV, v)); }
  /** short zoom punch (0..1) */
  zoomKick(v: number): void { this.zoomK = Math.max(this.zoomK, v); }
  /** muzzle flash at the gun (charged: bigger, white core, ring) */
  muzzle(a: number, charged: boolean): void {
    const p = this.w.player, b = this.pv.body;
    const ox = this.pv.ok ? b.gripX : 0, oy = this.pv.ok ? b.gripY : -14;
    void ox;
    const fx = p.x + Math.cos(a) * 10, fy = p.y + Math.sin(a) * 10, z = p.z + Math.max(6, -oy);
    this.parts.spawn({ x: fx, y: fy, z, life: charged ? 0.1 : 0.05, frame: 'fx/glow', color: charged ? 0xffffff : OWN.col, s0: charged ? 0.7 : 0.35, s1: 0.1, a0: 0.95 });
    if (charged) {
      this.parts.spawn({ x: fx, y: fy, z, life: 0.16, frame: 'fx/ring', color: OWN.charged, s0: 0.1, s1: 0.6, a0: 0.9 });
      for (let i = 0; i < 6; i++) { const b2 = a + (Math.random() - 0.5) * 0.9, sp = 160 + Math.random() * 160; this.parts.spawn({ x: fx, y: fy, z, vx: Math.cos(b2) * sp, vy: Math.sin(b2) * sp, life: 0.12, frame: 'fx/spark', color: 0xffffff, orient: 1, stretch: 2 }); }
    }
    this.addLight(fx, fy, charged ? 70 : 34, charged ? OWN.charged : OWN.col, charged ? 0.1 : 0.05);
  }
  /** finisher start (full moment): the close-up frames the pair and the flight the core announced (fa, fd; E-047) */
  finisherFocus(x: number, y: number, id: number, fa = 0, fd = 0): void {
    // a full part still in the air keeps its close-up: a quick next finisher (the hold ends after the player is free) must not pull the camera off it
    if (this.tearFx.cu.on && this.tearFx.flying()) return;
    this.tearFx.cu.start(x, y, id, fa, fd);
  }
  /** render clock (real s) */
  get time(): number { return this.t; }
  /** game size (px) and the camera shake offset of this frame (test record of the tear-off) */
  get screenW(): number { return this.sc.scale.width; }
  get screenH(): number { return this.sc.scale.height; }
  /** the touch pad (buttons at the bottom right, left for left-handers) in game px, null without touch controls */
  touchPad(): number[] | null {
    const el = typeof document !== 'undefined' ? document.querySelector('.touch .tpad') : null;
    if (!el) return null;
    const b = el.getBoundingClientRect(), cv = this.sc.game.canvas.getBoundingClientRect();
    if (b.width < 1 || cv.width < 1) return null;
    const k = this.screenW / cv.width;
    return [(b.left - cv.left) * k, (b.top - cv.top) * k, (b.right - cv.left) * k, (b.bottom - cv.top) * k];
  }
  shakeX = 0; shakeY = 0;
  /** the drawn figure of an enemy: world y of its head (screen y up) and its half width, null when not drawn */
  foeFigure(i: number): { top: number; half: number } | null {
    const img = this.eImg[i], e = this.w.enemies[i];
    if (!img || !e || !img.visible) return null;
    const b = this.foeScreenBox(i), sy = this.view.vy(e.x, e.y);
    return { top: e.y + (b.y0 - sy), half: Math.max(Math.abs(b.x0 - img.x), Math.abs(b.x1 - img.x)) };
  }
  /** view box of the drawn (opaque) part of an enemy figure */
  foeScreenBox(i: number): { x0: number; y0: number; x1: number; y1: number } { return contentBox(this, this.foeSlot(i)); }
  /** view boxes and depths of the figures drawn now: the units and the player's body (tests: is the part behind one?) */
  figures(): { x0: number; y0: number; x1: number; y1: number; depth: number }[] {
    const out: { x0: number; y0: number; x1: number; y1: number; depth: number }[] = [];
    for (const im of this.eImg) if (im?.visible) out.push({ ...contentBox(this, im), depth: im.depth });
    const b = this.pv.body;
    for (const im of this.pv.ok ? [b.lower, b.upper] : [this.pImg]) if (im.visible) out.push({ ...contentBox(this, im), depth: im.depth });
    return out;
  }
  /** width and height of a frame of the cast atlas (px), null when missing */
  frameSize(name: string): [number, number] | null { const f = this.sc.textures.getFrame(CAST, name); return f ? [f.width, f.height] : null; }
  /** opaque content of a cast frame relative to its centre (px; x0, y0, x1, y1), measured once per frame name */
  frameContent(name: string, key = CAST): number[] | null {
    const c = this.contentCache.get(key + ':' + name);
    if (c !== undefined) return c;
    const f = this.sc.textures.getFrame(key, name);
    let out: number[] | null = null;
    if (f) {
      out = [-f.width / 2, -f.height / 2, f.width / 2, f.height / 2];
      try {
        const cv = document.createElement('canvas'); cv.width = f.cutWidth; cv.height = f.cutHeight;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        const img = f.source.image as CanvasImageSource;
        if (ctx && img) {
          ctx.drawImage(img, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
          const d = ctx.getImageData(0, 0, f.cutWidth, f.cutHeight).data;
          let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
          for (let y = 0; y < f.cutHeight; y++) for (let x = 0; x < f.cutWidth; x++) if (d[(y * f.cutWidth + x) * 4 + 3] > 16) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
          if (x1 >= 0) out = [x0 - f.width / 2, y0 - f.height / 2, x1 + 1 - f.width / 2, y1 + 1 - f.height / 2];
        }
      } catch { /* no pixel access: the whole frame */ }
    }
    this.contentCache.set(key + ':' + name, out);
    return out;
  }
  private contentCache = new Map<string, number[] | null>();
  /** the floating number and label texts (tests) */
  textObjects(): (Phaser.GameObjects.Text | Phaser.GameObjects.BitmapText)[] { return this.texts.map((d) => (d.num ? d.bt : d.tx)); }
  /** numbers and labels already floating in this world box fade out now (the tear-off stage, E-047 rule 2) */
  hushTexts(x0: number, y0: number, x1: number, y1: number): void {
    for (const d of this.texts) {
      if (!d.on || d.still) continue;
      const y = d.y - d.z;
      if (d.x >= x0 && d.x <= x1 && y >= y0 && y <= y1) d.life = Math.min(d.life, d.t + 0.12);
    }
  }
  /** the torn part spins away: a crop of the enemy image (upper part) with a rarity glow */
  tornPart(x: number, y: number, z: number, a: number, col: number, id: number, bit = 0): void {
    const img = this.foeSlot(id), en = this.w.enemies[id];
    const sp = TEAR.speed;
    if (en && BossView.has(en) && bit > 0) {
      const name = bossTornFrame(bit, 0), f = this.sc.textures.getFrame(CAST, name);
      this.debris.spawn(name, x, y, z + 30, [0, 0, f.width, f.height], Math.cos(a) * sp * 1.4, Math.sin(a) * sp * 1.4, 300, TEAR.life * 1.4, TEAR.spin * 0.5, 0xffffff, 0, CAST, castInv(name));
    }
    // cast units: the torn part as its own image (part index = tears done - 1)
    const km = en && FoeView.has(en) ? castMeta()?.enemies[en.def.id] : undefined;
    const name = km && en ? castPart(en.def.id, en.variant, en.lastTorn >= 0 ? en.lastTorn : Math.max(0, en.tears - 1), dirOf(en.face + this.rot, km.dirs)) : null;
    if (en && en.boss) { /* the boss part flew above */ } else if (name) {
      const f = this.sc.textures.getFrame(CAST, name);
      this.debris.spawn(name, x, y, z + 10, [0, 0, f.width, f.height], Math.cos(a) * sp, Math.sin(a) * sp, 240, TEAR.life, TEAR.spin, 0xffffff, 0, CAST, castInv(name));
    } else if (img && img.visible) {
      const f = img.frame, fw = f.width, fh = f.height;
      this.debris.spawn(f.name, x, y, z, [0, 0, fw, Math.max(4, Math.round(fh * 0.45))], Math.cos(a) * sp, Math.sin(a) * sp, 220, TEAR.life, TEAR.spin, 0xffffff, 0, img.texture.key);
    }
    for (let i = 0; i < 6; i++) this.parts.spawn({ x, y, z: z + 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 200 - i * 15, life: 0.5 + i * 0.08, frame: 'fx/glowS', color: col, s0: 1 - i * 0.1, s1: 0.2, grav: 380, drag: 0.6 });
  }
  private shakeV = 0; private zoomK = 0;
  /** damage numbers started this frame (tier cap) */
  private numbersNow = 0;
  /** recolour a damage number (layer events); drawn with the next frame */
  recolor(d: DmgText, color: string): void { d.color = color; d.dirty = true; }
  private labT = -9; private labX = 0; private labY = 0; private labN = 0;
  private lightD = new Float32Array(BUDGET.projLights); private lightI = new Int32Array(BUDGET.projLights);
  /** projectile lights drawn in the last frame */
  projLights = 0;
  /** enemy index of the finisher target this frame (-1 none) */
  finTarget = -1;
  private pv!: PlayerView;

  private afterTrail(): void {
    if (this.pv.ok) return;
    const p = this.w.player;
    const f = this.pImg.frame.name;
    for (let i = 0; i < 4; i++) {
      const t = (i + 1) / 5;
      this.parts.spawn({ x: p.dashSx + (p.x - p.dashSx) * t, y: p.dashSy + (p.y - p.dashSy) * t, z: p.z, life: 0.16 + i * 0.05, frame: f, color: i % 2 ? P.cyan : 0x7fb8ff, s0: 1, s1: 1, a0: 0.55 });
    }
  }
  addSlash(x: number, y: number, z: number, a: number, r: number, arc: number, side: number, kind: number, color: number, core: number, life: number): void {
    let s = this.slashes[0];
    for (const q of this.slashes) if (!q.on) { s = q; break; }
    Object.assign(s, { on: true, x, y, z, a, r, arc, side, kind, t: 0, life, color, core, w: kind === 1 ? 1.5 : 1 });
  }
  addBolt(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: number, life: number, w = 1, beam = false): void {
    let b = this.bolts[0];
    for (const q of this.bolts) if (!q.on) { b = q; break; }
    Object.assign(b, { on: true, x1, y1, z1, x2, y2, z2, color, life, t: 0, w, seed: Math.random() * 1000, beam });
  }
  addLight(x: number, y: number, r: number, color: number, life: number): void {
    let d = this.dyn[0];
    for (const q of this.dyn) if (q.t >= q.life) { d = q; break; }
    Object.assign(d, { x, y, r, color, t: 0, life });
  }
  /** the look of a text slot: a plain number in the bitmap font (no canvas, no upload), anything else as Text */
  private layoutText(d: DmgText): void {
    const f = !d.base && d.stroke === '#05060c' && bitmapable(d.str) ? dmgFont(this.sc, d.size) : null;
    d.num = !!f;
    if (f) {
      if (d.bt.font !== f.key) d.bt.setFont(f.key, f.size);
      d.bt.setText(d.str).setLetterSpacing(f.spacing).setTint(colorNum(d.color)).setVisible(true);
      d.k = f.scale;
      if (d.tx.visible) d.tx.setVisible(false);
    } else {
      setTextFast(d.tx, d.str, d.color, d.stroke, d.size);
      d.tx.setVisible(true); d.k = 1;
      if (d.bt.visible) d.bt.setVisible(false);
    }
  }
  /** pooled damage number or label (crits bigger with a pop); returns the slot so layer events can recolour it */
  dmgText(x: number, y: number, z: number, v: number, color: string, big: boolean, label = '', stroke = '#05060c', scale = 1, force = false): DmgText | null {
    if (!label && !this.settings.dmgNumbers) return null;
    // the tear-off stage (E-047, rule 2): nothing new floats onto the pair while the part is held and flies
    if (!force && this.tearFx.quietAt(x, y)) return null;
    // quality tier: at most tier.numbersPerFrame new damage numbers per frame (labels always show)
    if (!label && this.numbersNow >= this.tier.numbersPerFrame) return null;
    if (!label) this.numbersNow++;
    // labels (playtest finding 8): the same label on the same spot within LABEL_MERGE s merges into one with a count,
    // and one spot carries at most LABEL_MAX labels (the oldest makes room)
    let near = 0, nearOld: DmgText | null = null;
    if (label) {
      for (let k = 0; k < this.texts.length; k++) {
        const q = this.texts[k];
        if (!q.on || !q.base || Math.abs(x - q.x) + Math.abs(y - q.y) > LABEL_NEAR) continue;
        if (q.base === label && q.t < LABEL_MERGE) {
          q.n++; q.str = label + ' x' + q.n; q.t = Math.min(q.t, 0.1); q.color = color; q.dirty = true;
          return q;
        }
        near++;
        if (!nearOld || q.t > nearOld.t) nearOld = q;
      }
    }
    let d = this.texts[0];
    let oldest = 0;
    if (nearOld && near >= LABEL_MAX) d = nearOld;
    else for (let k = 0, n = Math.min(this.texts.length, this.tier.dmgTexts); k < n; k++) { const q = this.texts[k]; if (!q.on) { d = q; break; } if (q.t > oldest) { oldest = q.t; d = q; } }
    d.base = label; d.n = 1;
    // labels at the same spot stack upwards instead of overlapping
    if (label) { if (this.t - this.labT < 0.35 && Math.abs(x - this.labX) + Math.abs(y - this.labY) < 24) { this.labN++; z += this.labN * 9; } else this.labN = 0; this.labT = this.t; this.labX = x; this.labY = y; }
    d.still = false;
    d.on = true; d.x = x + (label ? 0 : (Math.random() - 0.5) * 8); d.y = y; d.z = z; d.vz = label ? 45 : big ? 80 : 70; d.t = 0; d.s = label ? Math.min(1, scale) * 0.8 : scale; d.life = label ? 0.95 : 0.75;
    d.str = label || String(Math.round(v)); d.color = color; d.stroke = stroke; d.size = big ? '11px' : '8px'; d.dirty = true;
    return d;
  }

  /** Spektakulärer Zerfall: Teile fliegen entlang des Schnitts auseinander, Stacks blättern in Schichten ab */
  private killFx(e: FxEvent): void {
    const img = this.foeSlot(e.id);
    const col = foe(e.c);
    const en0 = this.w.enemies[e.id];
    if (en0 && BossView.has(en0)) this.bv.wreck(en0, this.rot);
    else if (en0 && FoeView.has(en0)) {
      // the unit falls (death anim) and its wreck stays; a few plates fly
      this.fv.wreck(en0, this.rot);
      for (let i = 0; i < 5; i++) { const a = Math.random() * TAU; this.parts.spawn({ x: e.x, y: e.y, z: 14, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, vz: 120 + Math.random() * 90, life: 0.8, frame: 'fx/shard', color: i % 2 ? P.chromeL : P.steel, add: false, grav: 500, orient: 2, spin: 14 }); }
    } else if (img && img.visible) {
      const f = img.frame, fw = f.width, fh = f.height;
      const en = this.w.enemies[e.id];
      const z = en ? en.z + (en.def.hover ?? 0) : 0;
      const cut = e.a + this.rot + Math.PI / 2;
      const horiz = Math.abs(Math.sin(cut)) < 0.7;
      const nx = Math.cos(e.a + Math.PI / 2), ny = Math.sin(e.a + Math.PI / 2);
      const sp = e.v === 2 ? 90 : 60;
      if (horiz) {
        // obere/untere Hälfte
        const hh = Math.round(fh * 0.55);
        this.debris.spawn(f.name, e.x, e.y, z, [0, 0, fw, hh], nx * sp + Math.cos(e.a) * 50, ny * sp + Math.sin(e.a) * 50, 140, 0.9, 5, 0xffffff, 1);
        this.debris.spawn(f.name, e.x, e.y, z, [0, hh, fw, fh - hh], -nx * sp * 0.5, -ny * sp * 0.5, 40, 0.8, -2, 0xffffff, 1);
      } else {
        const hw = Math.round(fw / 2);
        this.debris.spawn(f.name, e.x, e.y, z, [0, 0, hw, fh], nx * sp, ny * sp, 110, 0.9, -4, 0xffffff, 1);
        this.debris.spawn(f.name, e.x, e.y, z, [hw, 0, fw - hw, fh], -nx * sp, -ny * sp, 110, 0.9, 4, 0xffffff, 1);
      }
      // Schichten eines Stacks blättern ab
      if (en && !en.def.humanoid && fh > 10) {
        const bands = Math.min(5, Math.floor(fh / 5));
        for (let i = 0; i < bands; i++) {
          const a = Math.random() * TAU;
          this.debris.spawn(f.name, e.x, e.y, z, [0, Math.round((i / bands) * fh), fw, Math.ceil(fh / bands)], Math.cos(a) * 50, Math.sin(a) * 50, 90 + i * 30, 0.7, (Math.random() - 0.5) * 8, i % 2 ? 0xffd0e0 : 0xffffff, 1);
        }
      }
    }
    // Schnittlinie, Funken, Bögen, Schrott
    this.addSlash(e.x, e.y, 10, e.a, 22, 0.15, 1, 3, 0xffffff, 0xffffff, 0.12);
    for (let i = 0; i < 10; i++) this.parts.spawn({ x: e.x, y: e.y, z: 10, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, vz: 60 + Math.random() * 120, life: 0.6 + Math.random() * 0.5, frame: 'fx/spark', color: Math.random() < 0.6 ? col : P.molten, orient: 1, stretch: 1.2, grav: 260, drag: 0.1 });
    for (let i = 0; i < 8; i++) { const a = Math.random() * TAU; this.parts.spawn({ x: e.x, y: e.y, z: 8, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, vz: 100 + Math.random() * 100, life: 0.7, frame: 'fx/shard', color: i % 2 ? P.graph4 : P.steel, add: false, grav: 500, orient: 2, spin: 14 }); }
    for (let i = 0; i < 2; i++) { const a = Math.random() * TAU; this.addBolt(e.x, e.y, 10, e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 26, 2, P.cyan, 0.15, 1); }
    this.parts.spawn({ x: e.x, y: e.y, z: 10, life: 0.15, frame: 'fx/glow', color: 0xffffff, s0: 0.8, s1: 0.2 });
    this.addLight(e.x, e.y, 60, col, 0.2);
    this.onSfx(e.v === 2 ? 'cut' : 'kill', { pan: this.pan(e.x, e.y) });
    this.onSfx('shatter', { pan: this.pan(e.x, e.y), vol: 0.6 });
  }

  private bossF = { x: 0, y: 0, z: 0 };
  /** Boss fight framing: aim at the midpoint of player and boss, zoom out a little when the pair does not fit, and
   *  clamp the view so the whole boss (with its weak points) stays below the HUD band and the player above the pad */
  private bossFrame(b: Enemy, tx: number, ty: number, zt: number): { x: number; y: number; z: number } {
    const p = this.w.player, f = this.bossF;
    const top = b.y - BOSS_VIEW.top * (b.scale || 1), bot = p.y + BOSS_VIEW.below;
    const hudT = this.hudTop + BOSS_VIEW.margin, hudB = this.hudBottom;
    // vertical span the pair needs (world px) against the free band of the screen at this zoom
    const need = Math.max(bot, b.y + BOSS_VIEW.below) - Math.min(top, p.y - BOSS_VIEW.top * 0.5);
    const free = (2 * this.halfH - hudT - hudB);
    let z = zt;
    if (need > free) z = zt * Math.max(BOSS_VIEW.minZoom, free / need);
    const k = this.baseZoom / z, vh = this.halfH * k;
    let x = (p.x + b.x) / 2 * BOSS_VIEW.mid + tx * (1 - BOSS_VIEW.mid);
    let y = (p.y + b.y) / 2 * BOSS_VIEW.mid + ty * (1 - BOSS_VIEW.mid);
    // boss top below the HUD: top - (y - vh) >= hudT*k  ->  y <= top + vh - hudT*k
    const yMaxBoss = top + vh - hudT * k;
    // player feet above the pad band: bot - y <= vh - hudB*k  ->  y >= bot - vh + hudB*k
    const yMinPlayer = bot - vh + hudB * k;
    if (y > yMaxBoss) y = yMaxBoss;
    if (y < yMinPlayer) y = yMinPlayer;
    // horizontally: keep both inside the view
    const hw = this.halfW * k - BOSS_VIEW.side;
    const lo = Math.max(p.x, b.x) - hw, hi = Math.min(p.x, b.x) + hw;
    if (lo <= hi) x = Math.min(hi, Math.max(lo, x));
    f.x = x; f.y = y; f.z = z;
    return f;
  }

  // ======================================================================================== Bild
  update(dt: number): void {
    const w = this.w, p = w.player, v = this.view;
    this.t += dt;
    this.seed = (this.seed * 16807) % 2147483647;
    w.fx.drain((e) => this.handle(e));
    // ---- Kamera
    this.rot = damp(this.rot, this.rotTarget, 10, dt);
    // look-ahead toward the aim (more with a stick / touch, where the aim is a direction, not a point)
    const lead = this.leadStick ? CAMERA.leadStick : CAMERA.lead;
    let tx = p.x + Math.cos(p.aim) * lead, ty = p.y + Math.sin(p.aim) * lead;
    // boss fight: frame the player and the boss together (the boss pulls the view up to a third of the way)
    let boss: Enemy | null = null;
    for (let i = 0; i < w.enemies.length; i++) { const b = w.enemies[i]; if (b.alive && b.boss) { boss = b; break; } }
    this.zoomK = Math.max(0, this.zoomK - dt * 3);
    const cu = this.tearFx.cu, close = cu.update(dt, this.tearFx.flying(), this.tearFx.landed);
    let zt = this.baseZoom * (1 + w.zoomPunch * 0.07 + this.zoomK * 0.06);
    if (boss) { const f = this.bossFrame(boss, tx, ty, zt); tx = f.x; ty = f.y; zt = f.z; }
    if (w.focusT > 0) { tx = w.focusX; ty = w.focusY; zt *= 1.35; }
    // tear-off moment: zoom onto the pair, only for the full moment of elites and bosses (E-037; calm: gentler)
    // (E-047: a box of the player, the whole torn enemy and the flight, centred in the safe area, until the landing)
    if (close) { const f = cu.frame(); tx = f.x; ty = f.y; zt = this.baseZoom * f.k; }
    // "Bewegung reduzieren": no zoom punches and no close-ups (the boss framing may still widen the view)
    if (this.settings.calm) zt = Math.min(zt, boss ? this.bossF.z : this.baseZoom);
    if (this.cine) { tx = this.cine.x; ty = this.cine.y; zt = this.baseZoom * this.cine.zoom; }
    // room bounds: the view stays inside the level (plus a small edge)
    const L = w.level, vw = this.halfW / (zt / this.baseZoom), vh = this.halfH / (zt / this.baseZoom);
    if (Math.cos(this.rot) > 0.9999 && !close) {
      const minX = vw - CAMERA.edge, maxX = L.cols * TILE - vw + CAMERA.edge, minY = vh - CAMERA.edge - CAMERA.wallTop - (boss ? this.hudTop : 0), maxY = L.rows * TILE - vh + CAMERA.edge;
      tx = minX < maxX ? clamp(tx, minX, maxX) : L.cols * TILE / 2;
      ty = minY < maxY ? clamp(ty, minY, maxY) : L.rows * TILE / 2;
    }
    const k = w.focusT > 0 || close ? CAMERA.followFocus : CAMERA.follow;
    this.camX = damp(this.camX, tx, k, dt); this.camY = damp(this.camY, ty, k, dt);
    this.zoom = damp(this.zoom, zt, CAMERA.zoomFollow, dt);
    v.set(this.camX, this.camY, this.rot);
    const cam = this.sc.cameras.main;
    cam.setZoom(this.zoom);
    // shake: world shake from the logic plus render kicks, smooth noise, scaled by the setting
    this.shakeV = Math.max(0, this.shakeV - dt * SHAKE.decay);
    const sh = this.settings.calm ? 0 : Math.min(SHAKE.max, Math.max(w.shake, this.shakeV)) * this.settings.shake;
    this.shakeX = Math.sin(this.t * 71) * sh * 0.5 + (Math.random() - 0.5) * sh * 0.4; this.shakeY = Math.cos(this.t * 63) * sh * 0.5 + (Math.random() - 0.5) * sh * 0.4;
    cam.centerOn(this.shakeX, this.shakeY);
    const hw = this.halfW / (this.zoom / this.baseZoom) + 40, hh = this.halfH / (this.zoom / this.baseZoom) + 40;
    // ---- Farbstimmung: Overclock entsättigt und färbt kühl
    if (this.grade) {
      const oc = p.overclock > 0 ? 1 : 0;
      this.grade.colorMatrix.reset();
      if (oc) { this.grade.colorMatrix.saturate(-0.35, true); this.grade.colorMatrix.brightness(1.03, true); }
      if (p.hp < p.maxHp * 0.25 && p.state !== 'dead') this.grade.colorMatrix.saturate(-0.3, true);
    } else if (this.gradeRect && !this.tier.filters) {
      const low = p.hp < p.maxHp * 0.25 && p.state !== 'dead';
      if (low) this.gradeRect.setFillStyle(0x2a0608, 1).setAlpha(0.22);
      else if (p.overclock > 0) this.gradeRect.setFillStyle(0x1c3a52, 1).setAlpha(0.16);
      else this.gradeRect.setAlpha(0);
      this.gradeRect.setVisible(this.gradeRect.alpha > 0);
    }
    // ---- Boden
    this.ground.setPosition(v.vx(0, 0), v.vy(0, 0)).setRotation(this.rot);
    const pvx = v.vx(p.x, p.y), pvy = v.vy(p.x, p.y);
    // ---- Gegner
    const g = this.gGround; g.clear();
    this.drawMarkers();
    const gf = this.gFx; gf.clear();
    const gt = this.gTop; gt.clear();
    const ft = p.state === 'dead' ? null : finisherTarget(w, 80);
    this.finTarget = ft ? ft.idx : -1;
    this.drawnFoes = this.drawnNow; this.drawnNow = 0;
    for (let i = 0; i < w.enemies.length; i++) {
      const e = w.enemies[i];
      if (!e.alive && !this.eImg[i]) continue;
      const img = this.foeSlot(i), sh2 = this.eShadow[i], gl = this.eGlow[i], ov = this.eOver[i];
      if (!e.alive) { if (img.visible) { img.setVisible(false); sh2.setVisible(false); gl.setVisible(false); ov.setVisible(false); this.eRim[i].setVisible(false); this.fv.hide(i); if (e.boss) this.bv.hide(); } continue; }
      const sx = v.vx(e.x, e.y), sy = v.vy(e.x, e.y);
      if (sx < -hw - 40 || sx > hw + 40 || sy < -hh - 20 || sy > hh + 80) { img.setVisible(false); sh2.setVisible(false); gl.setVisible(false); ov.setVisible(false); this.eRim[i].setVisible(false); this.fv.hide(i); continue; }
      this.drawEnemy(e, i, sx, sy, dt);
      this.drawnNow++;
    }
    // plates: the real screen half sizes (hw, hh carry a 40 px culling margin) and the combo box at the top right
    const zk = this.baseZoom / this.zoom;
    this.fv.zk = zk;
    this.fv.combo.w = this.comboW * zk; this.fv.combo.h = this.comboH * zk;
    this.fv.update(dt, v, this.rot, hw - 40, hh - 40, this.eImg, gf, gt);
    this.bv.update(dt, v);
    // ---- Spielerfigur
    this.drawPlayer(dt, pvx, pvy);
    // ---- Trugbilder
    for (let i = 0; i < w.ghosts.length; i++) {
      const q = w.ghosts[i], im = this.gImg[i];
      if (!q.alive) { if (im.visible) im.setVisible(false); continue; }
      const sx = v.vx(q.x, q.y), sy = v.vy(q.x, q.y);
      const an = q.anim && animLen('hero', q.anim) ? q.anim : 'dash';
      const fr = Math.floor(clamp(q.t / 0.3, 0, 0.999) * animLen('hero', an));
      im.setVisible(true).setFrame(figFrame('hero', an, fr, q.face + this.rot)).setPosition(sx, sy).setDepth(sy)
        .setTint(q.clone ? 0x9fdcff : P.cyan).setAlpha((q.clone ? 0.75 : 0.5) * Math.min(1, q.life / 0.25) * (Math.random() < 0.1 ? 0.4 : 1));
    }
    // ---- Geschosse
    this.drawProjs(gf, hw, hh);
    // ---- Beute
    for (let i = 0; i < w.pickups.length; i++) {
      const q = w.pickups[i];
      if (!q.alive) { const im0 = this.puImg[i]; if (im0?.visible) im0.setVisible(false); continue; }
      const im = this.pickupSlot(i);
      const sx = v.vx(q.x, q.y), sy = v.vy(q.x, q.y);
      // own looks: health a green glow, credits a spinning gold chip, scrap tumbling steel shards
      const py = sy - q.z - 4 - Math.sin(this.t * 5 + i) * 1.5;
      const blink = !q.pull && q.t > PICKUP_LIFE - 5 ? (Math.sin(this.t * 20) > 0 ? 1 : 0.25) : 1;
      if (q.kind === 'credits') {
        im.setVisible(true).setFrame('fx/glowS').setPosition(sx, py).setTint(PICKUP_LOOK.gold).setDepth(sy).setRotation(0).setScale(0.75).setAlpha(0.45 * blink);
        const wdt = Math.max(0.8, Math.abs(Math.cos(this.t * 4 + i)) * 4);
        gf.fillStyle(PICKUP_LOOK.goldD, blink).fillEllipse(sx, py + 0.6, wdt * 2, 8);
        gf.fillStyle(PICKUP_LOOK.gold, blink).fillEllipse(sx, py, wdt * 2 - 1, 7);
        if (wdt > 2) gf.fillStyle(0xfff3c4, 0.9 * blink).fillRect(sx - 0.5, py - 2, 1, 4);
      } else if (q.kind === 'scrap') {
        im.setVisible(true).setFrame('fx/shard').setPosition(sx, py).setTint(PICKUP_LOOK.steel).setDepth(sy).setRotation(this.t * 3 + i).setScale(q.pull ? 1.8 : 2.4).setAlpha(blink);
        const a = -this.t * 2.2 + i;
        gf.fillStyle(PICKUP_LOOK.rust, blink).fillRect(sx + Math.cos(a) * 4 - 1.5, py + Math.sin(a) * 2 - 1, 3, 2);
      } else {
        im.setVisible(true).setFrame(q.kind === 'hp' ? 'fx/glowS' : 'fx/hex').setPosition(sx, py).setTint(P.green).setDepth(sy).setRotation(0).setScale(q.pull ? 0.9 : 1.15).setAlpha(blink);
      }
    }
    // ---- Gegenstände im Feld: Bodenform in der Lichtsäule (design 3.8)
    this.loot.update(dt, v, hw, hh);
    // ---- Flächen (Fähigkeiten, Warnungen)
    this.gTel.clear();
    this.drawAreas(g, gf, dt);
    // ---- Hieb-Bögen und Blitze
    for (const s of this.slashes) if (s.on) this.drawSlash(gf, s, dt);
    for (const b of this.bolts) if (b.on) this.drawBolt(gf, b, dt);
    this.parts.update(dt, v);
    this.debris.update(dt, v);
    this.tearFx.update(dt);
    // ---- Schadenszahlen
    this.numbersNow = 0;
    for (const d of this.texts) {
      if (!d.on) continue;
      if (d.dirty) { d.dirty = false; this.layoutText(d); }
      d.t += dt; if (!d.still) { d.vz -= 140 * dt; d.z += d.vz * dt; }
      if (d.t > d.life) { d.on = false; d.tx.setVisible(false); d.bt.setVisible(false); continue; }
      const fade = d.life - 0.25;
      (d.num ? d.bt : d.tx).setPosition(v.vx(d.x, d.y), v.vy(d.x, d.y) - d.z).setAlpha(d.t > fade ? (d.life - d.t) / 0.25 : 1).setScale(d.k * d.s * (d.t < 0.07 && !d.still ? 1.7 - d.t * 10 : 1));
    }
    // browser tests: the flight record of this frame, now that the texts stand where they are drawn
    if (this.tearFx.recOn) this.tearFx.recordFrame();
    this.drawLights(dt, hw, hh);
    this.drawFog(dt, hw, hh);
    // Farbsaum
    this.chromaT = Math.max(0, this.chromaT - dt * 3.2);
    if (this.chroma) {
      const amt = this.chromaT * 0.018 + (w.player.overclock > 0 ? 0.004 : 0);
      this.chroma.amount = amt;
      this.chroma.setActive(amt > 0.0005);
    }
    // Blitz
    this.flashA = Math.max(0, this.flashA - dt * 4);
    this.flashImg.setFillStyle(this.flashC, 1).setAlpha(this.flashA * 0.6);
    // Rang-Aufstieg
    if (p.rank > this.lastRank && p.rank >= 2) this.onSfx('rankUp', { pitch: 1 + p.rank * 0.06 });
    this.lastRank = p.rank;
  }

  /** projectiles: one pooled image each; own cyan with a white core, enemy furnace orange with a dark core */
  private drawProjs(gf: Phaser.GameObjects.Graphics, hw: number, hh: number): void {
    const w = this.w, v = this.view;
    this.boltBatch.begin();
    for (let i = 0; i < w.projs.length; i++) {
      const q = w.projs[i], im0 = this.prImg[i];
      if (!q.alive) { if (im0?.visible) im0.setVisible(false); continue; }
      const sx = v.vx(q.x, q.y), sy = v.vy(q.x, q.y);
      if (sx < -hw || sx > hw || sy < -hh || sy > hh + 60) { if (im0?.visible) im0.setVisible(false); continue; }
      // own: cyan with white core (charged: white-cyan, bigger, streak); enemy: furnace orange, dark core, round
      const own = q.team === 1, kind = q.kind;
      const col = own ? (kind === 'charged' ? OWN.charged : kind === 'reflect' ? OWN.reflect : OWN.col) : foe(q.color, FOE.col);
      // plain enemy bolt: batched glow + dark core (BoltBatch), no image of its own
      if (!own && !SHAPED.has(kind)) {
        if (im0?.visible) im0.setVisible(false);
        this.boltBatch.add(sx, sy - q.z, col);
        if ((this.seed & 7) === 0 && this.tier.trails) this.parts.spawn({ x: q.x, y: q.y, z: q.z, life: 0.15, frame: 'fx/dot', color: col, s0: 1, s1: 0.3 });
        continue;
      }
      const ang = Math.atan2(q.vy, q.vx) + this.rot;
      const im = im0 ?? this.projSlot(i);
      im.setVisible(true).setPosition(sx, sy - q.z).setTint(col);
      if (own && abilityProj(q, im, ang, this.t)) { /* ability look */ }
      else switch (kind) {
        case 'wave': im.setFrame('fx/ring').setScale(q.r / 26, q.r / 18).setRotation(ang).setAlpha(0.9); this.arc(gf, sx, sy - q.z, q.r * 1.2, ang, 1.4, col, 2.5, 0.9); break;
        case 'laser': im.setFrame('fx/beam').setScale(1.5, 1).setRotation(ang).setAlpha(1); break;
        case 'bomb': im.setFrame('fx/glowS').setScale(0.9 + Math.sin(this.t * 20) * 0.3).setAlpha(1); break;
        case 'ring': im.setFrame('fx/ring').setScale(q.r / 30).setRotation(0).setAlpha(0.7); break;
        case 'shot': im.setFrame('fx/spark').setScale(1.5, 0.8).setRotation(ang).setAlpha(1); break;
        // strong round (E-048): a big white-cyan bolt with a long bright tail, clearly heavier than the plain shot
        case 'charged': im.setFrame('fx/spark').setScale(3.8, 1.9).setRotation(ang).setAlpha(1);
          gf.lineStyle(4, OWN.charged, 0.35); gf.lineBetween(sx - Math.cos(ang) * 26, sy - q.z - Math.sin(ang) * 26, sx, sy - q.z);
          gf.lineStyle(1.5, 0xffffff, 0.8); gf.lineBetween(sx - Math.cos(ang) * 16, sy - q.z - Math.sin(ang) * 16, sx, sy - q.z); break;
        case 'reflect': im.setFrame('fx/spark').setScale(2, 1.1).setRotation(ang).setAlpha(1); break;
        default:
          // own plain shot (enemy bolts: BoltBatch, an orange glow with a dark core, never confused with own shots)
          im.setFrame('fx/glowS').setScale(0.9).setRotation(0).setAlpha(1);
      }
      if (!this.tier.trails) continue;
      if (own && (this.seed & 3) === 0) this.parts.spawn({ x: q.x, y: q.y, z: q.z, life: 0.12, frame: 'fx/dot', color: col, s0: kind === 'charged' ? 1.4 : 0.9, s1: 0.2 });
      else if (!own && (this.seed & 7) === 0) this.parts.spawn({ x: q.x, y: q.y, z: q.z, life: 0.15, frame: 'fx/dot', color: col, s0: 1, s1: 0.3 });
    }
    this.boltBatch.end();
  }

  private drawEnemy(e: Enemy, i: number, sx: number, sy: number, dt: number): void {
    const w = this.w, d = e.def, img = this.eImg[i], sh = this.eShadow[i], gl = this.eGlow[i], ov = this.eOver[i];
    const hover = d.hover ?? 0;
    const z = e.z + hover + (d.fly ? Math.sin(this.t * 4 + i) * 1.5 : 0);
    const ang = e.face + this.rot;
    // colour first (the weapon image copies it): hit white, windup a hot pulse, states, slow blue
    // the boss is hit all the time: a short warm add instead of a white fill, a soft pulse in the windup
    if (e.boss) img.setTint(e.flash > 0 ? 0x30200f : e.bossRt?.mode === 'windup' ? Phaser.Display.Color.GetColor(70 + Math.round(40 * Math.sin(this.t * 14)), 24, 0) : 0).setTintMode(Phaser.TintModes.ADD);
    // (the torn enemy of the close-up keeps its look: no white hit flash over the body while its part flies, E-047)
    else if (e.flash > 0 && !this.tearFx.tornNow(i)) img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (e.state === 'windup') img.setTint(Phaser.Display.Color.GetColor(255, 150 + Math.round(60 * Math.sin(this.t * 18)), 90)).setTintMode(Phaser.TintModes.ADD);
    else if (stateTint(e)) img.setTint(stateTint(e)).setTintMode(Phaser.TintModes.MULTIPLY);
    else if (e.slow > 0 || w.freezeT > 0) img.setTint(0x9fb8ff).setTintMode(Phaser.TintModes.MULTIPLY);
    else img.setTint(0xffffff).setTintMode(Phaser.TintModes.MULTIPLY);
    let head: number;
    if (BossView.has(e)) head = this.bv.draw(e, img, sx, sy, z, this.rot, dt);
    else if (FoeView.has(e)) head = this.fv.draw(e, i, img, sx, sy, z, this.rot, dt);
    else {
      // units without cast frames (only the training dummy of the tests): an old stack
      if (img.texture.key !== ATLAS) img.setTexture(ATLAS);
      img.setVisible(hasStack(d.art)).setFrame(stackFrame(hasStack(d.art) ? d.art : 'crate', ang)).setPosition(sx, sy - z).setDepth(sy).setScale(e.scale || 1).setRotation(0).setAlpha(e.phaseOut > 0 ? 0.35 : e.spawnT > 0 ? 0.5 : 1);
      head = Math.max(10, e.r * 1.6);
    }
    if (e.staggerT > 0 && Math.random() < 0.12) this.parts.spawn({ x: e.x, y: e.y, z: z + 14, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, vz: 60, life: 0.35, frame: 'fx/spark', color: Math.random() < 0.5 ? P.molten : 0xffffff, orient: 1, grav: 300 });
    // Schatten
    const r = Math.max(4, e.r);
    sh.setVisible(true).setPosition(sx, sy).setScale(r / 12, r / 14).setAlpha(z > 2 ? 0.5 : 0.8);
    // Elite-Schein
    if (e.boss) {
      const col = e.affixes.length ? foe(AFFIXES[e.affixes[0]].color) : P.hostile;
      gl.setVisible(true).setPosition(sx, sy - 2).setTint(col).setScale(r / 14, r / 22).setAlpha(0.45);
    } else if (gl.visible) gl.setVisible(false);
    if (!e.boss && (e.markT > 0 || e.overload > 0 || e.staggerT > 0)) {
      ov.setVisible(true).setTexture(img.texture.key, img.frame.name).setScale(img.scaleX).setPosition(sx, sy - z).setDepth(sy + 0.1).setTint(e.staggerT > 0 ? P.cyanL : e.markT > 0 ? P.red : P.violet).setAlpha(0.3);
    } else if (ov.visible) ov.setVisible(false);
    // warm rim from above: enemies separate from the floor and never read as the player (cool rim)
    foeRim(this.eRim[i], img, !e.boss && e.flash <= 0 && e.phaseOut <= 0 && this.drawnFoes <= this.tier.rimCrowd);
    const g = this.gFx, gt = this.gTop;
    const top = sy - z - head - 4;
    // Lebensbalken für Elite und Schwere
    if (!e.boss && (e.elite || this.aimTarget === i || this.finTarget === i || (w.time - e.hitT < 2 && e.poolFrac < 1))) {
      const bw = Math.max(16, r * 2.4) * (e.scale || 1), tot = e.shieldMax + e.armorMax + e.structureMax || 1;
      gt.fillStyle(0x05060c, 0.8).fillRect(sx - bw / 2 - 1, top - 1, bw + 2, 5);
      let x0 = sx - bw / 2;
      gt.fillStyle(0xf0f4ff, 1).fillRect(x0, top, bw * (Math.max(0, e.structure) / tot), 2); x0 += bw * (Math.max(0, e.structure) / tot);
      gt.fillStyle(0xc0743a, 1).fillRect(x0, top, bw * (e.armor / tot), 2); x0 += bw * (e.armor / tot);
      gt.fillStyle(0x3fa8ff, 1).fillRect(x0, top, bw * (e.shield / tot), 2);
      if (e.postureMax > 0) gt.fillStyle(P.yellow, 1).fillRect(sx - bw / 2, top + 3, bw * Math.min(1, e.staggerT > 0 ? 1 : e.posture / e.postureMax), 1);
    }
    // Finisher möglich
    const p = w.player;
    if (finishable(e)) { void p;
      // big pulsing finisher prompt: chevron over the head, ring at the feet (stronger when it is the target)
      const tgt = this.finTarget === i, pulse = 1 + Math.sin(this.t * (tgt ? 14 : 9)) * 0.25, s2 = (tgt ? 7 : 5) * pulse;
      gt.lineStyle(tgt ? 2.5 : 1.5, tgt ? 0xffffff : P.cyanL, 1);
      gt.strokeTriangle(sx - s2, top - 12 - s2, sx + s2, top - 12 - s2, sx, top - 10);
      gt.strokeTriangle(sx - s2 * 0.6, top - 18 - s2, sx + s2 * 0.6, top - 18 - s2, sx, top - 15 - s2 * 0.4);
      g.lineStyle(tgt ? 2 : 1.2, P.cyan, 0.5 + 0.3 * Math.sin(this.t * 10)); g.strokeEllipse(sx, sy, (r + 6) * 2 * pulse, (r + 6) * pulse);
    }
    drawStates(this, e, sx, sy, z, top, g, gt, dt);
    if (BossView.has(e)) {
      this.bv.markers(e, img, gt, !!this.settings.calm);
      const rt = e.bossRt!;
      if (rt.mode === 'active' && rt.atk === 'suction') suctionStreaks(this, e.x, e.y, e.face, MAHLWERK_ATK.suction.r, MAHLWERK_ATK.suction.half);
    }
    // Status
    if (e.stun > 0) for (let k = 0; k < 3; k++) { const a = this.t * 6 + (k * TAU) / 3; gt.fillStyle(P.yellow, 1).fillRect(sx + Math.cos(a) * 6 - 1, top - 2 + Math.sin(a) * 2, 2, 2); }
    if (e.shock > 0 && Math.random() < 0.5) { const a = Math.random() * TAU; this.jagLine(g, sx, sy - z - 6, sx + Math.cos(a) * (r + 6), sy - z - 6 + Math.sin(a) * (r + 6), 0x9fe8ff, 1, 3); }
    if (e.overload > 0) for (let k = 0; k < e.overload; k++) gt.fillStyle(P.violet, 1).fillRect(sx - 6 + k * 3, top - 6, 2, 2);
    if (e.markT > 0) { gt.lineStyle(1, P.red, 0.9); gt.strokeCircle(sx, sy - z - 6, r + 3 + Math.sin(this.t * 8)); }
    // front shield of the shield guard: a bright arc where it blocks (flank it)
    if (e.guard && e.stun <= 0) { this.arc(g, sx, sy - z - 8, r + 7, ang, 1.5, 0x3fa8ff, 3, 0.85); this.arc(g, sx, sy - z - 8, r + 7, ang, 1.5, 0xd8f0ff, 1, 0.9); }
  }

  private rimSrc: Phaser.GameObjects.Image[] = [];
  /** The boss hull stands in front of the player (player behind it on screen): the silhouette shows */
  private bossCovers(px: number, py: number): boolean {
    const es = this.w.enemies;
    for (let i = 0; i < es.length; i++) {
      const e = es[i];
      if (!e.alive || !e.boss) continue;
      const img = this.eImg[i];
      if (!img?.visible) return false;
      // a claw or the fist reaching forward can cover the player even when the hull stands behind
      if (this.bv.partCovers(px - 8, py - 30, px + 8, py - 4, this.pv.body.upper.depth)) return true;
      if (py >= img.y + 2) return false;
      const top = img.y - img.displayHeight * img.originY, half = img.displayWidth * 0.45;
      return px > img.x - half && px < img.x + half && py > top + 6;
    }
    return false;
  }
  private jetScorchT = 0; private jetRingT = 0; private jetFrameN = 0;
  /**
   * The thrust under Null's back while the jets run (E-078): stream in the kind's colours, smoke or steam rising from
   * the floor, a scorch mark on the floor, pressure rings of the kinetic jet; the falling jet only sputters.
   */
  private jetFrame(dt: number, z: number): void {
    const p = this.w.player, d = jetDefOf(this.w), calm = this.settings.calm, on = !p.jetFall && p.jet > 0;
    const ox = p.x - Math.cos(p.face) * 3, oy = p.y - Math.sin(p.face) * 3, z0 = z + 12;
    const R = Math.random;
    if (!on) { if (R() < 0.4) this.parts.spawn({ x: ox, y: oy, z: z0, vz: -60, life: 0.15, frame: 'fx/glowS', color: d.core, s0: 0.5, s1: 0 }); return; }
    // the stream: from the back down to the floor, a white core inside the kind's colours
    const fx = p.x - p.jetDx * 6, fy = p.y - p.jetDy * 6;
    // budget (E-078): the stream is continuous, it must leave room for hits and the landing; low quality: half
    const lean = this.parts.limit < 500, skip = lean && (this.jetFrameN++ & 1) === 1;
    if (skip) return;
    const n = d.id === 'electric' ? 2 : 3;
    for (let i = 0; i < n; i++) this.parts.spawn({ x: ox + (R() - 0.5) * 4, y: oy + (R() - 0.5) * 4, z: z0, vx: -p.jetDx * 40 + (R() - 0.5) * 24, vy: -p.jetDy * 40 + (R() - 0.5) * 24, vz: -190 - R() * 80, life: 0.16 + R() * 0.08, frame: i === 0 ? 'fx/glowS' : 'fx/glow', color: i === 0 ? 0xffffff : i & 1 ? d.core : d.edge, s0: i === 0 ? 1.4 : 0.9, s1: 0.15, stretch: 1.4, orient: 1 });
    if (d.id === 'thermal') for (let i = 0; i < 1; i++) this.parts.spawn({ x: ox + (R() - 0.5) * 5, y: oy + (R() - 0.5) * 5, z: z0 - 2, vz: -160 - R() * 70, life: 0.22, frame: 'fx/glow', color: R() < 0.5 ? 0xff5a14 : 0xffc04a, s0: 1.1, s1: 0.2 });
    // where the stream hits the floor: a splash of the kind
    if (d.id === 'thermal' && R() < 0.5) for (let i = 0; i < 1; i++) { const a = R() * TAU; this.parts.spawn({ x: fx, y: fy, z: 1, vx: Math.cos(a) * (60 + R() * 50), vy: Math.sin(a) * (60 + R() * 50), vz: 10 + R() * 20, life: 0.3, frame: 'fx/glow', color: i ? 0xff8a2a : 0xffd27a, s0: 0.8, s1: 0.1, drag: 0.05 }); }
    if (d.id === 'electric' && R() < 0.5) { const a = R() * TAU; this.parts.spawn({ x: fx, y: fy, z: 2, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, life: 0.14, frame: 'fx/spark', color: R() < 0.5 ? 0xffffff : d.core, orient: 1, stretch: 1.5 }); }
    // smoke (thermal), steam or mist (others) rising from the floor
    if (R() < (calm ? 0.3 : 0.6)) {
      const a = R() * TAU, sp = 30 + R() * 40;
      this.parts.spawn({ x: fx + (R() - 0.5) * 6, y: fy + (R() - 0.5) * 6, z: 3, vx: Math.cos(a) * sp - p.vx * 0.3, vy: Math.sin(a) * sp - p.vy * 0.3, vz: 22 + R() * 26, life: 1 + R() * 0.5, frame: 'fx/glow', color: d.id === 'thermal' ? 0x8a8078 : d.id === 'kinetic' ? 0xb8bec6 : d.edge, s0: 0.6, s1: 2.0, a0: d.id === 'thermal' ? 0.55 : 0.4, drag: 0.1, add: false });
    }
    // pressure rings of the kinetic jet
    if (d.id === 'kinetic' && (this.jetRingT -= dt) <= 0) { this.jetRingT = 0.12; this.ring(fx, fy, 0.9, 0xffffff, 0.22, false); this.ring(fx, fy, 0.5, d.edge, 0.16); }
    // the floor gets singed for a moment (thermal: glowing embers on top)
    if ((this.jetScorchT -= dt) <= 0) {
      this.jetScorchT = 0.09;
      this.parts.spawn({ x: fx + (R() - 0.5) * 5, y: fy + (R() - 0.5) * 5, life: 2.4, frame: 'fx/glow', color: 0x000000, s0: 0.9, s1: 1.0, a0: d.id === 'thermal' ? 0.75 : 0.45, add: false, ground: true });
      if (d.id === 'thermal') this.parts.spawn({ x: fx + (R() - 0.5) * 6, y: fy + (R() - 0.5) * 6, life: 0.9, frame: 'fx/glowS', color: 0xff5a14, s0: 0.9, s1: 0.2, ground: true });
    }
    this.addLight(fx, fy, 80, d.id === 'thermal' ? 0xff8a2a : d.edge, 0.06);
  }
  private drawPlayer(dt: number, sx: number, sy: number): void {
    const w = this.w, p = w.player, z = p.z, s = p.state;
    const blink = p.iframes > w.real && s !== 'dash' && s !== 'finisher' && !this.tearFx.cu.on && Math.floor(this.t * 30) % 2 === 0;
    // shadow: dark, a bit wider than the body, shrinks with height; the cyan ring finds Null in a crowd
    this.pShadow.setPosition(sx, sy).setScale(0.62 - Math.min(0.25, z / 160), 0.5).setAlpha(0.95 - Math.min(0.4, z / 100));
    this.pRing.setPosition(sx, sy).setScale(1.1, 0.6).setAlpha(s === 'dead' ? 0 : 0.62 + Math.sin(this.t * 4) * 0.08).setTint(p.overclock > 0 ? P.cyanL : P.cyan);
    if (s === 'jet' || p.jetting) this.jetFrame(dt, z);
    const ok = this.pv.draw(w, dt, sx, sy, blink ? 0.55 : 1);
    const b = this.pv.body;
    if (ok && s !== 'dead' && RIM.ownOn) { this.rimSrc[0] = b.lower; this.rimSrc[1] = b.back; this.rimSrc[2] = b.upper; this.pRim.draw(this.rimSrc, blink ? 0.4 : 1); } else this.pRim.hide();
    const hidden = this.playerHidden || this.bossCovers(sx, sy);
    if (ok) {
      this.pImg.setVisible(false);
      // only when Null is really covered: a thin line around the whole figure at its true size (E-077)
      const sil = this.pSil;
      sil.begin();
      if (hidden) { sil.add(b.lower); sil.add(b.back); sil.add(b.upper); sil.add(b.wR); sil.add(b.wL); sil.add(b.wTrophy); }
      sil.end(hidden, sx, sy - 18 - z, DEPTH_GLOW - 10, blink ? 0.45 : 0.85);
      this.gBlade.clear();
      this.addLight(p.x, p.y, 34, P.cyan, 0.02);
      return;
    }
    this.pImg.setVisible(true);
    this.drawPlayerOld(dt, sx, sy, blink, hidden);
  }

  /** Fallback until the part atlas is resident: the old hero frames with the energy blade */
  private drawPlayerOld(dt: number, sx: number, sy: number, blink: boolean, hidden: boolean): void {
    const w = this.w, p = w.player;
    let an = 'idle', t01 = (this.t * 1.6) % 1;
    const s = p.state;
    const sp = Math.hypot(p.vx, p.vy);
    switch (s) {
      case 'move':
        if (sp > 14) { this.pPhase = (this.pPhase + sp * dt / 9) % 8; an = 'run'; t01 = this.pPhase / 8; }
        break;
      case 'attack': case 'heavy': case 'launcher': case 'slam': case 'airAttack': case 'skill': {
        const st = p.step;
        an = st ? (s === 'skill' ? skillAnim(p.skillAnim) : st.anim) : 'atk1';
        if (s === 'slam' && p.z > 0) { an = 'slam'; t01 = 0.2; break; }
        t01 = st ? clamp(p.st / Math.max(0.05, st.dur * 0.75), 0, 1) : 0;
        break;
      }
      case 'heavyCharge': an = 'heavyCharge'; t01 = (this.t * 4) % 1; break;
      case 'air': case 'jet': an = 'air'; t01 = 0.9; break;
      case 'dash': an = 'dash'; t01 = 0; break;
      case 'hurt': an = 'hurt'; break;
      case 'dead': an = 'death'; t01 = clamp(p.st / 0.6, 0, 1); break;
      case 'finisher': an = 'finisher'; t01 = clamp(p.st / 0.35, 0, 1); break;
      case 'victory': an = 'victory'; break;
    }
    if (!animLen('hero', an)) an = 'idle';
    const n = animLen('hero', an);
    const fi = Math.min(n - 1, Math.floor(t01 * n));
    const ang = p.face + this.rot;
    const frame = figFrame('hero', an, fi, ang);
    const z = p.z;
    this.pImg.setFrame(frame).setPosition(sx, sy - z).setDepth(sy).setAlpha(blink ? 0.5 : 1);
    if (p.overclock > 0) this.pImg.setTint(0xbff8ff).setTintMode(Phaser.TintModes.ADD); else this.pImg.setTint(0x000000).setTintMode(Phaser.TintModes.ADD);
    // Röntgen-Silhouette, wenn eine hohe Requisite davor steht
    this.pSil.begin(); if (hidden) this.pSil.add(this.pImg);
    this.pSil.end(hidden, sx, sy - 18 - z, DEPTH_GLOW - 10, 0.85);
    // Overclock-Nachbilder
    if (p.overclock > 0 && Math.floor(this.t * 30) % 3 === 0) this.parts.spawn({ x: p.x, y: p.y, z, life: 0.2, frame, color: P.cyan, s0: 1, s1: 1, a0: 0.35 });
    // ---- Energieklinge
    const pts = ptsOf(frame);
    const gb = this.gBlade; gb.clear();
    if (!pts || s === 'dead') return;
    const col = P.cyan, core = 0xffffff;
    const gx = sx + pts[2], gy = sy - z + pts[3];
    let tx = sx + pts[4], ty = sy - z + pts[5];
    // Klinge etwas länger als das Modell (Energie)
    tx = gx + (tx - gx) * 1.25; ty = gy + (ty - gy) * 1.25;
    gb.setDepth(sy + (pts[10] ? -0.5 : 0.5));
    this.blade(gb, gx, gy, tx, ty, col, core, s !== 'move' || sp > 14);
    this.addLight(p.x, p.y, 34, col, 0.02);
  }

  /** Energieklinge: Kern, Schein, flackernde Bögen */
  private blade(g: Phaser.GameObjects.Graphics, x1: number, y1: number, x2: number, y2: number, col: number, core: number, active: boolean): void {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const fl = 0.85 + Math.random() * 0.15;
    const wide = 1;
    const pts = (off: number, curve: number): number[] => {
      const out: number[] = [];
      const seg = 6;
      for (let i = 0; i <= seg; i++) {
        const t = i / seg;
        const c = Math.sin(t * Math.PI) * curve;
        const j = i > 0 && i < seg ? (Math.random() - 0.5) * 0.8 : 0;
        out.push(x1 + dx * t + nx * (c + off + j), y1 + dy * t + ny * (c + off + j));
      }
      return out;
    };
    const stroke = (p: number[], wdt: number, c: number, a: number) => {
      g.lineStyle(wdt, c, a); g.beginPath(); g.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
      g.strokePath();
    };
    const main = pts(0, 0.6);
    stroke(main, 7 * wide, col, 0.16 * fl);
    stroke(main, 3.5 * wide, col, 0.55 * fl);
    stroke(main, 1.4 * wide, core, 1);
    // Bögen um die Klinge
    const arcs = 1 + (active ? 1 : 0);
    for (let k = 0; k < arcs; k++) {
      if (Math.random() < 0.45) continue;
      const t0 = Math.random() * 0.7, t1 = t0 + 0.15 + Math.random() * 0.3;
      const o = (Math.random() - 0.5) * 7;
      this.jagLine(g, x1 + dx * t0 + nx * o, y1 + dy * t0 + ny * o, x1 + dx * t1 - nx * o, y1 + dy * t1 - ny * o, k % 2 ? core : col, 1, 3);
    }
  }

  /** Zackiger Blitz zwischen zwei Bildschirmpunkten */
  jagLine(g: Phaser.GameObjects.Graphics, x1: number, y1: number, x2: number, y2: number, col: number, wdt: number, segs: number): void {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    g.lineStyle(wdt * 2.5, col, 0.25); g.beginPath(); g.moveTo(x1, y1);
    const pts: number[] = [x1, y1];
    for (let i = 1; i < segs; i++) { const t = i / segs, o = (Math.random() - 0.5) * len * 0.35; pts.push(x1 + dx * t + nx * o, y1 + dy * t + ny * o); }
    pts.push(x2, y2);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.strokePath();
    g.lineStyle(wdt, col, 1); g.beginPath(); g.moveTo(x1, y1);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.strokePath();
  }

  arc(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, a: number, arc: number, col: number, wdt: number, alpha: number): void {
    g.lineStyle(wdt, col, alpha); g.beginPath(); g.arc(x, y, r, a - arc / 2, a + arc / 2); g.strokePath();
  }

  /** Hieb-Bogen: fegt in 60 ms über den Winkel und verblasst, Rand hell, innen Strom-Farbe */
  private drawSlash(g: Phaser.GameObjects.Graphics, s: Slash, dt: number): void {
    s.t += dt;
    if (s.t >= s.life) { s.on = false; return; }
    const v = this.view;
    const cx = v.vx(s.x, s.y), cy = v.vy(s.x, s.y) - s.z;
    const a = s.a + this.rot;
    const sweep = clamp(s.t / 0.06, 0, 1);
    const fade = 1 - clamp((s.t - 0.04) / (s.life - 0.04), 0, 1);
    const alpha = fade * (this.settings.calm ? 0.6 : 1);
    if (s.kind === 3) {
      // Stich/Schnitt: schmaler Keil
      const len = s.r * (0.6 + sweep * 0.6);
      const x2 = cx + Math.cos(a) * len, y2 = cy + Math.sin(a) * len, x0 = cx - Math.cos(a) * len * 0.4, y0 = cy - Math.sin(a) * len * 0.4;
      const nx = -Math.sin(a) * 2.5 * fade, ny = Math.cos(a) * 2.5 * fade;
      g.fillStyle(s.color, 0.6 * alpha); g.fillTriangle(x0, y0, cx + nx, cy + ny, x2, y2); g.fillTriangle(x0, y0, cx - nx, cy - ny, x2, y2);
      g.lineStyle(1, s.core, alpha); g.lineBetween(x0, y0, x2, y2);
      return;
    }
    if (s.kind === 4) {
      // Aufwärtshieb: senkrechter Bogen nach oben
      const h = s.r * 1.4 * sweep;
      g.lineStyle(6, s.color, 0.35 * alpha); g.beginPath(); g.arc(cx + Math.cos(a) * 8, cy - h * 0.4, h * 0.6, Math.PI * 0.6, Math.PI * 1.4); g.strokePath();
      g.lineStyle(2, s.core, alpha); g.beginPath(); g.arc(cx + Math.cos(a) * 8, cy - h * 0.4, h * 0.6, Math.PI * 0.6, Math.PI * 1.4); g.strokePath();
      return;
    }
    const full = s.kind === 2;
    const arc = full ? TAU : s.kind === 5 ? 0.9 : s.arc;
    const r = s.r;
    const a0 = full ? a : a + (s.side * arc) / 2;
    const span = arc * sweep * -s.side;
    const steps = full ? 24 : 12;
    const inner = s.kind === 1 ? 0.45 : 0.62;
    // gefüllte Sichel (mehrere Ringe für weichen Verlauf)
    for (let ring = 0; ring < 3; ring++) {
      const rr = r * (inner + (1 - inner) * ((ring + 1) / 3));
      const wdt = (r * (1 - inner)) / 3 + 1;
      g.lineStyle(wdt * s.w, s.color, (0.12 + ring * 0.14) * alpha);
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        // Ende des Bogens (frisch) heller: Verjüngung zum Anfang
        const aa = a0 + span * t;
        const px = cx + Math.cos(aa) * rr, py = cy + Math.sin(aa) * rr;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.strokePath();
    }
    // heller Rand
    g.lineStyle(2 * s.w, s.core, alpha);
    g.beginPath();
    for (let i = 0; i <= steps; i++) { const aa = a0 + span * (i / steps); const px = cx + Math.cos(aa) * r, py = cy + Math.sin(aa) * r; if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); }
    g.strokePath();
    // Funken am Bogen-Ende
    if (s.t < 0.07) {
      const aa = a0 + span;
      const wx = v.wx(cx + Math.cos(aa) * r, cy + Math.sin(aa) * r + s.z), wy = v.wy(cx + Math.cos(aa) * r, cy + Math.sin(aa) * r + s.z);
      this.parts.spawn({ x: wx, y: wy, z: s.z, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, vz: 20, life: 0.2, frame: 'fx/dot', color: s.core, s0: 1, s1: 0 });
    }
  }

  private drawBolt(g: Phaser.GameObjects.Graphics, b: Bolt, dt: number): void {
    b.t += dt;
    if (b.t >= b.life) { b.on = false; return; }
    const v = this.view;
    const x1 = v.vx(b.x1, b.y1), y1 = v.vy(b.x1, b.y1) - b.z1, x2 = v.vx(b.x2, b.y2), y2 = v.vy(b.x2, b.y2) - b.z2;
    if (b.beam) {
      // gerader Laserstrahl: Glühen, Farbe, weisser Kern, dazu ein feines Zittern
      const flick = 0.85 + Math.random() * 0.15;
      g.lineStyle(b.w * 2.6, b.color, 0.22 * flick); g.lineBetween(x1, y1, x2, y2);
      g.lineStyle(b.w, b.color, 0.85 * flick); g.lineBetween(x1, y1, x2, y2);
      g.lineStyle(Math.max(1.5, b.w * 0.35), 0xffffff, flick); g.lineBetween(x1, y1, x2, y2);
      if (Math.random() < 0.35) this.jagLine(g, x1, y1, x2, y2, 0xffffff, 0.8, 12);
      return;
    }
    const a = 1 - b.t / b.life;
    const segs = Math.max(3, Math.min(10, Math.round(Math.hypot(x2 - x1, y2 - y1) / 10)));
    if (Math.random() < 0.8) {
      this.jagLine(g, x1, y1, x2, y2, b.color, b.w * a + 0.5, segs);
      if (b.w > 1.5) this.jagLine(g, x1, y1, x2, y2, 0xffffff, 0.8, segs);
    }
  }

  /**
   * Small warning at the enemy instead of an aim line (E-077): in the last AIM_FLASH s of the windup a bright point
   * grows at the muzzle side with a short tick in the aim direction (at most about 9 world px long), the last 0.1 s
   * it blinks white. Readable for the dodge, nothing crosses the room.
   */
  private aimFlash(g: Phaser.GameObjects.Graphics, e: { x: number; y: number; z: number; face: number }, t01: number, c: number, life: number): void {
    const left = (1 - t01) * life;
    if (left > AIM_FLASH) return;
    const k = 1 - left / AIM_FLASH, v = this.view;
    const ang = e.face + this.rot, ca = Math.cos(ang), sa = Math.sin(ang);
    const sx = v.vx(e.x, e.y) + ca * 10, sy = v.vy(e.x, e.y) + sa * 10 - 9 - (e.z || 0);
    const col = left < 0.1 && Math.floor(this.t * 30) % 2 === 0 ? 0xffffff : c;
    g.fillStyle(col, 0.35 + 0.5 * k); g.fillCircle(sx, sy, 2 + 3 * k);
    g.fillStyle(0xffffff, 0.9); g.fillCircle(sx, sy, 0.6 + 0.9 * k);
    g.lineStyle(1.5, col, 0.9); g.lineBetween(sx + ca * 3, sy + sa * 3, sx + ca * (3 + 6 * k), sy + sa * (3 + 6 * k));
  }

  /** Farbschwäche-Hilfe: diagonale Streifen in einer Warnfläche */
  private hatch(g: Phaser.GameObjects.Graphics, sx: number, sy: number, a: { r: number; a: number; b: number; shape: number }, c: number): void {
    g.lineStyle(1, c, 0.55);
    if (a.shape === 1) {
      const ang = a.a + this.rot, ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa * a.r, ny = ca * a.r;
      for (let d = 6; d < a.b; d += 12) g.lineBetween(sx + ca * d + nx, sy + sa * d + ny, sx + ca * (d + 8) - nx, sy + sa * (d + 8) - ny);
    } else {
      const dx = Math.SQRT1_2, dy = Math.SQRT1_2;
      for (let d = -a.r + 5; d < a.r; d += 9) {
        const half = Math.sqrt(a.r * a.r - d * d), cx = sx - dy * d, cy = sy + dx * d;
        g.lineBetween(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
      }
    }
    g.lineStyle(2, c, 0.9);
  }

  private drawAreas(g: Phaser.GameObjects.Graphics, gf: Phaser.GameObjects.Graphics, dt: number): void {
    const w = this.w, v = this.view;
    for (const a of w.areas) {
      if (!a.alive) continue;
      const sx = v.vx(a.x, a.y), sy = v.vy(a.x, a.y);
      if (sx < -this.halfW - a.r - 40 || sx > this.halfW + a.r + 40 || sy < -this.halfH - a.r - 40 || sy > this.halfH + a.r + 40) continue;
      const t01 = a.life > 0 ? clamp(a.t / a.life, 0, 1) : 0;
      const col = a.color || P.cyan;
      switch (a.kind) {
        case 'telegraph': {
          // Warnung: Umriss + füllende Fläche, über allen Effekten (eigene Ebene)
          // (playtest finding 7) the outline stays above everything, the fill goes to the ground below the figures and
          // stays light (at most 25 %), so the enemies inside the warning remain readable
          const g = this.gTel, gfill = this.gGround;
          const cb = !!this.settings.colorblind;
          const c = a.team === 0 ? (cb ? 0xffa000 : foe(a.color, P.red)) : col;
          // unblockable (area flag bit 1): thicker, flickering white edge
          const unb = a.team === 0 && (a.flags & 1) !== 0;
          g.lineStyle(cb || unb ? 2.5 : 1.5, unb && Math.floor(this.t * 8) % 2 ? 0xffffff : c, 0.95);
          // aim lines of ordinary enemies (gunners, rammers): off by default (playtest 21.12.2026, E-077); instead a
          // short flash at the enemy itself just before the shot, never a line through the room. Bosses keep theirs.
          const own = a.shape === 1 && a.team === 0 && a.owner >= 0 ? w.enemies[a.owner] : undefined;
          if (own && !own.boss && !this.settings.aimLines) { this.aimFlash(g, own, t01, c, a.life); break; }
          if (cb) this.hatch(g, sx, sy, a, c);
          if (a.shape === 1) {
            const ang = a.a + this.rot, len = a.b;
            const x2 = sx + Math.cos(ang) * len, y2 = sy + Math.sin(ang) * len, nx = -Math.sin(ang) * a.r, ny = Math.cos(ang) * a.r;
            g.beginPath(); g.moveTo(sx + nx, sy + ny); g.lineTo(x2 + nx, y2 + ny); g.lineTo(x2 - nx, y2 - ny); g.lineTo(sx - nx, sy - ny); g.closePath(); g.strokePath();
            gfill.fillStyle(c, TEL_FILL0 + t01 * TEL_FILL);
            const fx2 = sx + Math.cos(ang) * len * t01, fy2 = sy + Math.sin(ang) * len * t01;
            gfill.beginPath(); gfill.moveTo(sx + nx, sy + ny); gfill.lineTo(fx2 + nx, fy2 + ny); gfill.lineTo(fx2 - nx, fy2 - ny); gfill.lineTo(sx - nx, sy - ny); gfill.closePath(); gfill.fillPath();
          } else if (a.shape === 2) {
            const ang = a.a + this.rot, half = a.b / 2;
            g.beginPath(); g.moveTo(sx, sy); g.arc(sx, sy, a.r, ang - half, ang + half); g.closePath(); g.strokePath();
            gfill.fillStyle(c, TEL_FILL0 + t01 * TEL_FILL); gfill.beginPath(); gfill.moveTo(sx, sy); gfill.arc(sx, sy, a.r * t01, ang - half, ang + half); gfill.closePath(); gfill.fillPath();
          } else {
            g.strokeCircle(sx, sy, a.r);
            gfill.fillStyle(c, TEL_FILL0 + t01 * TEL_FILL); gfill.fillCircle(sx, sy, a.r * t01);
          }
          break;
        }
        case 'tornado': {
          for (let k = 0; k < 3; k++) {
            const rr = a.r * (0.4 + k * 0.3), sp = this.t * (8 - k * 2);
            this.arc(gf, sx, sy - 4 - k * 6, rr, sp, 2.4, col, 2, 0.6);
            this.arc(gf, sx, sy - 4 - k * 6, rr, sp + Math.PI, 2.4, 0xffffff, 1, 0.5);
          }
          if (Math.random() < 0.6) { const an = Math.random() * TAU; this.parts.spawn({ x: a.x + Math.cos(an) * a.r, y: a.y + Math.sin(an) * a.r, z: 2, vx: -Math.cos(an) * a.r * 2, vy: -Math.sin(an) * a.r * 2, vz: 60, life: 0.4, frame: 'fx/dot', color: col }); }
          break;
        }
        case 'magnet': {
          for (let i = 0; i < 3; i++) { const rr = a.r * (1 - ((this.t * 1.5 + i / 3) % 1)); g.lineStyle(1.5, col, 0.5); g.strokeCircle(sx, sy, rr); }
          break;
        }
        case 'storm': {
          g.lineStyle(1.5, col, 0.6); g.strokeCircle(sx, sy, a.r);
          g.fillStyle(col, 0.08); g.fillCircle(sx, sy, a.r);
          if (Math.random() < 0.5) { const an = Math.random() * TAU, rr = Math.random() * a.r; this.jagLine(gf, sx + Math.cos(an) * rr, sy + Math.sin(an) * rr - 30, sx + Math.cos(an) * rr, sy + Math.sin(an) * rr, col, 1, 4); }
          break;
        }
        case 'ring': {
          const rr = a.r * t01;
          gf.lineStyle(3, col, 0.7); gf.strokeCircle(sx, sy - 4, rr); gf.lineStyle(1, 0xffffff, 0.8); gf.strokeCircle(sx, sy - 4, rr);
          break;
        }
        case 'mine': { const on = Math.floor(this.t * 4) % 2 === 0; g.fillStyle(on ? P.cyan : P.graph3, 1); g.fillCircle(sx, sy, 2.5); g.lineStyle(1, P.cyan, 0.3); g.strokeCircle(sx, sy, a.r); break; }
        case 'trail': { g.fillStyle(col, 0.25 * (1 - t01)); g.fillCircle(sx, sy, a.r); break; }
        case 'blast': case 'bolt': { g.lineStyle(1, col, 0.6); g.strokeCircle(sx, sy, a.r * (0.5 + t01 * 0.5)); break; }
        default: break;
      }
    }
    drawCasts(this, this.w, g, gf);
    void dt;
  }

  private drawLights(dt: number, hw: number, hh: number): void {
    const tex = this.lightTex, img = this.lightImg;
    if (!tex || !img) return;
    const v = this.view, w = this.w, lv = w.level;
    img.setVisible(this.settings.lights);
    this.glowImg?.setVisible(this.settings.lights);
    if (!this.settings.lights) return;
    // Lichtkarte in halber Auflösung des Sichtfelds
    const W = Math.ceil(hw * 2), H = Math.ceil(hh * 2);
    const sc = this.tier.lightScale;
    const tw = Math.ceil(W * sc), th = Math.ceil(H * sc);
    // after a resize the images must take the new frame again, else the whole light map lands squeezed in the top
    // left corner of the screen as a dark panel (playtest 2, S5)
    if (tex.width !== tw || tex.height !== th) { tex.setSize(tw, th); img.setTexture(tex.key); }
    const look = lookOf(lv.theme);
    const amb = look.amb;
    tex.clear().fill(amb, 1);
    const gt = this.tier.glowMap ? this.glowTex : null, gi = this.glowImg;
    gi?.setVisible(!!gt);
    if (gt && gi && (gt.width !== tw || gt.height !== th)) { gt.setSize(tw, th); gi.setTexture(gt.key); }
    // opaque black, not transparent: Phaser's ADD is (ONE, DST_ALPHA), so on a see-through map every stamp would
    // multiply the glow already there by its alpha across its whole square quad, corners included; Null's light
    // then cut a darker box with hard edges out of the room's glow and carried it along (playtest 21.12.2026, E-077
    // addendum). With alpha 1 everywhere the map adds up truly; black adds nothing to the scene.
    gt?.clear().fill(0x000000, 1);
    const stamp = (x: number, y: number, r: number, c: number, a: number) => {
      const sx = (v.vx(x, y) + hw) * sc, sy = (v.vy(x, y) + hh) * sc;
      const rr = r * sc;
      if (sx < -rr || sy < -rr || sx > tw + rr || sy > th + rr) return;
      tex.stamp(ATLAS, 'fx/light', sx, sy, { scale: rr / 63, tint: c, alpha: a, blendMode: Phaser.BlendModes.ADD });
      if (gt && a > 0.2) gt.stamp(ATLAS, 'fx/light', sx, sy, { scale: (rr * 0.8) / 63, tint: c, alpha: a * look.glow, blendMode: Phaser.BlendModes.ADD });
    };
    for (const l of lv.lights) {
      if (!l.on) continue;
      let a = 1;
      if (l.flicker && Math.sin(this.t * 13 + l.x) + Math.sin(this.t * 31 + l.y) > 1.6 - l.flicker) a *= 0.3;
      stamp(l.x, l.y, l.r, l.color, a);
    }
    for (const d of this.dyn) if (d.t < d.life) { d.t += dt; stamp(d.x, d.y, d.r, d.color, 1 - d.t / d.life); }
    // projectile lights: at most BUDGET.projLights, the nearest to the player (design 8)
    const L = this.lightD, LI = this.lightI, px = w.player.x, py = w.player.y, nl = Math.min(L.length, this.tier.projLights);
    let n = 0;
    for (let i = 0; i < w.projs.length; i++) {
      const q = w.projs[i];
      if (!q.alive) continue;
      const d = (q.x - px) * (q.x - px) + (q.y - py) * (q.y - py);
      if (n < nl) { L[n] = d; LI[n] = i; n++; continue; }
      let m = 0;
      for (let j = 1; j < n; j++) if (L[j] > L[m]) m = j;
      if (d < L[m]) { L[m] = d; LI[m] = i; }
    }
    this.projLights = n;
    for (let j = 0; j < n; j++) { const q = w.projs[LI[j]]; stamp(q.x, q.y, 26, q.team === 0 ? FOE.col : q.kind === 'charged' ? OWN.charged : OWN.col, 0.7); }
    // Spielerfigur immer ein wenig sichtbar
    stamp(w.player.x, w.player.y, 56, 0x9fb4e0, 0.75);
    tex.render();
    img.setPosition(0, 0).setDisplaySize(W, H).setVisible(true);
    if (gt && gi) { gt.render(); gi.setPosition(0, 0).setDisplaySize(W, H); }
    void TILE;
  }

  /** Nebelschwaden im Bildraum, Farbe nach Kulisse */
  private drawFog(dt: number, hw: number, hh: number): void {
    const lv = this.w.level, n = Math.round(lv.fog * 10);
    if (!this.fog.length) for (let i = 0; i < 8; i++) this.fog.push(this.sc.add.image(0, 0, ATLAS, 'fx/glow').setDepth(DEPTH_FOG - 1).setVisible(false));
    const col = lookOf(lv.theme).fog;
    for (let i = 0; i < this.fog.length; i++) {
      const im = this.fog[i];
      if (i >= n) { im.setVisible(false); continue; }
      const t = this.t * (0.012 + i * 0.003) + i * 1.7;
      const x = (((Math.sin(i * 12.9) * 0.5 + t) % 1.4 + 1.4) % 1.4 - 0.7) * hw * 2.4, y = Math.sin(t * 2.1 + i) * hh * 0.8;
      im.setVisible(true).setPosition(x, y).setScale(hw / 18, hh / 26).setTint(col).setAlpha(0.22 + 0.08 * Math.sin(t * 5 + i));
    }
    void dt;
  }

  destroy(): void {
    this.offQuality();
    this.boltBatch.destroy();
    this.parts.clear(); this.debris.clear();
    this.pv.destroy(); this.pRim.destroy(); this.pSil.destroy();
    this.tearFx.destroy();
    this.bv.destroy();
    if (this.lightTex) this.sc.textures.remove('lightmap');
    if (this.glowTex) this.sc.textures.remove('glowmap');
    for (const f of this.fog) f.destroy();
    this.arrow?.destroy();
  }
}

type TextStyleInt = { color: string; stroke: string; strokeThickness: number; fontSize: string; fontStyle: string; fontFamily: string; _font: string; metrics: unknown };
/** font metrics per font size of the pooled damage texts (measuring is the costly part of a Text update) */
const textMetrics = new Map<string, unknown>();
/**
 * Damage text in ONE canvas update: Phaser's setText / setColor / setStroke / setFontSize each redraw the text canvas
 * and upload it, and setFontSize measures the font again (perf stage: about 8 % of the main thread in the stress scene).
 * Same picture as the chained setters.
 */
export function setTextFast(tx: Phaser.GameObjects.Text, str: string, color: string, stroke: string, fontSize: string): void {
  const st = tx.style as unknown as TextStyleInt;
  st.color = color; st.stroke = stroke; st.strokeThickness = 3;
  if (st.fontSize !== fontSize) {
    const m = textMetrics.get(fontSize);
    if (m) { st.fontSize = fontSize; st._font = [st.fontStyle, st.fontSize, st.fontFamily].join(' ').trim(); st.metrics = m; }
    else { tx.setFontSize(fontSize); textMetrics.set(fontSize, st.metrics); }
  }
  if (tx.text !== str) tx.setText(str); else tx.updateText();
}

function skillAnim(a: string): string {
  if (!a) return 'atk5';
  if (animLenSafe(a)) return a;
  return a === 'up' ? 'launch' : a === 'down' ? 'slam' : 'atk5';
}
const animLenSafe = (a: string): boolean => animLen('hero', a) > 0;

function skillSfx(id: string): Sfx {
  if (/shock|overvolt|chainLightning/i.test(id)) return 'skillShock';
  if (/tornado|magnet|maelstrom/i.test(id)) return 'skillWind';
  if (/sky|lightning|thunder/i.test(id)) return 'skillThunder';
  if (/plasma|supernova|chainJump/i.test(id)) return 'skillPlasma';
  if (/storm/i.test(id)) return 'skillStorm';
  if (/time|mirror|standstill/i.test(id)) return 'skillTime';
  if (/reboot|singularity/i.test(id)) return 'skillReboot';
  return 'skillShock';
}
/** view box of the opaque content of an image (unrotated; flipped images mirror the content) */
function contentBox(r: Renderer, im: Phaser.GameObjects.Image): { x0: number; y0: number; x1: number; y1: number } {
  const fw = im.frame.width, fh = im.frame.height, sx = im.scaleX * (im.flipX ? -1 : 1), sy = im.scaleY;
  const c = r.frameContent(im.frame.name, im.texture.key) ?? [-fw / 2, -fh / 2, fw / 2, fh / 2];
  // content relative to the frame centre -> relative to the origin
  const ox = (0.5 - im.originX) * fw, oy = (0.5 - im.originY) * fh;
  const a = (c[0] + ox) * sx, b = (c[2] + ox) * sx;
  return { x0: im.x + Math.min(a, b), y0: im.y + (c[1] + oy) * sy, x1: im.x + Math.max(a, b), y1: im.y + (c[3] + oy) * sy };
}

const colorCache = new Map<string, number>();
/** '#ff8040' -> 0xff8040 (cached: the damage colours are few) */
function colorNum(c: string): number {
  let n = colorCache.get(c);
  if (n === undefined) { n = Phaser.Display.Color.HexStringToColor(c).color; colorCache.set(c, n); }
  return n;
}

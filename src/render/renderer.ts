/**
 * Darstellung einer Welt mit Phaser 4: eigene Ansichts-Drehung, Sprite-Stacks, gestellte Figuren, Energieklingen,
 * Hieb-Bögen, Treffer- und Zerfallseffekte, Lichtkarte (multiplizierend), Bloom, Nebel, Kamera-Wackeln und -Zoom.
 * Farbrollen: Kühlmittel-Cyan für Null und Freundliches, Ofen-Orange für KILN und Feindliches (foe()).
 * Liest nur die Welt; Ereignisse (FxBuffer) lösen Effekte, Töne und Vibration aus.
 */
import { AK } from '../core/abilities';
import { finishable } from '../core/combat/posture';
import { t } from '../i18n';
import Phaser from 'phaser';
import type { World } from '../core/world';
import { PICKUP_LIFE } from '../core/world';
import type { Enemy } from '../core/entities';
import type { FxEvent } from '../core/fx';
import { TILE } from '../core/level';
import { TAU, clamp, damp } from '../core/math';
import { P, RARITY } from '../art/palette';
import { AFFIXES } from '../data/enemies';
import { lookOf } from './theme';
import { addChroma, type Chroma } from './chroma';
import { View } from './view';
import { ATLAS, figFrame, stackFrame, animLen, hasFig, ptsOf, getMeta } from './meta';
import { Particles, Debris, DEPTH_GLOW } from './particles';
import { groundPixels } from './ground';
import type { Sfx, SfxOpts } from '../audio/api';

export interface RenderSettings {
  shake: number;
  /** Farbschwäche-Hilfe: Warnflächen orange und gestreift */
  colorblind?: boolean;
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
export const renderSettingsFrom = (s: { shake: number; bloom: boolean; calm: boolean; chroma: boolean; dmgNumbers: boolean; lights: boolean; colorblind?: boolean }): RenderSettings => ({ shake: s.shake, bloom: s.bloom, calm: s.calm, chroma: s.chroma, dmgNumbers: s.dmgNumbers, lights: s.lights, colorblind: s.colorblind });

const DEPTH_GROUND = -1e7, DEPTH_DECAL = -4e5, DEPTH_LIGHT = -3e5, DEPTH_FOG = 4e6, DEPTH_TEXT = 5e6;

interface Slash { on: boolean; x: number; y: number; z: number; a: number; r: number; arc: number; side: number; kind: number; t: number; life: number; color: number; core: number; w: number; }
interface Bolt { on: boolean; x1: number; y1: number; z1: number; x2: number; y2: number; z2: number; t: number; life: number; color: number; w: number; seed: number; beam?: boolean; }
interface DynLight { x: number; y: number; r: number; color: number; t: number; life: number; }
/** Farbrolle Feind: Farbtöne aus der Logik (frühere Rosa- und Rottöne) auf die Ofenfarben von KILN abbilden */
const FOE_MAP: Record<number, number> = { 0xff2f6e: P.hostile, 0xff7ad9: P.molten, 0xff3355: P.red, 0xff8a2a: P.orange };
const foe = (c: number | undefined, d: number = P.hostile): number => (c ? FOE_MAP[c] ?? c : d);

interface DmgText { tx: Phaser.GameObjects.Text; x: number; y: number; z: number; vz: number; t: number; on: boolean; }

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
  /** Wird für Töne aufgerufen */
  onSfx: (s: Sfx, o?: SfxOpts) => void = () => {};
  onRumble: (strength: number, ms: number) => void = () => {};
  /** Texte/Ansagen (Welle, Boss …) an das HUD */
  onText: (key: string, v: number) => void = () => {};
  private sc: Phaser.Scene;
  private w: World;
  private ground!: Phaser.GameObjects.Image;
  private props: { img: Phaser.GameObjects.Image; x: number; y: number; rot: number; model: string; tall: boolean; h: number; glow: boolean }[] = [];
  private eImg: Phaser.GameObjects.Image[] = [];
  private eOver: Phaser.GameObjects.Image[] = [];
  private eShadow: Phaser.GameObjects.Image[] = [];
  private eGlow: Phaser.GameObjects.Image[] = [];
  private ePhase: Float32Array;
  private pImg!: Phaser.GameObjects.Image;
  private pSil!: Phaser.GameObjects.Image;
  private pShadow!: Phaser.GameObjects.Image;
  /** Leuchtring unter der Spielerfigur: macht ihn im Gewühl sofort auffindbar */
  private pRing!: Phaser.GameObjects.Image;
  private glowTex: Phaser.Textures.DynamicTexture | null = null;
  private glowImg: Phaser.GameObjects.Image | null = null;
  private pPhase = 0;
  private gImg: Phaser.GameObjects.Image[] = [];
  private prImg: Phaser.GameObjects.Image[] = [];
  private puImg: Phaser.GameObjects.Image[] = [];
  private itImg: Phaser.GameObjects.Image[] = [];
  private itBeam: Phaser.GameObjects.Image[] = [];
  private gGround!: Phaser.GameObjects.Graphics;
  private gBlade!: Phaser.GameObjects.Graphics;
  private gFx!: Phaser.GameObjects.Graphics;
  private gTop!: Phaser.GameObjects.Graphics;
  readonly parts: Particles;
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
  private t = 0;
  private flashA = 0; private flashC = 0xffffff;
  private flashImg!: Phaser.GameObjects.Rectangle;
  private lastRank = 0;
  private seed = 1;
  /** Kamerafahrt: eigenes Ziel statt der Spielerfigur */
  cine: { x: number; y: number; zoom: number } | null = null;

  constructor(scene: Phaser.Scene, world: World, settings: RenderSettings) {
    this.sc = scene; this.w = world; this.settings = settings;
    this.ePhase = new Float32Array(world.enemies.length);
    this.buildGround();
    // Requisiten
    const meta = getMeta();
    for (const p of world.level.props) {
      const img = scene.add.image(0, 0, ATLAS, stackFrame(p.model, p.rot)).setVisible(false);
      const sz = meta.stackSize[p.model] ?? [16, 16, 16];
      this.props.push({ img, x: p.x, y: p.y, rot: p.rot, model: p.model, tall: sz[2] > 30, h: sz[2], glow: false });
    }
    this.arrow = scene.add.image(0, 0, ATLAS, 'fx/arrow').setDepth(DEPTH_TEXT - 1).setTint(P.cyanL).setScale(1.6).setVisible(false);
    this.gGround = scene.add.graphics().setDepth(DEPTH_LIGHT + 2);
    for (let i = 0; i < world.enemies.length; i++) {
      this.eShadow.push(scene.add.image(0, 0, ATLAS, 'fx/shadow').setVisible(false).setDepth(DEPTH_DECAL + 1).setAlpha(0.8));
      this.eGlow.push(scene.add.image(0, 0, ATLAS, 'fx/glow').setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_DECAL + 2));
      this.eImg.push(scene.add.image(0, 0, ATLAS, 'fx/px').setVisible(false));
      this.eOver.push(scene.add.image(0, 0, ATLAS, 'fx/px').setVisible(false).setBlendMode(Phaser.BlendModes.ADD));
    }
    this.pShadow = scene.add.image(0, 0, ATLAS, 'fx/shadow').setDepth(DEPTH_DECAL + 1);
    this.pRing = scene.add.image(0, 0, ATLAS, 'fx/ringS').setDepth(DEPTH_DECAL + 2).setTint(P.cyan).setBlendMode(Phaser.BlendModes.ADD);
    this.pImg = scene.add.image(0, 0, ATLAS, figFrame('hero', 'idle', 0, 0));
    this.pSil = scene.add.image(0, 0, ATLAS, figFrame('hero', 'idle', 0, 0)).setTint(0x3ff0ff).setTintMode(Phaser.TintModes.FILL).setAlpha(0.45).setDepth(DEPTH_GLOW - 10).setVisible(false);
    for (let i = 0; i < world.ghosts.length; i++) this.gImg.push(scene.add.image(0, 0, ATLAS, 'fx/px').setVisible(false).setBlendMode(Phaser.BlendModes.ADD));
    for (let i = 0; i < world.projs.length; i++) this.prImg.push(scene.add.image(0, 0, ATLAS, 'fx/glowS').setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_GLOW));
    for (let i = 0; i < world.fieldItems.length; i++) {
      this.itImg.push(scene.add.image(0, 0, ATLAS, 'fx/hex').setVisible(false).setBlendMode(Phaser.BlendModes.ADD));
      this.itBeam.push(scene.add.image(0, 0, ATLAS, 'fx/px').setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setOrigin(0.5, 1));
    }
    for (let i = 0; i < world.pickups.length; i++) this.puImg.push(scene.add.image(0, 0, ATLAS, 'fx/hex').setVisible(false).setBlendMode(Phaser.BlendModes.ADD));
    this.gBlade = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.gFx = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_GLOW + 2);
    this.gTop = scene.add.graphics().setDepth(DEPTH_TEXT - 1);
    this.parts = new Particles(scene, 1400);
    this.debris = new Debris(scene, 180);
    for (let i = 0; i < 28; i++) this.slashes.push({ on: false, x: 0, y: 0, z: 0, a: 0, r: 0, arc: 0, side: 1, kind: 0, t: 0, life: 0, color: 0, core: 0, w: 0 });
    for (let i = 0; i < 64; i++) this.bolts.push({ on: false, x1: 0, y1: 0, z1: 0, x2: 0, y2: 0, z2: 0, t: 0, life: 0, color: 0, w: 1, seed: 0 });
    for (let i = 0; i < 40; i++) this.dyn.push({ x: 0, y: 0, r: 0, color: 0, t: 0, life: 0 });
    for (let i = 0; i < 40; i++) {
      const tx = scene.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '9px', fontStyle: 'bold', color: '#ffffff', stroke: '#05060c', strokeThickness: 3, resolution: 3 }).setOrigin(0.5).setDepth(DEPTH_TEXT).setVisible(false);
      this.texts.push({ tx, x: 0, y: 0, z: 0, vz: 0, t: 0, on: false });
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
    }
    this.flashImg = scene.add.rectangle(0, 0, 4000, 4000, 0xffffff, 1).setDepth(DEPTH_TEXT + 10).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    this.applyFilters();
    this.camX = world.player.x; this.camY = world.player.y;
  }

  /** Bloom, Farbstimmung, Vignette (nur WebGL) */
  applyFilters(): void {
    const cam = this.sc.cameras.main;
    if (this.sc.renderer.type !== Phaser.WEBGL || !cam.filters) return;
    cam.filters.external.clear();
    this.bloom = null; this.grade = null; this.vignette = null;
    this.grade = cam.filters.external.addColorMatrix();
    if (this.settings.bloom) {
      const [b] = Phaser.Actions.AddEffectBloom(cam, { threshold: 0.62, blurRadius: 3, blurSteps: 4, blendAmount: 0.85 }) as unknown as { parallelFilters: Phaser.Filters.ParallelFilters }[];
      this.bloom = b;
    }
    this.vignette = cam.filters.external.addVignette(0.5, 0.5, 0.9, 0.45, 0x05060c);
    this.chroma = this.settings.chroma ? addChroma(this.sc, cam) : null;
  }
  chroma: Chroma | null = null;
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
    const lv = this.w.level;
    const g = groundPixels(lv);
    const key = 'ground';
    if (this.sc.textures.exists(key)) this.sc.textures.remove(key);
    const canvas = document.createElement('canvas');
    canvas.width = g.w; canvas.height = g.h;
    const ctx = canvas.getContext('2d')!;
    const id = new ImageData(new Uint8ClampedArray(g.px.buffer), g.w, g.h);
    ctx.putImageData(id, 0, 0);
    this.sc.textures.addCanvas(key, canvas);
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
      case 'hit': case 'crit': {
        const crit = e.type === 'crit';
        const col = e.c || kcol;
        if (crit) this.aberrate(0.35);
        const n = crit ? 14 : 8;
        for (let i = 0; i < n; i++) {
          const a = e.a + (Math.random() - 0.5) * 1.6, sp = 90 + Math.random() * 220;
          this.parts.spawn({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (Math.random() - 0.3) * 120, life: 0.18 + Math.random() * 0.18, frame: 'fx/spark', color: i % 3 === 0 ? 0xffffff : col, s0: 1, s1: 0.4, orient: 1, stretch: 1.5, drag: 0.02 });
        }
        for (let i = 0; i < (crit ? 6 : 3); i++) {
          const a = e.a + (Math.random() - 0.5) * 2.2, sp = 40 + Math.random() * 90;
          this.parts.spawn({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 80 + Math.random() * 90, life: 0.5 + Math.random() * 0.4, frame: 'fx/shard', color: Math.random() < 0.5 ? P.hostile : P.graph4, s0: 1, s1: 0.8, orient: 2, spin: 12, grav: 400, add: false, drag: 0.3 });
        }
        this.parts.spawn({ x: e.x, y: e.y, z: e.z, life: 0.1, frame: 'fx/glow', color: col, s0: crit ? 0.9 : 0.55, s1: 0.2, a0: calm ? 0.4 : 0.9 });
        if (crit) this.parts.spawn({ x: e.x, y: e.y, z: e.z, life: 0.18, frame: 'fx/ring', color: 0xffffff, s0: 0.1, s1: 0.7, a0: 0.8 });
        this.addLight(e.x, e.y, crit ? 70 : 45, col, 0.12);
        this.dmgText(e.x, e.y, e.z + 6, e.v, crit ? '#3fe0ff' : '#eef2f6', crit);
        this.onSfx(crit ? 'crit' : e.v > 40 ? 'hitHeavy' : 'hit', { pan: this.pan(e.x, e.y) });
        this.onRumble(crit ? 0.5 : 0.25, crit ? 60 : 30);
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
      case 'chain': this.addBolt(e.x, e.y, e.z || 10, e.x2, e.y2, e.z || 10, e.c || kcol, 0.2, 1.5); if (e.k !== 'hack') this.onSfx('chain', { vol: 0.6, pan: this.pan(e.x, e.y) }); break;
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
      case 'finisher':
        this.flash(0xffffff, calm ? 0.15 : 0.5);
        this.addSlash(e.x, e.y, 12, e.a, 34, 0.25, 1, 3, kcol, 0xffffff, 0.35);
        this.onSfx('finisher'); this.onRumble(1, 220);
        break;
      case 'text': this.onText(e.k, e.v); break;
      default: break;
    }
  }

  private pan(x: number, y: number): number { return clamp(this.view.vx(x, y) / (this.halfW * 1.2), -1, 1); }

  private flash(c: number, a: number): void { this.flashC = c; this.flashA = Math.max(this.flashA, a); }
  private ring(x: number, y: number, s: number, c: number, life: number, add = true): void {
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
  private afterTrail(): void {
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
  dmgText(x: number, y: number, z: number, v: number, color: string, big: boolean, label = ''): void {
    if (!label && !this.settings.dmgNumbers) return;
    let d = this.texts[0];
    let oldest = 0;
    for (const q of this.texts) { if (!q.on) { d = q; break; } if (q.t > oldest) { oldest = q.t; d = q; } }
    d.on = true; d.x = x + (Math.random() - 0.5) * 8; d.y = y; d.z = z; d.vz = 70; d.t = 0;
    d.tx.setText(label || String(Math.round(v))).setColor(color).setFontSize(big ? 12 : 9).setVisible(true);
  }

  /** Spektakulärer Zerfall: Teile fliegen entlang des Schnitts auseinander, Stacks blättern in Schichten ab */
  private killFx(e: FxEvent): void {
    const img = this.eImg[e.id];
    const col = foe(e.c);
    if (img && img.visible) {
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

  // ======================================================================================== Bild
  update(dt: number): void {
    const w = this.w, p = w.player, v = this.view;
    this.t += dt;
    this.seed = (this.seed * 16807) % 2147483647;
    w.fx.drain((e) => this.handle(e));
    // ---- Kamera
    this.rot = damp(this.rot, this.rotTarget, 10, dt);
    const lead = 16;
    let tx = p.x + Math.cos(p.aim) * lead, ty = p.y + Math.sin(p.aim) * lead;
    let zt = this.baseZoom * (1 + w.zoomPunch * 0.07) * 1;
    if (w.focusT > 0) { tx = w.focusX; ty = w.focusY; zt *= 1.35; }
    if (this.cine) { tx = this.cine.x; ty = this.cine.y; zt = this.baseZoom * this.cine.zoom; }
    const k = w.focusT > 0 ? 14 : 7;
    this.camX = damp(this.camX, tx, k, dt); this.camY = damp(this.camY, ty, k, dt);
    this.zoom = damp(this.zoom, zt, 10, dt);
    v.set(this.camX, this.camY, this.rot);
    const cam = this.sc.cameras.main;
    cam.setZoom(this.zoom);
    const sh = Math.min(10, w.shake) * this.settings.shake;
    cam.centerOn((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    const hw = this.halfW / (this.zoom / this.baseZoom) + 40, hh = this.halfH / (this.zoom / this.baseZoom) + 40;
    // ---- Farbstimmung: Overclock entsättigt und färbt kühl
    if (this.grade) {
      const oc = p.overclock > 0 ? 1 : 0;
      this.grade.colorMatrix.reset();
      if (oc) { this.grade.colorMatrix.saturate(-0.55, true); this.grade.colorMatrix.brightness(1.05, true); }
      if (p.hp < p.maxHp * 0.25 && p.state !== 'dead') this.grade.colorMatrix.saturate(-0.3, true);
    }
    // ---- Boden
    this.ground.setPosition(v.vx(0, 0), v.vy(0, 0)).setRotation(this.rot);
    // ---- Requisiten
    const pvx = v.vx(p.x, p.y), pvy = v.vy(p.x, p.y);
    for (const q of this.props) {
      const sx = v.vx(q.x, q.y), sy = v.vy(q.x, q.y);
      if (sx < -hw - 90 || sx > hw + 90 || sy < -hh - 40 || sy - q.h > hh + 60) { if (q.img.visible) q.img.setVisible(false); continue; }
      q.img.setVisible(true).setFrame(stackFrame(q.model, q.rot + this.rot)).setPosition(sx, sy).setDepth(sy);
      // Hohe Requisiten vor der Spielerfigur durchsichtig
      if (q.tall && sy > pvy + 2) {
        const b = q.img.getBounds();
        const over = pvx > b.x - 4 && pvx < b.right + 4 && pvy - 20 > b.y && pvy < b.bottom;
        q.img.setAlpha(over ? 0.42 : 1);
      } else if (!q.glow) q.img.setAlpha(1);
      else q.img.setAlpha(0.6 + Math.sin(this.t * 7 + q.x) * 0.15 + (Math.random() < 0.03 ? -0.4 : 0));
    }
    // ---- Gegner
    const g = this.gGround; g.clear();
    this.drawMarkers();
    const gf = this.gFx; gf.clear();
    const gt = this.gTop; gt.clear();
    for (let i = 0; i < w.enemies.length; i++) {
      const e = w.enemies[i];
      const img = this.eImg[i], sh2 = this.eShadow[i], gl = this.eGlow[i], ov = this.eOver[i];
      if (!e.alive) { if (img.visible) { img.setVisible(false); sh2.setVisible(false); gl.setVisible(false); ov.setVisible(false); } continue; }
      const sx = v.vx(e.x, e.y), sy = v.vy(e.x, e.y);
      if (sx < -hw - 40 || sx > hw + 40 || sy < -hh - 20 || sy > hh + 80) { img.setVisible(false); sh2.setVisible(false); gl.setVisible(false); ov.setVisible(false); continue; }
      this.drawEnemy(e, i, sx, sy, dt);
    }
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
    for (let i = 0; i < w.projs.length; i++) {
      const q = w.projs[i], im = this.prImg[i];
      if (!q.alive) { if (im.visible) im.setVisible(false); continue; }
      const sx = v.vx(q.x, q.y), sy = v.vy(q.x, q.y);
      if (sx < -hw || sx > hw || sy < -hh || sy > hh + 60) { im.setVisible(false); continue; }
      const col = q.team === 0 ? foe(q.color) : q.color || P.cyan;
      const ang = Math.atan2(q.vy, q.vx) + this.rot;
      im.setVisible(true).setPosition(sx, sy - q.z).setTint(col);
      switch (q.kind) {
        case 'wave': im.setFrame('fx/ring').setScale(q.r / 26, q.r / 18).setRotation(ang).setAlpha(0.9); this.arcLine(gf, sx, sy - q.z, q.r * 1.2, ang, 1.4, col, 2.5, 0.9); break;
        case 'laser': im.setFrame('fx/beam').setScale(1.5, 1).setRotation(ang).setAlpha(1); break;
        case 'bomb': im.setFrame('fx/glowS').setScale(0.9 + Math.sin(this.t * 20) * 0.3).setAlpha(1); break;
        case 'ring': im.setFrame('fx/ring').setScale(q.r / 30).setRotation(0).setAlpha(0.7); break;
        default: im.setFrame('fx/glowS').setScale(q.team === 0 ? 0.9 : 1.1).setRotation(0).setAlpha(1);
      }
      if (q.team === 0 && (this.seed & 3) === 0) this.parts.spawn({ x: q.x, y: q.y, z: q.z, life: 0.15, frame: 'fx/dot', color: col, s0: 1, s1: 0.3 });
    }
    // ---- Beute
    for (let i = 0; i < w.pickups.length; i++) {
      const q = w.pickups[i], im = this.puImg[i];
      if (!q.alive) { if (im.visible) im.setVisible(false); continue; }
      const sx = v.vx(q.x, q.y), sy = v.vy(q.x, q.y);
      const col = q.kind === 'credits' ? P.chromeL : q.kind === 'scrap' ? P.steel : P.green;
      im.setVisible(true).setFrame(q.kind === 'hp' ? 'fx/glowS' : 'fx/hex').setPosition(sx, sy - q.z - 4 - Math.sin(this.t * 5 + i) * 1.5).setTint(col).setDepth(sy).setRotation(q.kind === 'scrap' ? this.t * 3 : 0).setScale(q.pull ? 0.9 : 1.15)
        .setAlpha(!q.pull && q.t > PICKUP_LIFE - 5 ? (Math.sin(this.t * 20) > 0 ? 1 : 0.25) : 1);
    }
    // ---- Gegenstände im Feld: Sechseck und Lichtsäule in der Farbe der Seltenheit
    for (let i = 0; i < w.fieldItems.length; i++) {
      const q = w.fieldItems[i], im = this.itImg[i], be = this.itBeam[i];
      if (!q.alive || !q.seed) { if (im.visible) { im.setVisible(false); be.setVisible(false); } continue; }
      const sx = v.vx(q.x, q.y), sy = v.vy(q.x, q.y), col = RARITY[q.seed.rarity]?.color ?? P.chromeL;
      im.setVisible(true).setPosition(sx, sy - q.z - 5 - Math.sin(this.t * 4 + i) * 1.5).setTint(col).setDepth(sy).setRotation(this.t * 1.5).setScale(1.5);
      be.setVisible(true).setPosition(sx, sy).setTint(col).setDepth(sy - 1).setScale(3, 40 + Math.sin(this.t * 3 + i) * 4).setAlpha(0.35);
    }
    // ---- Flächen (Fähigkeiten, Warnungen)
    this.drawAreas(g, gf, dt);
    // ---- Hieb-Bögen und Blitze
    for (const s of this.slashes) if (s.on) this.drawSlash(gf, s, dt);
    for (const b of this.bolts) if (b.on) this.drawBolt(gf, b, dt);
    this.parts.update(dt, v);
    this.debris.update(dt, v);
    // ---- Schadenszahlen
    for (const d of this.texts) {
      if (!d.on) continue;
      d.t += dt; d.vz -= 140 * dt; d.z += d.vz * dt;
      if (d.t > 0.75) { d.on = false; d.tx.setVisible(false); continue; }
      d.tx.setPosition(v.vx(d.x, d.y), v.vy(d.x, d.y) - d.z).setAlpha(d.t > 0.5 ? (0.75 - d.t) / 0.25 : 1).setScale(d.t < 0.06 ? 1.6 - d.t * 10 : 1);
    }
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

  private drawEnemy(e: Enemy, i: number, sx: number, sy: number, dt: number): void {
    const w = this.w, d = e.def, img = this.eImg[i], sh = this.eShadow[i], gl = this.eGlow[i], ov = this.eOver[i];
    const hover = d.hover ?? 0;
    const z = e.z + hover + (d.fly ? Math.sin(this.t * 4 + i) * 1.5 : 0);
    const ang = e.face + this.rot;
    let frame: string;
    const art = d.art;
    if (d.humanoid && hasFig(art)) {
      let an = 'idle', fr = 0;
      const sp = Math.hypot(e.vx, e.vy);
      if (e.state === 'windup') an = 'windup';
      else if (e.state === 'active') { an = 'atk'; fr = Math.min(animLen(art, 'atk') - 1, Math.floor(e.st * 14)); }
      else if (e.state === 'recover') { an = 'atk'; fr = animLen(art, 'atk') - 1; }
      else if (e.state === 'air' || e.state === 'down' || e.flinch > 0 || e.staggerT > 0 || e.stun > 0) { an = 'hurt'; }
      else if (sp > 6) { this.ePhase[i] = (this.ePhase[i] + sp * dt / 7) % 4; an = 'run'; fr = Math.floor(this.ePhase[i]); }
      frame = figFrame(art, an, fr, ang);
    } else frame = stackFrame(art, ang);
    img.setVisible(true).setFrame(frame).setPosition(sx, sy - z).setDepth(sy).setAlpha(e.phaseOut > 0 ? 0.35 : e.spawnT > 0 ? 0.5 : 1);
    // Färbung: Treffer weiss, Ausholen rot pulsierend, langsam blau
    if (e.flash > 0) img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (e.state === 'windup') img.setTint((Math.floor(this.t * 16) % 2) ? 0xff7a30 : 0xffffff).setTintMode(Phaser.TintModes.ADD);
    else if (e.slow > 0 || w.freezeT > 0) img.setTint(0x9fb8ff).setTintMode(Phaser.TintModes.MULTIPLY);
    else img.setTint(0xffffff).setTintMode(Phaser.TintModes.MULTIPLY);
    // Schatten
    const r = Math.max(4, e.r);
    sh.setVisible(true).setPosition(sx, sy).setScale(r / 12, r / 14).setAlpha(z > 2 ? 0.5 : 0.8);
    // Elite-Schein
    if (e.elite || e.boss) {
      const col = e.affixes.length ? foe(AFFIXES[e.affixes[0]].color) : P.hostile;
      gl.setVisible(true).setPosition(sx, sy - 2).setTint(col).setScale(r / 14, r / 22).setAlpha(0.45);
    } else if (gl.visible) gl.setVisible(false);
    if (e.markT > 0 || e.overload > 0 || e.staggerT > 0) {
      ov.setVisible(true).setFrame(frame).setPosition(sx, sy - z).setDepth(sy + 0.1).setTint(e.staggerT > 0 ? P.cyanL : e.markT > 0 ? P.red : P.violet).setAlpha(0.3);
    } else if (ov.visible) ov.setVisible(false);
    const g = this.gFx, gt = this.gTop;
    const top = sy - z - (d.humanoid ? 34 : Math.max(10, r * 1.6));
    // Lebensbalken für Elite und Schwere
    if (!e.boss && (e.elite || (w.time - e.hitT < 2 && e.poolFrac < 1))) {
      const bw = Math.max(16, r * 2.4), tot = e.shieldMax + e.armorMax + e.structureMax || 1;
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
      const pulse = 1 + Math.sin(this.t * 12) * 0.2;
      gt.lineStyle(1.5, P.cyanL, 1); gt.strokeTriangle(sx - 3 * pulse, top - 4, sx + 3 * pulse, top - 4, sx, top + 1);
    }
    // Status
    if (e.stun > 0) for (let k = 0; k < 3; k++) { const a = this.t * 6 + (k * TAU) / 3; gt.fillStyle(P.yellow, 1).fillRect(sx + Math.cos(a) * 6 - 1, top - 2 + Math.sin(a) * 2, 2, 2); }
    if (e.shock > 0 && Math.random() < 0.5) { const a = Math.random() * TAU; this.jag(g, sx, sy - z - 6, sx + Math.cos(a) * (r + 6), sy - z - 6 + Math.sin(a) * (r + 6), 0x9fe8ff, 1, 3); }
    if (e.overload > 0) for (let k = 0; k < e.overload; k++) gt.fillStyle(P.violet, 1).fillRect(sx - 6 + k * 3, top - 6, 2, 2);
    if (e.markT > 0) { gt.lineStyle(1, P.red, 0.9); gt.strokeCircle(sx, sy - z - 6, r + 3 + Math.sin(this.t * 8)); }
    if (d.shield && e.a <= 0 && e.stun <= 0) this.arcLine(g, sx, sy - z - 6, r + 5, ang, 1.4, 0x3fa8ff, 2, 0.8);
    // Laser-Visier der Scharfschützen
    if (d.ai === 'sniper' && e.state === 'windup') {
      const tx = this.view.vx(e.tx, e.ty), ty = this.view.vy(e.tx, e.ty);
      g.lineStyle(1, P.red, 0.4 + (e.st / 1.25) * 0.6); g.lineBetween(sx, sy - z, tx, ty - 8);
    }
  }

  private drawPlayer(dt: number, sx: number, sy: number): void {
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
      case 'air': an = 'air'; t01 = 0.9; break;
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
    const blink = p.iframes > w.real && s !== 'dash' && Math.floor(this.t * 30) % 2 === 0;
    this.pImg.setFrame(frame).setPosition(sx, sy - z).setDepth(sy).setAlpha(blink ? 0.5 : 1);
    if (p.overclock > 0) this.pImg.setTint(0xbff8ff).setTintMode(Phaser.TintModes.ADD); else this.pImg.setTint(0x000000).setTintMode(Phaser.TintModes.ADD);
    this.pShadow.setPosition(sx, sy).setScale(0.5 - Math.min(0.2, z / 200), 0.45).setAlpha(0.85);
    this.pRing.setPosition(sx, sy).setScale(0.9, 0.5).setAlpha(s === 'dead' ? 0 : 0.28 + Math.sin(this.t * 4) * 0.06).setTint(p.overclock > 0 ? P.cyanL : P.cyan);
    // Röntgen-Silhouette, wenn eine hohe Requisite davor steht
    let hidden = false;
    for (const q of this.props) if (q.tall && q.img.visible && q.img.alpha < 0.5) { hidden = true; break; }
    this.pSil.setVisible(hidden).setFrame(frame).setPosition(sx, sy - z);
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
      this.jag(g, x1 + dx * t0 + nx * o, y1 + dy * t0 + ny * o, x1 + dx * t1 - nx * o, y1 + dy * t1 - ny * o, k % 2 ? core : col, 1, 3);
    }
  }

  /** Zackiger Blitz zwischen zwei Bildschirmpunkten */
  private jag(g: Phaser.GameObjects.Graphics, x1: number, y1: number, x2: number, y2: number, col: number, wdt: number, segs: number): void {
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

  private arcLine(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, a: number, arc: number, col: number, wdt: number, alpha: number): void {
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
      if (Math.random() < 0.35) this.jag(g, x1, y1, x2, y2, 0xffffff, 0.8, 12);
      return;
    }
    const a = 1 - b.t / b.life;
    const segs = Math.max(3, Math.min(10, Math.round(Math.hypot(x2 - x1, y2 - y1) / 10)));
    if (Math.random() < 0.8) {
      this.jag(g, x1, y1, x2, y2, b.color, b.w * a + 0.5, segs);
      if (b.w > 1.5) this.jag(g, x1, y1, x2, y2, 0xffffff, 0.8, segs);
    }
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
          // Warnung: Umriss + füllende Fläche
          const cb = !!this.settings.colorblind;
          const c = a.team === 0 ? (cb ? 0xffa000 : foe(a.color, P.red)) : col;
          g.lineStyle(cb ? 2 : 1.5, c, 0.9);
          if (cb) this.hatch(g, sx, sy, a, c);
          if (a.shape === 1) {
            const ang = a.a + this.rot, len = a.b;
            const x2 = sx + Math.cos(ang) * len, y2 = sy + Math.sin(ang) * len, nx = -Math.sin(ang) * a.r, ny = Math.cos(ang) * a.r;
            g.beginPath(); g.moveTo(sx + nx, sy + ny); g.lineTo(x2 + nx, y2 + ny); g.lineTo(x2 - nx, y2 - ny); g.lineTo(sx - nx, sy - ny); g.closePath(); g.strokePath();
            g.fillStyle(c, 0.12 + t01 * 0.25);
            const fx2 = sx + Math.cos(ang) * len * t01, fy2 = sy + Math.sin(ang) * len * t01;
            g.beginPath(); g.moveTo(sx + nx, sy + ny); g.lineTo(fx2 + nx, fy2 + ny); g.lineTo(fx2 - nx, fy2 - ny); g.lineTo(sx - nx, sy - ny); g.closePath(); g.fillPath();
          } else if (a.shape === 2) {
            const ang = a.a + this.rot, half = a.b / 2;
            g.beginPath(); g.moveTo(sx, sy); g.arc(sx, sy, a.r, ang - half, ang + half); g.closePath(); g.strokePath();
            g.fillStyle(c, 0.1 + t01 * 0.25); g.beginPath(); g.moveTo(sx, sy); g.arc(sx, sy, a.r * t01, ang - half, ang + half); g.closePath(); g.fillPath();
          } else {
            g.strokeCircle(sx, sy, a.r);
            g.fillStyle(c, 0.1 + t01 * 0.3); g.fillCircle(sx, sy, a.r * t01);
          }
          break;
        }
        case 'tornado': {
          for (let k = 0; k < 3; k++) {
            const rr = a.r * (0.4 + k * 0.3), sp = this.t * (8 - k * 2);
            this.arcLine(gf, sx, sy - 4 - k * 6, rr, sp, 2.4, col, 2, 0.6);
            this.arcLine(gf, sx, sy - 4 - k * 6, rr, sp + Math.PI, 2.4, 0xffffff, 1, 0.5);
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
          if (Math.random() < 0.5) { const an = Math.random() * TAU, rr = Math.random() * a.r; this.jag(gf, sx + Math.cos(an) * rr, sy + Math.sin(an) * rr - 30, sx + Math.cos(an) * rr, sy + Math.sin(an) * rr, col, 1, 4); }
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
    this.drawCasts(g, gf);
    void dt;
  }

  /** Running abilities: fields, traps, whirls, channelled beams and summons (minimal look, phase 2) */
  private drawCasts(g: Phaser.GameObjects.Graphics, gf: Phaser.GameObjects.Graphics): void {
    const w = this.w, v = this.view;
    for (const c of w.casts) {
      if (!c.alive || !c.started) continue;
      const sx = v.vx(c.x, c.y), sy = v.vy(c.x, c.y), col = c.team === 1 ? P.cyan : P.red;
      if (c.kind === AK.field) {
        const t01 = c.dur > 0 ? clamp(c.t / c.dur, 0, 1) : 0;
        g.fillStyle(col, 0.1 + 0.05 * Math.sin(this.t * 8)); g.fillCircle(sx, sy, c.radius);
        g.lineStyle(1.5, col, 0.7 * (1 - t01 * 0.5)); g.strokeCircle(sx, sy, c.radius);
      } else if (c.kind === AK.trap) {
        const on = Math.floor(this.t * (c.armed ? 6 : 2)) % 2 === 0;
        g.fillStyle(on ? col : P.graph3, 1); g.fillCircle(sx, sy, 3);
        g.lineStyle(1, col, 0.35); g.strokeCircle(sx, sy, c.radius * 0.6);
      } else if (c.kind === AK.whirl) {
        this.arcLine(gf, sx, sy - 6, c.radius, this.t * 14, 2.2, col, 2, 0.8);
        this.arcLine(gf, sx, sy - 6, c.radius * 0.7, this.t * 14 + Math.PI, 2.2, 0xffffff, 1, 0.6);
      } else if (c.kind === AK.beam && c.dur > 0) {
        const ang = c.ang + this.rot, x2 = sx + Math.cos(ang) * c.range, y2 = sy + Math.sin(ang) * c.range;
        gf.lineStyle(Math.max(3, c.radius), col, 0.5); gf.lineBetween(sx, sy - 10, x2, y2 - 10);
        gf.lineStyle(1.5, 0xffffff, 0.9); gf.lineBetween(sx, sy - 10, x2, y2 - 10);
      }
    }
    for (const m of w.summons) {
      if (!m.alive) continue;
      const sx = v.vx(m.x, m.y), sy = v.vy(m.x, m.y) - 16, col = m.team === 1 ? P.cyan : P.red;
      g.fillStyle(col, 1); g.beginPath(); g.moveTo(sx, sy - 4); g.lineTo(sx + 4, sy); g.lineTo(sx, sy + 4); g.lineTo(sx - 4, sy); g.closePath(); g.fillPath();
    }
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
    const sc = 0.5;
    const tw = Math.ceil(W * sc), th = Math.ceil(H * sc);
    if (tex.width !== tw || tex.height !== th) tex.setSize(tw, th);
    const look = lookOf(lv.theme);
    const amb = look.amb;
    tex.clear().fill(amb, 1);
    const gt = this.glowTex, gi = this.glowImg;
    if (gt && (gt.width !== tw || gt.height !== th)) gt.setSize(tw, th);
    gt?.clear();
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
    for (const q of w.projs) if (q.alive) stamp(q.x, q.y, 26, q.team === 0 ? foe(q.color) : q.color || P.cyan, 0.7);
    // Spielerfigur immer ein wenig sichtbar
    stamp(w.player.x, w.player.y, 56, 0x9fb4e0, 0.75);
    tex.render();
    img.setPosition(0, 0).setDisplaySize(W, H).setVisible(true);
    if (gt && gi) { gt.render(); gi.setPosition(0, 0).setDisplaySize(W, H).setVisible(true); }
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
    this.parts.clear(); this.debris.clear();
    if (this.lightTex) this.sc.textures.remove('lightmap');
    if (this.glowTex) this.sc.textures.remove('glowmap');
    for (const f of this.fog) f.destroy();
    this.arrow?.destroy();
  }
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

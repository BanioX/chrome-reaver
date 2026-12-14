/**
 * Alle Sprite-Stack-Modelle (Requisiten der Fabrik, Wände, Maschinen, Boss) und Figuren.
 * Jedes Modell ist eine Funktion, die ein Voxel-Gitter baut. build-art rendert daraus die Drehwinkel.
 */
import { Vox, col, glow, hash3, mix } from './voxel';
import { P } from './palette';
import { humanRig, NULL_STYLE, type HumanStyle } from './humanoid';
import type { Rig } from './voxel';

const C = col, G = glow;

export interface StackModel {
  build: () => Vox;
  /** Anzahl Drehwinkel im Atlas: 16 für Statisches (Rest dreht die Kamera), 32 für Bewegliches */
  angles: 16 | 32;
  outline?: boolean;
  /** Schatten-Radius am Boden (px) */
  shadow?: number;
}

function crate(c: number): Vox {
  const v = new Vox(12, 12, 10);
  v.box(0, 0, 0, 11, 11, 9, (x, y, z) => C((x === 0 || x === 11 || y === 0 || y === 11) && (z === 0 || z === 9 || x % 11 === 0 && y % 11 === 0) ? mix(c, P.ink, 0.35) : z === 9 ? mix(c, P.white, 0.1) : c));
  v.box(4, 11, 3, 7, 11, 6, G(P.yellow));
  return v;
}
function lamp(c: number): Vox {
  const v = new Vox(14, 5, 34);
  v.box(1, 1, 0, 3, 3, 1, C(P.graph2));
  v.box(2, 2, 0, 2, 2, 31, C(P.graph3));
  v.box(2, 2, 31, 11, 2, 32, C(P.graph3));
  v.box(9, 1, 30, 12, 3, 30, G(c));
  return v;
}
function barrier(): Vox {
  const v = new Vox(16, 5, 7);
  v.box(0, 1, 0, 15, 3, 6, (x, _y, z) => C(z >= 4 ? ((x >> 1) % 2 ? P.yellow : P.graph1) : P.concreteL));
  return v;
}
function pipeStack(): Vox {
  const v = new Vox(20, 10, 16);
  for (let i = 0; i < 3; i++) v.cyl(4 + i * 6, 5, 2.6, 0, 14, C(i % 2 ? P.graph3 : P.rust));
  v.box(0, 0, 14, 19, 9, 15, C(P.graph2));
  return v;
}
function tank(): Vox {
  const v = new Vox(20, 20, 22);
  v.cyl(10, 10, 9, 0, 18, (x, y, z) => C(z % 6 === 0 ? P.graph4 : hash3(x, y, z) < 0.1 ? P.rust : P.graph3));
  v.cyl(10, 10, 6, 19, 21, C(P.steel));
  return v;
}
function container(c: number): Vox {
  const v = new Vox(32, 13, 13);
  v.box(0, 0, 0, 31, 12, 12, (x, _y, z) => C(x % 3 === 0 || z === 12 ? mix(c, P.ink, 0.3) : c));
  return v;
}
function serverRack(): Vox {
  const v = new Vox(10, 16, 20);
  v.box(0, 0, 0, 9, 15, 19, (x, y, z) => (x === 9 && z % 2 === 1 && z < 18 ? (hash3(y, z, 2) < 0.4 ? G(hash3(y, z, 3) < 0.5 ? P.green : P.cyan) : C(P.graph0)) : C(z === 19 ? P.graph3 : P.graph1)));
  return v;
}
function terminal(c: number): Vox {
  const v = new Vox(8, 8, 14);
  v.box(1, 1, 0, 6, 6, 9, C(P.graph2));
  v.box(0, 0, 10, 7, 7, 13, (x, _y, z) => (x === 7 && z > 10 ? G(c) : C(P.graph3)));
  return v;
}
function wallTile(c: number, h: number): Vox {
  const v = new Vox(16, 16, h);
  v.box(0, 0, 0, 15, 15, h - 1, (x, y, z) => (z === h - 1 ? C(mix(c, P.white, 0.15)) : z === 2 && (x === 0 || y === 0 || x === 15 || y === 15) ? G(P.cyanD) : (x + z) % 8 === 0 || (y + z) % 8 === 0 ? C(mix(c, P.ink, 0.2)) : C(c)));
  return v;
}
function doorTile(): Vox {
  const v = new Vox(16, 16, 22);
  v.box(0, 3, 0, 15, 12, 21, (x, _y, z) => (z === 21 ? C(P.graph3) : x === 0 || x === 15 ? C(P.graph3) : z === 10 ? G(P.red) : C(mix(P.graph2, P.night2, (x % 3) / 3))));
  return v;
}
function lowWall(): Vox {
  const v = new Vox(16, 16, 9);
  v.box(1, 1, 0, 14, 14, 8, (x, y, z) => C(z === 8 ? P.steel : (x + y) % 5 === 0 ? P.graph3 : P.concreteL));
  return v;
}
function pillar(): Vox {
  const v = new Vox(12, 12, 44);
  v.box(2, 2, 0, 9, 9, 40, (x, _y, z) => C(z % 10 === 0 ? P.concreteL : x === 2 ? P.concrete : mix(P.concrete, P.concreteL, 0.4)));
  v.box(0, 0, 40, 11, 11, 43, C(P.graph3));
  return v;
}
function droneSwarm(): Vox {
  const v = new Vox(9, 9, 4);
  v.box(3, 3, 1, 5, 5, 2, C(P.graph2));
  v.set(5, 4, 2, G(P.hostile)); v.set(5, 4, 1, G(P.hostile));
  for (const [x, y] of [[1, 1], [7, 1], [1, 7], [7, 7]]) { v.box(x - 1, y, 2, x + 1, y, 2, C(P.graph4)); v.box(x, y - 1, 2, x, y + 1, 2, C(P.graph4)); }
  v.line(2, 2, 1, 6, 6, 1, C(P.graph3)); v.line(6, 2, 1, 2, 6, 1, C(P.graph3));
  return v;
}
function droneSniper(): Vox {
  const v = new Vox(16, 11, 6);
  v.box(4, 3, 1, 10, 7, 4, (_x, _y, z) => C(z === 4 ? P.graph4 : P.graph2));
  v.box(11, 4, 2, 15, 6, 3, C(P.graph1)); v.set(15, 5, 2, G(P.red)); v.set(15, 5, 3, G(P.red));
  for (const [x, y] of [[3, 1], [3, 9], [11, 1], [11, 9]]) v.box(x - 2, y, 4, x + 2, y, 4, C(P.graph4));
  v.set(7, 5, 5, G(P.hostile));
  return v;
}
function bomber(): Vox {
  const v = new Vox(12, 12, 12);
  v.ell(6, 6, 5.5, 5, 5, 5, (x, y, z) => C((x + y + z) % 4 === 0 ? P.graph4 : P.graph2));
  v.box(4, 5, 9, 7, 6, 10, G(P.orange)); v.line(6, 6, 10, 6, 6, 11, C(P.graph4)); v.set(6, 6, 11, G(P.yellow));
  v.box(10, 4, 4, 11, 7, 6, G(P.hostile));
  return v;
}
function mech(): Vox {
  const v = new Vox(30, 28, 30);
  // Beine
  for (const y of [3, 22]) { v.box(10, y, 0, 15, y + 3, 4, C(P.graph1)); v.box(11, y, 5, 14, y + 3, 13, C(P.graph2)); v.box(9, y - 1, 0, 17, y + 4, 1, C(P.graph3)); }
  // Rumpf
  v.box(5, 4, 14, 24, 23, 25, (x, _y, z) => C(z === 25 ? P.graph4 : x === 24 ? P.graph3 : z === 18 ? P.yellow : P.graph2));
  v.box(25, 9, 17, 27, 18, 22, C(P.graph1)); v.box(26, 11, 19, 26, 16, 20, G(P.hostile)); // Cockpit-Auge
  // Kanonen
  for (const y of [1, 25]) { v.box(10, y, 18, 29, y + 2, 21, C(P.graph1)); v.box(28, y, 19, 29, y + 2, 20, G(P.orange)); }
  v.box(6, 8, 26, 12, 19, 28, C(P.graph3)); v.set(9, 14, 29, G(P.red));
  return v;
}
function relay(): Vox {
  const v = new Vox(14, 14, 40);
  v.box(5, 5, 0, 8, 8, 3, C(P.graph2));
  v.line(6, 6, 3, 6, 6, 36, C(P.graph4)); v.line(7, 7, 3, 7, 7, 36, C(P.graph3));
  for (let z = 8; z < 36; z += 7) { v.box(3, 6, z, 10, 7, z, C(P.graph4)); v.set(3, 6, z, G(P.hostile)); v.set(10, 7, z, G(P.hostile)); }
  v.ell(7, 7, 37, 2.5, 2.5, 2.5, G(P.hostile));
  return v;
}
function bossExec(): Vox {
  const v = new Vox(40, 36, 40);
  for (const y of [6, 26]) { v.box(14, y, 0, 22, y + 4, 14, C(P.graph1)); v.box(12, y - 1, 0, 24, y + 5, 2, C(P.steel)); }
  v.box(8, 6, 15, 30, 29, 32, (x, _y, z) => C(z % 6 === 0 ? P.yellow : x === 30 ? P.white : mix(P.white, P.steel, 0.6)));
  v.box(30, 13, 24, 33, 22, 29, G(P.cyan)); v.box(4, 0, 22, 30, 4, 26, C(P.graph2)); v.box(4, 31, 22, 30, 35, 26, C(P.graph2));
  v.box(34, 0, 23, 39, 3, 25, G(P.yellow)); v.box(34, 32, 23, 39, 35, 25, G(P.yellow));
  v.box(13, 12, 33, 25, 23, 38, C(P.steel)); v.set(19, 17, 39, G(P.yellow));
  return v;
}
export const STACKS: Record<string, StackModel> = {
  // Deckung und Requisiten
  crate: { build: () => crate(P.graph3), angles: 16, outline: true, shadow: 6 },
  crate_y: { build: () => crate(P.yellowD), angles: 16, outline: true, shadow: 6 },
  lamp: { build: () => lamp(P.cyan), angles: 16, outline: true },
  barrier: { build: barrier, angles: 16, outline: true },
  pipes: { build: pipeStack, angles: 16, outline: true },
  tank: { build: tank, angles: 16, outline: true },
  container_r: { build: () => container(P.redD), angles: 16, outline: true },
  container_b: { build: () => container(P.night3), angles: 16, outline: true },
  rack: { build: serverRack, angles: 16, outline: true },
  terminal: { build: () => terminal(P.cyan), angles: 16, outline: true },
  wall: { build: () => wallTile(P.graph2, 26), angles: 16 },
  wall_b: { build: () => wallTile(P.night2, 26), angles: 16 },
  door: { build: doorTile, angles: 16 },
  low: { build: lowWall, angles: 16, outline: true },
  pillar: { build: pillar, angles: 16, outline: true },
  // Maschinen
  drone: { build: droneSwarm, angles: 32, outline: true, shadow: 3 },
  sniper: { build: droneSniper, angles: 32, outline: true, shadow: 4 },
  bomber: { build: bomber, angles: 32, outline: true, shadow: 5 },
  mech: { build: mech, angles: 32, outline: true, shadow: 13 },
  pylon: { build: relay, angles: 16, outline: true, shadow: 6 },
  // Boss
  boss_warden: { build: bossExec, angles: 32, outline: true, shadow: 18 },
};

// ------------------------------------------------------------------------------------- Figuren
const droidStyle = (o: Partial<HumanStyle>): HumanStyle => ({
  body: P.graph2, bodyD: P.graph1, bodyL: P.graph3, dark: P.graph1, darkL: P.graph3, helm: P.graph2, helmL: P.graph4,
  visor: P.hostile, seam: P.hostile, accent: P.hostile, head: 'dome', ...o,
});
export interface FigureModel { rig: () => Rig; anims: 'hero' | 'enemy'; }
export const FIGURES: Record<string, FigureModel> = {
  hero: { rig: () => humanRig(NULL_STYLE), anims: 'hero' },
  slasher: { rig: () => humanRig(droidStyle({ body: mix(P.white, P.steel, 0.5), bodyD: P.steel, bodyL: P.white, helm: P.white, helmL: P.steel, head: 'horn', bulk: 1 })), anims: 'enemy' },
  gunner: { rig: () => humanRig(droidStyle({ body: P.night3, bodyD: P.night2, bodyL: P.night4, helm: P.graph3, head: 'mono', seam: P.yellow, bulk: 1 })), anims: 'enemy' },
  shieldguard: { rig: () => humanRig(droidStyle({ body: P.graph3, bodyD: P.graph2, bodyL: P.graph4, head: 'mono', bulk: 2, accent: P.cyan })), anims: 'enemy' },
};

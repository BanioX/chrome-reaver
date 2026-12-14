/**
 * Alle Sprite-Stack-Modelle (Deckung der Fabrikhalle, Wände, Einheiten von KILN, Boss) und Figuren.
 * Jedes Modell ist eine Funktion, die ein Voxel-Gitter baut. build-art rendert daraus die Drehwinkel.
 * Farbrollen: Einheiten von KILN leuchten ofen-orange, Kühlmittel-Cyan gehört Null (siehe docs/ART_SPEC.md).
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

/** Warnstreifen: schräge Bänder Ocker/Russ, Breite w Voxel */
const stripe = (w = 2) => (x: number, y: number, z: number): number => C(Math.floor((x + y + z) / w) % 2 ? P.hazard : P.soot);
/** Stahl mit leichtem Russ-Rauschen */
const sooty = (c: number, seed = 0) => (x: number, y: number, z: number): number => C(hash3(x, y, z, seed) < 0.12 ? mix(c, P.soot, 0.45) : c);

// ------------------------------------------------------------------------------------- Deckung
/** Stahlkiste: dunkler Rahmen, hellere Deckplatte, Nieten; hz = mit Warnband und Statuslampe */
function crate(hz: boolean): Vox {
  const v = new Vox(12, 12, 10);
  const base = hz ? P.graph3 : P.graph2;
  v.box(0, 0, 0, 11, 11, 9, (x, y, z) => {
    const edge = (x === 0 || x === 11) && (y === 0 || y === 11);
    const rim = z === 0 || z === 9 || edge;
    if (rim) return C(mix(base, P.ink, 0.4));
    if (z === 9) return C(mix(base, P.white, 0.12));
    if (hz && z >= 3 && z <= 5) return stripe(2)(x, y, z);
    if ((x === 0 || x === 11 || y === 0 || y === 11) && z === 7 && (x + y) % 4 === 1) return C(P.steel); // Nieten
    return sooty(base, 3)(x, y, z);
  });
  v.box(2, 2, 9, 9, 9, 9, (x, y) => C((x + y) % 2 ? mix(base, P.white, 0.18) : mix(base, P.white, 0.1)));
  if (hz) v.set(11, 6, 7, G(P.hostile));
  return v;
}
/** Betonsperre mit Warnstreifen oben */
function barrier(): Vox {
  const v = new Vox(16, 5, 7);
  v.box(0, 1, 0, 15, 3, 4, sooty(P.concreteL, 5));
  v.box(0, 0, 0, 15, 4, 1, C(P.concrete));
  v.box(0, 1, 5, 15, 3, 6, stripe(2));
  return v;
}
/** Rohrstutzen: drei Rohre mit Flanschen aus einer Bodenplatte, ein Handrad */
function pipeStubs(): Vox {
  const v = new Vox(20, 10, 16);
  v.box(0, 0, 0, 19, 9, 1, C(P.graph1));
  for (let i = 0; i < 3; i++) {
    const h = [14, 10, 12][i], c = i === 1 ? P.rust : P.graph3;
    v.cyl(4 + i * 6, 5, 2.6, 2, h, sooty(c, 7 + i));
    v.cyl(4 + i * 6, 5, 3.1, h - 1, h, C(P.steel)); // Flansch
    v.cyl(4 + i * 6, 5, 1.4, h, h, C(P.ink)); // offenes Rohr
  }
  v.box(10, 0, 7, 10, 0, 11, C(P.graph4)); v.line(8, 0, 9, 12, 0, 9, C(P.hostileD)); v.line(10, 0, 7, 10, 0, 11, C(P.hostileD)); // Handrad
  return v;
}
/** Kühlmitteltank: Stahlbänder, schmales Schauglas mit Kühlmittel, Deckel mit Ventil */
function coolantTank(): Vox {
  const v = new Vox(20, 20, 22);
  v.cyl(10, 10, 9, 0, 18, (x, y, z) => {
    if (z % 6 === 1) return C(P.graph4);
    const ang = Math.atan2(y - 10, x - 10);
    if (Math.abs(ang) < 0.22 && z >= 3 && z <= 15) return z >= 6 ? G(P.cyanD) : C(P.graph0); // Schauglas, Pegel
    return sooty(P.graph3, 11)(x, y, z);
  });
  v.cyl(10, 10, 6, 19, 20, C(P.steel));
  v.cyl(10, 10, 2, 21, 21, C(P.graph2));
  v.box(17, 9, 2, 19, 11, 4, C(P.graph2)); // Auslass
  return v;
}
/** Förderband-Stück: Rahmen, Rollen, Band, ein Schrottklumpen darauf */
function conveyor(): Vox {
  const v = new Vox(16, 14, 11);
  for (const x of [1, 14]) for (const y of [1, 12]) v.box(x, y, 0, x, y, 6, C(P.graph2));
  v.box(0, 1, 6, 15, 12, 7, (x, y) => (y === 1 || y === 12 ? C(P.hazard) : x % 3 === 0 ? C(P.graph3) : C(P.graph0)));
  v.box(0, 2, 8, 15, 11, 8, (x) => C(x % 4 === 0 ? P.graph2 : P.graph1));
  v.ell(8, 7, 10, 3, 2.6, 2, (x, y, z) => C(hash3(x, y, z, 21) < 0.3 ? P.rust : hash3(x, y, z, 22) < 0.5 ? P.steel : P.graph4));
  return v;
}
/** Presse / Schmelzblock (2 Kacheln): schwerer Block mit glühendem Schlitz (flüssiges Metall) */
function press(): Vox {
  const v = new Vox(32, 13, 18);
  v.box(0, 0, 0, 31, 12, 13, (x, y, z) => (z === 13 ? C(P.graph3) : x % 8 === 0 ? C(P.graph1) : sooty(P.graph2, 31)(x, y, z)));
  v.box(4, 12, 4, 27, 12, 6, (x) => (x % 3 === 0 ? C(P.slag) : G(x % 5 === 0 ? P.molten : P.hostile)));
  v.box(4, 0, 4, 27, 0, 6, (x) => (x % 3 === 0 ? C(P.slag) : G(P.orange)));
  v.box(0, 0, 9, 31, 0, 10, stripe(2)); v.box(0, 12, 9, 31, 12, 10, stripe(2));
  for (const x of [6, 25]) { v.box(x - 2, 4, 14, x + 2, 8, 17, C(P.steel)); v.box(x - 1, 5, 14, x + 1, 7, 17, C(P.graph4)); } // Hydraulik
  return v;
}
/** Schrottbehälter (2 Kacheln): offene Mulde, gefüllt mit Teilen */
function scrapBin(): Vox {
  const v = new Vox(32, 13, 12);
  v.shell(0, 0, 0, 31, 12, 9, (x, y, z) => (z >= 8 ? C(P.graph3) : x % 6 === 0 ? C(P.graph1) : sooty(P.primer, 41)(x, y, z)));
  v.box(0, 0, 0, 31, 12, 0, C(P.graph1));
  for (let x = 1; x < 31; x++) for (let y = 1; y < 12; y++) {
    const top = 6 + Math.floor(hash3(x >> 1, y >> 1, 0, 42) * 5);
    for (let z = 1; z <= top; z++) {
      const r = hash3(x, y, z, 43);
      v.set(x, y, z, C(r < 0.15 ? P.chromeD : r < 0.3 ? P.rust : r < 0.6 ? P.graph3 : P.graph2));
    }
  }
  v.box(0, 0, 9, 31, 0, 9, stripe(3));
  return v;
}
/** Steuerpult von KILN: Pult mit orangem Schirm */
function kilnConsole(): Vox {
  const v = new Vox(8, 8, 14);
  v.box(1, 1, 0, 6, 6, 9, sooty(P.graph2, 51));
  v.box(0, 0, 10, 7, 7, 13, (x, y, z) => (x === 7 && z > 10 && y > 0 && y < 7 ? (z === 12 && y % 2 ? C(P.hostileD) : G(P.hostile)) : C(P.graph3)));
  v.box(1, 1, 3, 1, 6, 4, stripe(1));
  return v;
}
/** Wandstück: Stahlplatten mit Rippen, Russ unten; vent = mit Lüftungsgitter und Ofenglut dahinter */
function wallTile(vent: boolean, h: number): Vox {
  const v = new Vox(16, 16, h);
  v.box(0, 0, 0, 15, 15, h - 1, (x, y, z) => {
    if (z === h - 1) return C(mix(P.graph3, P.white, 0.08));
    if (z === h - 2) return C(P.graph1);
    if (vent && z >= 6 && z <= 14 && (x === 0 || x === 15 || y === 0 || y === 15) && (x + y) % 16 > 3 && (x + y) % 16 < 12) return z % 2 ? C(P.ink) : (z === 9 ? G(P.hostileD) : C(P.graph1));
    if (z <= 2) return C(z === 2 ? P.hazardD : mix(P.graph1, P.soot, 0.5));
    if ((x % 8 === 0 || y % 8 === 0)) return C(P.graph1); // Rippen
    if (z % 9 === 0) return C(P.graph3); // Plattenfugen
    return sooty(P.graph2, 61)(x, y, z);
  });
  return v;
}
/** Schott: schweres Tor mit Warnkanten und Statuslampe */
function doorTile(): Vox {
  const v = new Vox(16, 16, 22);
  v.box(0, 3, 0, 15, 12, 21, (x, y, z) => (z === 21 ? C(P.graph3) : x === 0 || x === 15 ? stripe(2)(x, y, z) : z === 16 ? G(P.hostile) : C(mix(P.graph2, P.graph3, (x % 3) / 3))));
  return v;
}
/** Niedrige Wand mit Warnkante */
function lowWall(): Vox {
  const v = new Vox(16, 16, 9);
  v.box(1, 1, 0, 14, 14, 8, (x, y, z) => (z === 8 ? stripe(2)(x, y, z) : (x + y) % 5 === 0 ? C(P.graph3) : sooty(P.graph2, 71)(x, y, z)));
  return v;
}
/** Stahlträger-Säule: Doppel-T-Profil mit Nieten, Warnband unten */
function pillar(): Vox {
  const v = new Vox(12, 12, 44);
  v.box(2, 2, 0, 9, 9, 40, (x, y, z) => {
    const web = x >= 5 && x <= 6, flange = y <= 3 || y >= 8;
    if (!web && !flange) return -1;
    if (z <= 5) return stripe(2)(x, y, z);
    if (flange && z % 8 === 0 && (x === 3 || x === 8)) return C(P.steel);
    return C(flange ? (y === 2 || y === 9 ? P.graph3 : P.graph2) : P.graph1);
  });
  v.box(0, 0, 40, 11, 11, 43, C(P.graph3));
  v.box(0, 0, 0, 11, 11, 1, C(P.graph1));
  return v;
}

// ------------------------------------------------------------------------------------- Einheiten von KILN
/** Schwarmdrohne: vier Rotoren, Körper mit Warnstreifen, ein orangefarbenes Auge */
function droneSwarm(): Vox {
  const v = new Vox(9, 9, 4);
  v.box(3, 3, 1, 5, 5, 2, (x, y, z) => (z === 2 ? stripe(1)(x, y, z) : C(P.graph2)));
  v.set(5, 4, 2, G(P.hostile)); v.set(5, 4, 1, G(P.red));
  for (const [x, y] of [[1, 1], [7, 1], [1, 7], [7, 7]]) { v.box(x - 1, y, 2, x + 1, y, 2, C(P.graph4)); v.box(x, y - 1, 2, x, y + 1, 2, C(P.graph4)); }
  v.line(2, 2, 1, 6, 6, 1, C(P.graph3)); v.line(6, 2, 1, 2, 6, 1, C(P.graph3));
  return v;
}
/** Scharfschützen-Drohne: langer Lauf, glühende Linse */
function droneSniper(): Vox {
  const v = new Vox(16, 11, 6);
  v.box(4, 3, 1, 10, 7, 4, (x, y, z) => (z === 4 ? (x === 7 ? stripe(1)(x, y, z) : C(P.graph4)) : C(P.graph2)));
  v.box(11, 4, 2, 15, 6, 3, C(P.graph1)); v.set(15, 5, 2, G(P.red)); v.set(15, 5, 3, G(P.hostile));
  for (const [x, y] of [[3, 1], [3, 9], [11, 1], [11, 9]]) v.box(x - 2, y, 4, x + 2, y, 4, C(P.graph4));
  v.set(10, 5, 4, G(P.hostile));
  return v;
}
/** Bomber: Kugel mit Warnbändern, glühender Schmelzkern sichtbar durch Schlitze */
function bomber(): Vox {
  const v = new Vox(12, 12, 12);
  v.ell(6, 6, 5.5, 5, 5, 5, (x, y, z) => (z === 5 || z === 6 ? (hash3(x, y, 0, 81) < 0.5 ? G(P.hostile) : C(P.slag)) : z === 8 ? stripe(1)(x, y, z) : C((x + y) % 5 === 0 ? P.graph4 : P.graph2)));
  v.line(6, 6, 10, 6, 6, 11, C(P.graph4)); v.set(6, 6, 11, G(P.molten));
  return v;
}
/** Läufer: zweibeiniger Fabrikläufer, Rumpf mit Warnstreifen, Cockpit-Auge, zwei Mündungen */
function mech(): Vox {
  const v = new Vox(30, 28, 30);
  for (const y of [3, 22]) { v.box(10, y, 0, 15, y + 3, 4, C(P.graph1)); v.box(11, y, 5, 14, y + 3, 13, C(P.graph2)); v.box(9, y - 1, 0, 17, y + 4, 1, C(P.graph3)); v.box(11, y, 8, 14, y + 3, 8, C(P.graph0)); }
  v.box(5, 4, 14, 24, 23, 25, (x, y, z) => (z === 25 ? C(P.graph4) : z === 18 || z === 19 ? stripe(2)(x, y, z) : x === 24 ? C(P.graph3) : sooty(P.graph2, 91)(x, y, z)));
  v.box(25, 9, 17, 27, 18, 22, C(P.graph1)); v.box(26, 11, 19, 26, 16, 20, G(P.hostile)); v.box(27, 12, 19, 27, 15, 20, G(P.red));
  for (const y of [1, 25]) { v.box(10, y, 18, 29, y + 2, 21, C(P.graph1)); v.box(28, y, 19, 29, y + 2, 20, G(P.orange)); }
  v.box(6, 8, 26, 12, 19, 28, C(P.graph3)); v.set(9, 14, 29, G(P.hostile));
  return v;
}
/** Relais: Antennenmast mit glühenden Knoten */
function relay(): Vox {
  const v = new Vox(14, 14, 40);
  v.box(4, 4, 0, 9, 9, 3, stripe(2));
  v.line(6, 6, 3, 6, 6, 36, C(P.graph4)); v.line(7, 7, 3, 7, 7, 36, C(P.graph3));
  for (let z = 8; z < 36; z += 7) { v.box(3, 6, z, 10, 7, z, C(P.graph4)); v.set(3, 6, z, G(P.hostile)); v.set(10, 7, z, G(P.hostile)); }
  v.ell(7, 7, 37, 2.5, 2.5, 2.5, (_x, _y, z) => (z >= 38 ? G(P.molten) : G(P.hostile)));
  return v;
}
/** Torwächter: schwerer Wachblock, Chromfront, Ofenkern, glühendes Sehschlitz-Band, Schulterkanonen */
function bossWarden(): Vox {
  const v = new Vox(40, 36, 40);
  for (const y of [6, 26]) { v.box(14, y, 0, 22, y + 4, 14, C(P.graph1)); v.box(12, y - 1, 0, 24, y + 5, 2, C(P.steel)); v.box(14, y, 7, 22, y + 4, 8, stripe(2)); }
  v.box(8, 6, 15, 30, 29, 32, (x, y, z) => (z % 6 === 0 ? stripe(2)(x, y, z) : x === 30 ? C(P.chrome) : x >= 27 ? C(P.chromeD) : sooty(P.graph2, 101)(x, y, z)));
  v.box(30, 12, 18, 31, 23, 22, (_x, y) => (y % 3 === 0 ? C(P.slag) : G(P.hostile))); // Ofenkern
  v.box(30, 13, 26, 33, 22, 29, C(P.graph1)); v.box(33, 14, 27, 33, 21, 28, G(P.red)); // Sehschlitz
  v.box(4, 0, 22, 30, 4, 26, C(P.graph2)); v.box(4, 31, 22, 30, 35, 26, C(P.graph2));
  v.box(34, 0, 23, 39, 3, 25, G(P.orange)); v.box(34, 32, 23, 39, 35, 25, G(P.orange));
  v.box(13, 12, 33, 25, 23, 38, C(P.graph3)); v.box(13, 12, 38, 25, 23, 38, C(P.chromeD)); v.set(19, 17, 39, G(P.hostile));
  return v;
}

export const STACKS: Record<string, StackModel> = {
  // Deckung
  crate: { build: () => crate(false), angles: 16, outline: true, shadow: 6 },
  crate_hz: { build: () => crate(true), angles: 16, outline: true, shadow: 6 },
  barrier: { build: barrier, angles: 16, outline: true },
  pipes: { build: pipeStubs, angles: 16, outline: true },
  coolant: { build: coolantTank, angles: 16, outline: true },
  conveyor: { build: conveyor, angles: 16, outline: true },
  press: { build: press, angles: 16, outline: true },
  scrapbin: { build: scrapBin, angles: 16, outline: true },
  console: { build: kilnConsole, angles: 16, outline: true },
  // Halle
  wall: { build: () => wallTile(false, 26), angles: 16 },
  wall_vent: { build: () => wallTile(true, 26), angles: 16 },
  door: { build: doorTile, angles: 16 },
  low: { build: lowWall, angles: 16, outline: true },
  pillar: { build: pillar, angles: 16, outline: true },
  // Einheiten von KILN
  drone: { build: droneSwarm, angles: 32, outline: true, shadow: 3 },
  sniper: { build: droneSniper, angles: 32, outline: true, shadow: 4 },
  bomber: { build: bomber, angles: 32, outline: true, shadow: 5 },
  mech: { build: mech, angles: 32, outline: true, shadow: 13 },
  pylon: { build: relay, angles: 16, outline: true, shadow: 6 },
  // Boss
  boss_warden: { build: bossWarden, angles: 32, outline: true, shadow: 18 },
};

// ------------------------------------------------------------------------------------- Figuren
/** Android-Einheit von KILN: dunkler Stahl, Warnstreifen, orangefarbenes Visier */
const kilnStyle = (o: Partial<HumanStyle>): HumanStyle => ({
  body: P.graph2, bodyD: P.graph1, bodyL: P.graph3, dark: P.graph1, darkL: P.graph3, helm: P.graph2, helmL: P.graph4,
  visor: P.hostile, seam: P.hostileD, accent: P.hostile, head: 'dome', hazard: true, ...o,
});
export interface FigureModel { rig: () => Rig; anims: 'hero' | 'enemy'; }
export const FIGURES: Record<string, FigureModel> = {
  hero: { rig: () => humanRig(NULL_STYLE), anims: 'hero' },
  /** Schlitzer: schlanker Android aus Stahl mit Schneidkamm und offenen Gelenken */
  slasher: { rig: () => humanRig(kilnStyle({ body: P.graph4, bodyD: P.graph3, bodyL: P.steel, helm: P.graph4, helmL: P.steel, head: 'horn', joint: P.graph0 })), anims: 'enemy' },
  /** Schütze: Geschützmetall, Kameraauge */
  gunner: { rig: () => humanRig(kilnStyle({ body: P.graph3, bodyD: P.graph2, bodyL: P.steel, dark: P.graph2, darkL: P.graph4, helm: P.graph4, helmL: P.steel, head: 'mono', bulk: 1 })), anims: 'enemy' },
  /** Schildwache: massiger Cyborg mit synthetischer Haut, Nähten und verschraubtem Panzer */
  shieldguard: { rig: () => humanRig(kilnStyle({ body: P.graph4, bodyD: P.graph3, bodyL: P.steel, helm: P.graph4, helmL: P.steel, head: 'mono', bulk: 2, skin: true, hazard: false, scrap: P.rust })), anims: 'enemy' },
};

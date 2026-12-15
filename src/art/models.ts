/**
 * Sprite-Stack-Modelle, die das Spiel noch aus dem alten Atlas zeichnet (Kühlmitteltank, Übungsziel), und die
 * Ersatzfigur des Spielers. Gegner, Boss, Wände und Beute kommen aus dem Cast-Atlas (src/art/cast).
 * Jedes Modell ist eine Funktion, die ein Voxel-Gitter baut. build-art rendert daraus die Drehwinkel.
 * Farbrollen: Einheiten von KILN leuchten ofen-orange, Kühlmittel-Cyan gehört Null (siehe docs/ART_SPEC.md).
 */
import { Vox, col, glow, hash3, mix } from './voxel';
import { P } from './palette';
import { humanRig, NULL_STYLE } from './humanoid';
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
export const STACKS: Record<string, StackModel> = {
  // crate: fixture of the raster tests (tests/unit/art-raster.test.ts) and the look of the training dummy
  crate: { build: () => crate(false), angles: 16, outline: true, shadow: 6 },
  crate_hz: { build: () => crate(true), angles: 16, outline: true, shadow: 6 },
  // coolant tanks of the rooms (the cast atlas has no tank piece)
  coolant: { build: coolantTank, angles: 16, outline: true },
};

export interface FigureModel { rig: () => Rig; anims: 'hero' | 'enemy'; }
export const FIGURES: Record<string, FigureModel> = {
  // the player's fallback figure (until the body atlas is resident), afterimages and the hidden-player silhouette
  hero: { rig: () => humanRig(NULL_STYLE), anims: 'hero' },
};

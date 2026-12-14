/**
 * Humanoide Figuren (Spielerfigur, Androiden) als Voxel-Teile mit Gelenken, dazu alle Animationen als Posen.
 * Blick nach +x. Die rechte Hand hält die Nahkampfwaffe; die Klinge selbst ist Kühlmittel-Energie und wird zur Laufzeit gezeichnet,
 * deshalb liefert jede Pose die Lage von Hand und Klingenspitze.
 */
import { Vox, col, glow, mix, type Rig, type Pose, type V3 } from './voxel';
import { P } from './palette';

export interface HumanStyle {
  /** Körperplatten: Grundton, Schatten, Glanz */
  body: number; bodyD: number; bodyL: number;
  /** Unterbau: Hüfte, Gelenkkapseln, Füsse */
  dark: number; darkL: number;
  /** Kopf */
  helm: number; helmL: number;
  /** Visier, Nähte, Leuchtpunkte (visor und accent leuchten) */
  visor: number; seam: number; accent: number;
  /** Breite: 0 normal, negativ schlank, positiv massig */
  bulk?: number;
  /** Kopfform: skull (blanker Chromschädel mit Visierlinie), dome (Wachkopf), mono (Kameraauge), horn (Schneidkamm) */
  head?: 'skull' | 'dome' | 'mono' | 'horn';
  /** Fremde Platten (Schrottteile) in dieser Farbe; 0 = alles aus einem Guss */
  scrap?: number;
  /** Offene Gelenke: Farbe der Gelenkkapseln; 0 = verdeckt */
  joint?: number;
  /** Warnstreifen auf Schultern und Rücken (Fabrik-Einheiten von KILN) */
  hazard?: boolean;
  /** Cyborg: synthetische Haut mit Nähten an Armen und Gesicht, dazu verschraubtes Metall */
  skin?: boolean;
  /** Leuchtpunkte an Händen, Ellbogen, Fersen und Gürtel (Standard an); aus = nur Visier und Kern leuchten */
  glints?: boolean;
}

/**
 * Null: entlaufener Prototyp. Schlank, blanker Chromschädel mit einer Kühlmittel-Visierlinie, offene Gelenke,
 * Platten, die nicht zusammenpassen (aus Schrott zusammengesetzt). Platzhalter, bis Teile den Körper bilden.
 */
export const NULL_STYLE: HumanStyle = {
  body: P.chromeD, bodyD: P.graph3, bodyL: P.chrome, dark: P.graph1, darkL: P.graph3, helm: P.chromeD, helmL: P.chromeL,
  visor: P.cyan, seam: P.graph0, accent: P.cyan, head: 'skull', bulk: -1, scrap: P.primer, joint: P.graph0, glints: false,
};

export function humanRig(s: HumanStyle): Rig {
  const b = s.bulk ?? 0;
  const g = (c: number) => glow(c);
  const C = (c: number) => col(c);
  const scrap = s.scrap ?? 0, joint = s.joint ?? 0;
  /** Leuchtpunkt oder (ohne glints) nur dunkler Farbpunkt */
  const gl = (c: number) => (s.glints === false ? C(mix(c, P.ink, 0.45)) : g(c));
  /** Warnstreifen: schräge Bänder Ocker/Schwarz */
  const stripe = (x: number, y: number, z: number) => C(((x + y + z) >> 1) % 2 ? P.hazard : P.soot);

  // Becken: dunkler Unterbau, seitliche Hüftplatten
  const pw = 7 + b;
  const pelvis = new Vox(5, pw, 3).box(0, 0, 0, 4, pw - 1, 2, (_x, _y, z) => C(z === 2 ? s.darkL : s.dark));
  pelvis.box(1, 0, 1, 3, 0, 2, C(s.body)); pelvis.box(1, pw - 1, 1, 3, pw - 1, 2, C(scrap || s.body));
  pelvis.set(4, Math.floor(pw / 2), 1, gl(s.accent));
  // Beine: Schienbein-Platte, offenes Knie, Fuss; das rechte Bein trägt eine fremde Oberschenkelplatte
  const leg = (right: boolean) => {
    const v = new Vox(3, 3, 11);
    v.box(0, 0, 0, 2, 2, 1, C(s.darkL));
    v.box(2, 0, 0, 2, 2, 0, C(P.graph0));
    v.box(0, 0, 2, 2, 2, 5, (x, _y, z) => C(x === 2 ? (z === 5 ? s.bodyL : s.body) : s.bodyD)); // Schienbein
    if (joint) { v.box(1, 1, 6, 1, 1, 6, C(joint)); v.set(2, 1, 6, C(P.graph2)); v.box(0, 0, 6, 0, 2, 6, C(joint)); } // Knie offen
    else v.box(0, 0, 6, 2, 2, 6, C(s.dark));
    const thigh = right && scrap ? scrap : s.body;
    v.box(0, 0, 7, 2, 2, 10, (x, _y, z) => C(x === 2 && z >= 8 ? (right && scrap ? thigh : s.bodyL) : thigh));
    if (s.hazard && !right) v.box(2, 0, 9, 2, 2, 9, stripe);
    v.set(0, 1, 1, gl(s.accent)); // Düse an der Ferse
    return v;
  };
  // Oberkörper: Brustplatte, offene Wirbelsäule mit Kühlmittel-Leitung, Schulterkappen
  const tw = 8 + b;
  const torso = new Vox(5, tw, 8);
  const half = Math.floor(tw / 2);
  torso.box(0, 0, 0, 4, tw - 1, 7, (x, y, z) => {
    if (x === 0 && y === half && z >= 1 && z <= 6) return joint ? C(joint) : C(s.bodyD); // Rückgrat
    const plate = scrap && y >= half ? scrap : s.body;
    return C(z >= 6 ? (scrap && y >= half ? mixC(scrap, P.white, 0.15) : s.bodyL) : x === 0 ? s.bodyD : plate);
  });
  torso.box(4, 1, 3, 4, half - 1, 5, C(s.bodyL)); // linke Brustplatte (Chrom)
  if (scrap) torso.box(4, half + 1, 2, 4, tw - 2, 5, C(mixC(scrap, P.ink, 0.15))); // rechte: fremde Platte
  torso.box(4, half, 1, 4, half, 5, C(s.seam)); // Mittelnaht
  torso.set(4, half, 4, g(s.accent)); // Kern
  if (joint) torso.box(0, half, 2, 0, half, 5, (_x, _y, z) => (z % 2 ? gl(s.accent) : C(joint))); // Kühlmittel im Rückgrat
  torso.box(1, 0, 5, 4, 0, 7, C(s.bodyL)); torso.box(1, tw - 1, 5, 4, tw - 1, 7, C(scrap || s.bodyL)); // Schulterkappen
  if (s.hazard) { torso.box(1, 0, 6, 4, 0, 7, stripe); torso.box(1, tw - 1, 6, 4, tw - 1, 7, stripe); torso.box(0, 1, 3, 0, tw - 2, 4, stripe); }
  // Arme: Oberarm, offenes Ellbogengelenk, Unterarm, Hand; der linke ist Chrom, der rechte ein fremder Schrottarm
  const arm = (right: boolean) => {
    const v = new Vox(2, 2, 8);
    const plate = s.skin ? P.skin : right && scrap ? scrap : s.body;
    v.box(0, 0, 5, 1, 1, 7, (_x, y, z) => (s.skin && z === 6 && y === 0 ? C(P.stitch) : C(z === 7 ? s.bodyL : plate)));
    if (joint) { v.box(0, 0, 4, 1, 1, 4, C(joint)); v.set(1, right ? 1 : 0, 4, gl(s.accent)); } else v.box(0, 0, 4, 1, 1, 4, C(s.bodyD));
    v.box(0, 0, 2, 1, 1, 3, (x, _y, z) => C(s.skin ? (z === 3 && x === 1 ? P.stitch : P.skinD) : x === 1 && z === 3 ? s.bodyL : s.body));
    if (s.skin) v.set(1, 0, 2, C(P.graph4)); // Schraube in der Haut
    v.box(0, 0, 0, 1, 1, 1, C(s.dark));
    v.set(1, right ? 1 : 0, 1, gl(s.accent));
    return v;
  };
  // Kopf
  const head = new Vox(7, 9, 10);
  const kind = s.head ?? 'skull';
  if (kind === 'skull') {
    // blanker Schädel: Hinterkopf rund, Kiefer schmaler und dunkler, eine Visierlinie, Schädelnaht
    head.ell(3.2, 4.5, 3.6, 3.1, 2.9, 3.4, (x, y, z) => C(z >= 6 ? s.helmL : x <= 1 ? s.bodyD : y === 4 && z >= 4 ? s.helm : s.helm));
    head.box(3, 3, 0, 6, 5, 2, (x, _y, z) => C(x === 6 && z === 1 ? s.seam : z === 0 ? s.dark : s.bodyD)); // Kiefer
    head.box(6, 2, 3, 6, 6, 3, C(P.ink));
    head.box(6, 3, 3, 6, 5, 3, g(s.visor)); // Visierlinie
    head.set(5, 2, 3, g(s.visor)); head.set(5, 6, 3, C(s.bodyD));
    head.line(1, 4, 7, 5, 4, 6, C(s.bodyD)); // Schädelnaht
    if (joint) head.box(3, 4, 0, 3, 4, 0, C(joint)); // Halsgelenk
  } else if (kind === 'dome') {
    head.ell(3.5, 4.5, 2.6, 3, 3, 2.8, (_x, _y, z) => C(z >= 4 ? s.helmL : s.helm));
    head.box(6, 3, 2, 6, 5, 2, g(s.visor));
    if (s.hazard) head.box(1, 2, 4, 5, 6, 4, (x, y, z) => stripe(x, y, z));
  } else if (kind === 'mono') {
    head.box(1, 2, 0, 5, 6, 3, (x, y, z) => C(z === 3 ? (s.hazard && (x + y) % 3 === 0 ? P.hazard : s.helmL) : y === 2 || y === 6 ? s.helmL : s.helm));
    head.box(6, 3, 1, 6, 5, 3, C(P.graph0));
    head.set(6, 4, 2, g(s.visor)); head.set(6, 4, 1, g(P.hostileD));
    if (s.skin) { head.box(1, 2, 0, 1, 6, 2, C(P.skin)); head.line(1, 3, 2, 1, 5, 0, C(P.stitch)); } // Gesichtshaut hinten am Kiefer
  } else {
    head.ell(3.5, 4.5, 3, 3.2, 3.2, 3.2, (_x, _y, z) => C(z >= 5 ? s.helmL : s.helm));
    head.box(6, 2, 2, 6, 6, 2, g(s.visor));
    head.line(1, 4, 6, 5, 4, 8, C(s.accent === s.visor ? P.hazard : s.seam)); // Schneidkamm
    head.line(0, 4, 6, 3, 4, 9, C(P.graph4));
  }
  // Griff der Nahkampfwaffe (Klinge = Energie, zur Laufzeit)
  const grip = new Vox(5, 1, 1);
  grip.box(0, 0, 0, 2, 0, 0, C(P.graph2));
  grip.set(3, 0, 0, C(s.seam));
  grip.set(4, 0, 0, g(s.visor === P.cyan ? P.cyanL : s.visor));

  const W = 34, D = 34, H = 36;
  const parts: import('./voxel').Part[] = [
    { name: 'pelvis', vox: pelvis, pivot: [2.5, pw / 2, 1] as V3, at: [0, 0, 0] as V3 },
    { name: 'legL', vox: leg(false), pivot: [1.5, 1.5, 11] as V3, at: [2.5, 1.5, 0.5] as V3, parent: 'pelvis' },
    { name: 'legR', vox: leg(true), pivot: [1.5, 1.5, 11] as V3, at: [2.5, pw - 1.5, 0.5] as V3, parent: 'pelvis' },
    { name: 'torso', vox: torso, pivot: [2.5, tw / 2, 0] as V3, at: [2.5, pw / 2, 3] as V3, parent: 'pelvis' },
    { name: 'head', vox: head, pivot: [3.5, 4.5, 0] as V3, at: [2.5, tw / 2, 8] as V3, parent: 'torso', points: { visor: [7, 4.5, 2.5] as V3, top: [3.5, 4.5, 8] as V3 } },
    { name: 'armL', vox: arm(false), pivot: [1, 1, 7.5] as V3, at: [2.5, -0.8, 7.2] as V3, parent: 'torso', points: { handL: [1, 1, 0.5] as V3 } },
    { name: 'armR', vox: arm(true), pivot: [1, 1, 7.5] as V3, at: [2.5, tw - 0.2 + 1, 7.2] as V3, parent: 'torso', points: { hand: [1, 1, 0.5] as V3 } },
    { name: 'grip', vox: grip, pivot: [3, 0.5, 0.5] as V3, at: [1, 1, 0.6] as V3, parent: 'armR', points: { tip: [3 + 17, 0.5, 0.5] as V3, guard: [3.5, 0.5, 0.5] as V3 } },
  ];
  return { parts, size: [W, D, H], root: [W / 2, D / 2, 11] };
}

/** Farben mischen (0xRRGGBB) */
function mixC(a: number, b: number, t: number): number { return mix(a, b, t); }

// ---------------------------------------------------------------------------------------------
// Animationen: Liste von Posen je Animation. Winkel [yaw, pitch, roll] in Grad.
// Arme: pitch < 0 schwingt nach vorn, roll > 0 nach rechts aussen (rechter Arm).
// Griff: yaw dreht die Klinge in der Waagerechten, pitch hebt/senkt die Spitze.
// ---------------------------------------------------------------------------------------------
type J = Record<string, V3>;
const pose = (j: J, lift = 0, lean: V3 = [0, 0, 0]): Pose => ({ j, lift, lean });

const STANCE: J = {
  torso: [0, 6, 0], head: [0, -4, 0],
  armL: [0, -20, -12], armR: [0, -30, 18], grip: [-20, 70, 0],
  legL: [0, -6, -4], legR: [0, 8, 4],
};
const idle = [
  pose({ ...STANCE }),
  pose({ ...STANCE, torso: [0, 8, 0], armR: [0, -26, 18], head: [0, -2, 0] }, -0.5),
];
const run: Pose[] = [];
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  const sw = Math.sin(a);
  run.push(pose({
    torso: [0, 18, 0], head: [0, -14, 0],
    legL: [0, -40 * sw, -3], legR: [0, 40 * sw, 3],
    // Sprint: Arme nach hinten gestreckt, Klinge hinten
    armL: [0, 55 + 8 * sw, -10], armR: [0, 55 - 8 * sw, 12], grip: [0, -55, 0],
  }, Math.abs(Math.cos(a)) * 1.2, [0, 4, 0]));
}
/** Hieb: Ausholen, Treffer, Nachschwung. side: +1 rechts→links, −1 links→rechts */
function slash(side: number, height = 0, twist = 50): Pose[] {
  return [
    pose({ torso: [twist * side, 10, 0], head: [-20 * side, -6, 0], armR: [0, -70 + height, 60 * side + 10], armL: [0, -10, -30], grip: [70 * side, 10 - height / 2, 0], legL: [0, -15, -6], legR: [0, 12, 6] }, 0, [10 * side, 0, 0]),
    pose({ torso: [-10 * side, 16, 0], head: [0, -8, 0], armR: [0, -90 + height, 10], armL: [0, 20, -30], grip: [-10 * side, 0, 0], legL: [0, -28, -6], legR: [0, 24, 6] }, 0, [-5 * side, 6, 0]),
    pose({ torso: [-twist * side, 14, 0], head: [10 * side, -6, 0], armR: [0, -70 + height, -40 * side + 10], armL: [0, 30, -30], grip: [-70 * side, 6, 0], legL: [0, -24, -6], legR: [0, 20, 6] }, 0, [-12 * side, 4, 0]),
  ];
}
const overhead: Pose[] = [
  pose({ torso: [0, -12, 0], head: [0, 6, 0], armR: [0, -170, 10], armL: [0, -150, -12], grip: [0, -60, 0], legL: [0, -12, -4], legR: [0, 10, 4] }, 0.5),
  pose({ torso: [0, 26, 0], head: [0, -16, 0], armR: [0, -70, 8], armL: [0, -60, -10], grip: [0, 30, 0], legL: [0, -30, -4], legR: [0, 26, 4] }, -1),
  pose({ torso: [0, 30, 0], head: [0, -18, 0], armR: [0, -30, 10], armL: [0, -20, -10], grip: [0, 70, 0], legL: [0, -28, -4], legR: [0, 26, 4] }, -1.2),
];
const thrust: Pose[] = [
  pose({ torso: [30, 4, 0], armR: [0, 20, 30], armL: [0, -40, -20], grip: [0, -10, 0], legL: [0, -20, -4], legR: [0, 20, 4] }),
  pose({ torso: [-15, 22, 0], head: [0, -12, 0], armR: [0, -92, 6], armL: [0, 40, -20], grip: [0, 0, 0], legL: [0, -40, -4], legR: [0, 34, 4] }, -0.5, [0, 8, 0]),
  pose({ torso: [-10, 18, 0], armR: [0, -86, 6], armL: [0, 30, -20], grip: [0, 0, 0], legL: [0, -34, -4], legR: [0, 30, 4] }, -0.5),
];
const spin: Pose[] = [
  pose({ torso: [90, 10, 0], armR: [0, -80, 70], armL: [0, -20, -60], grip: [60, 0, 0] }, 0.5),
  pose({ torso: [-90, 10, 0], armR: [0, -80, 70], armL: [0, -20, -60], grip: [60, 0, 0] }, 1),
  pose({ torso: [-170, 10, 0], armR: [0, -80, 70], armL: [0, -20, -60], grip: [40, 0, 0] }, 0.5),
];
const heavyCharge: Pose[] = [
  pose({ torso: [60, 20, 0], head: [-40, -10, 0], armR: [0, 40, 50], armL: [0, -50, -10], grip: [0, -40, 0], legL: [0, -38, -10], legR: [0, 30, 10] }, -1.5),
  pose({ torso: [64, 22, 0], head: [-44, -10, 0], armR: [0, 44, 54], armL: [0, -54, -10], grip: [0, -44, 0], legL: [0, -40, -10], legR: [0, 32, 10] }, -1.8),
];
const heavy: Pose[] = [
  pose({ torso: [20, 22, 0], armR: [0, -80, 50], armL: [0, 20, -40], grip: [50, 0, 0], legL: [0, -40, -10], legR: [0, 30, 10] }, -1.5, [0, 10, 0]),
  pose({ torso: [-60, 24, 0], head: [30, -10, 0], armR: [0, -90, -20], armL: [0, 40, -40], grip: [-60, 0, 0], legL: [0, -46, -10], legR: [0, 36, 10] }, -1.8, [0, 12, 0]),
  pose({ torso: [-80, 20, 0], head: [40, -8, 0], armR: [0, -70, -50], armL: [0, 40, -40], grip: [-80, 10, 0], legL: [0, -40, -10], legR: [0, 32, 10] }, -1.5),
];
const launch: Pose[] = [
  pose({ torso: [10, 30, 0], head: [0, -18, 0], armR: [0, -10, 20], armL: [0, 20, -20], grip: [0, 70, 0], legL: [0, -40, -6], legR: [0, 30, 6] }, -2),
  pose({ torso: [0, -10, 0], head: [0, 10, 0], armR: [0, -150, 10], armL: [0, -30, -30], grip: [0, -70, 0], legL: [0, -10, -6], legR: [0, 20, 6] }, 1.5),
  pose({ torso: [0, -16, 0], head: [0, 12, 0], armR: [0, -175, 10], armL: [0, -40, -30], grip: [0, -85, 0], legL: [0, -30, -6], legR: [0, 10, 6] }, 3),
];
const air: Pose[] = [
  pose({ torso: [40, 0, 0], armR: [0, -80, 60], armL: [0, -30, -40], grip: [60, 0, 0], legL: [0, -60, -10], legR: [0, -20, 10] }, 2),
  pose({ torso: [-40, 10, 0], armR: [0, -90, -30], armL: [0, 20, -40], grip: [-60, 0, 0], legL: [0, -50, -10], legR: [0, -30, 10] }, 2),
  pose({ torso: [0, 30, 0], armR: [0, -40, 10], armL: [0, 20, -30], grip: [0, 60, 0], legL: [0, -70, -10], legR: [0, -60, 10] }, 2.5),
];
const slam: Pose[] = [
  pose({ torso: [0, -20, 0], armR: [0, -175, 10], armL: [0, -160, -10], grip: [0, -80, 0], legL: [0, -60, -6], legR: [0, -40, 6] }, 3),
  pose({ torso: [0, 40, 0], head: [0, -20, 0], armR: [0, -50, 10], armL: [0, -40, -10], grip: [0, 80, 0], legL: [0, -60, -10], legR: [0, 40, 10] }, -2.5),
  pose({ torso: [0, 44, 0], head: [0, -22, 0], armR: [0, -30, 14], armL: [0, -20, -14], grip: [0, 88, 0], legL: [0, -70, -14], legR: [0, 50, 14] }, -3),
];
const dash = [pose({ torso: [0, 40, 0], head: [0, -30, 0], armL: [0, 80, -14], armR: [0, 80, 16], grip: [0, -80, 0], legL: [0, -50, -4], legR: [0, 50, 4] }, 1, [0, 10, 0])];
const hurt = [pose({ torso: [0, -24, 0], head: [0, 20, 0], armR: [0, -40, 40], armL: [0, -40, -40], grip: [0, 40, 0], legL: [0, -20, -4], legR: [0, 10, 4] }, 0, [0, -10, 0])];
const death = [
  pose({ torso: [0, -30, 0], head: [0, 20, 0], armR: [0, -60, 50], armL: [0, -60, -50], grip: [0, 40, 0], legL: [0, -10, -4], legR: [0, 10, 4] }, -1, [0, -20, 0]),
  pose({ torso: [0, -10, 0], head: [0, 10, 0], armR: [0, -90, 70], armL: [0, -90, -70], grip: [0, 40, 0], legL: [0, -60, -4], legR: [0, -60, 4] }, -6, [0, -50, 0]),
  pose({ torso: [0, 0, 0], head: [0, 0, 0], armR: [0, -170, 80], armL: [0, -170, -80], grip: [0, 40, 0], legL: [0, -80, -4], legR: [0, -80, 4] }, -9, [0, -85, 0]),
];
/** Finisher: Griff, dann Stoss nach unten */
const finisher = [
  pose({ torso: [20, 10, 0], armR: [0, -60, 40], armL: [0, -70, -10], grip: [0, 60, 0], legL: [0, -30, -4], legR: [0, 20, 4] }, 0.5),
  pose({ torso: [-10, 30, 0], head: [0, -18, 0], armR: [0, -100, 0], armL: [0, -80, -10], grip: [0, 70, 0], legL: [0, -40, -4], legR: [0, 30, 4] }, -1),
];
const victory = [pose({ torso: [0, -6, 0], head: [0, 10, 0], armR: [0, -175, 8], armL: [0, 10, -20], grip: [0, -88, 0], legL: [0, -10, -8], legR: [0, 10, 8] })];

export const HUMAN_ANIMS: Record<string, Pose[]> = {
  idle, run,
  atk1: slash(1, 0), atk2: slash(-1, 10), atk3: overhead, atk4: thrust, atk5: spin,
  heavyCharge, heavy, launch, air, slam, dash, hurt, death, finisher, victory,
};
/** Kleinere Animations-Auswahl für Gegner */
export const ENEMY_ANIMS: Record<string, Pose[]> = {
  idle, run: [run[0], run[2], run[4], run[6]], windup: [heavyCharge[0]], atk: [slash(1, 0)[1], slash(1, 0)[2]], hurt, death: [death[0], death[2]],
};

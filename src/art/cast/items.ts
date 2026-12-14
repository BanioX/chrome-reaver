/**
 * Item pictures (design 3.8, ART_SPEC rarities): one icon per base and maker rendered from the same models the body
 * and the weapons use, rarity frames with their shape marks, ground forms and shape markers.
 *   i/<base>/<maker>          icon, ICON x ICON, anchor = centre (team colour cyan: it is the player's find)
 *   i/frame/<rarity>          frame + dark plate (draw it under the icon), FRAME x FRAME, anchor = centre
 *   g/<base>/<maker>/<step>   ground form: the model lying down, 8 rotation steps, anchor = model centre (float it)
 *   m/<rarity>                shape marker (white, tint with RARITY colour; signature crown and ancient core in colour)
 */
import { Canvas2, Img, Vox, type V3 } from '../voxel';
import { P, RARITY, RARITY_IDS, type RarityId } from '../palette';
import { renderStackTrimmed } from '../raster';
import { poseInto, type FigPart, type FigRig } from '../figure';
import { INK } from '../bake';
import { piece } from '../parts/registry';
import { paint } from '../parts/style';
import { LAYER, type Piece, type PartStyle } from '../parts/types';
import { scaleVox } from './boss';
import type { Add } from './types';

export const ICON = 40;
export const FRAME = 44;
export const GROUND_STEPS = 8;
export const ITEM_BASES = ['blade', 'hammer', 'pulse', 'scatter', 'shredder_fist', 'core', 'head', 'torso', 'arms', 'legs', 'back'] as const;
export const ITEM_MAKERS = ['ferrox', 'nivex'] as const;

/** Reactor core (slot core): not visible on the body, so it gets its own model. */
function corePiece(s: PartStyle): Piece {
  const k = paint(s);
  const { pal, C } = k;
  const v = new Vox(9, 9, 10);
  if (s.maker === 'nivex') {
    v.cyl(4.5, 4.5, 4.2, 0, 1, C(pal.base)).cyl(4.5, 4.5, 4.2, 8, 9, C(pal.base));
    v.cyl(4.5, 4.5, 2.6, 2, 7, k.team());
    v.cyl(4.5, 4.5, 1.4, 2, 7, k.energyCore());
    for (const [x, y] of [[1, 4], [8, 4], [4, 1], [4, 8]]) v.box(x, y, 1, x, y, 8, C(pal.baseD));
  } else {
    v.box(0, 0, 0, 8, 8, 1, k.worn(pal.base, 91)).box(0, 0, 8, 8, 8, 9, k.worn(pal.base, 92));
    v.cyl(4.5, 4.5, 2.8, 2, 7, k.team());
    v.cyl(4.5, 4.5, 1.5, 2, 7, k.energyCore());
    for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) v.box(x, y, 1, x, y, 8, C(pal.dark));
    v.box(0, 3, 3, 0, 5, 6, C(pal.stencil));
  }
  return { vox: v, pivot: [4.5, 4.5, 0], sockets: {}, layer: LAYER.prop };
}

/** Parts of one item model (legs = pelvis and both legs, arms = one arm). */
function itemParts(base: string, maker: string): FigPart[] {
  const s: PartStyle = { maker, rarity: 'normal' };
  const P0 = (name: string, p: Piece, parent?: string, socket?: string): FigPart => ({ name, vox: p.vox, pivot: p.pivot, parent, socket, joint: name === 'root' ? 'root' : '_fix', sockets: p.sockets, layer: p.layer });
  switch (base) {
    case 'core': return [P0('root', corePiece(s))];
    case 'legs': return [P0('root', piece('shade_legs', 'pelvis', s)), P0('l', piece('shade_legs', 'leg', s, 'L'), 'root', 'hipL'), P0('r', piece('shade_legs', 'leg', s, 'R'), 'root', 'hipR')];
    case 'arms': return [P0('root', piece('shade_arms', 'arm', s, 'R'))];
    case 'head': case 'torso': case 'back': return [P0('root', piece(`shade_${base}`, base, s))];
    default: return [P0('root', piece(base, 'weapon', s))];
  }
}

function render(parts: FigPart[], rot: V3, ang: number, scale: number): { img: Img; ax: number; ay: number } {
  const ps = scale === 1 ? parts : parts.map((q) => ({ ...q, vox: scaleVox(q.vox, scale), pivot: q.pivot.map((v) => v * scale) as V3, sockets: Object.fromEntries(Object.entries(q.sockets ?? {}).map(([k, v]) => [k, v.map((c) => c * scale) as V3])) }));
  let r = 0;
  for (const q of ps) r = Math.max(r, Math.hypot(q.vox.w, q.vox.d, q.vox.h));
  const S = Math.ceil(r * 1.6 / 8) * 8 + 8;
  const rig: FigRig = { parts: ps, size: [S, S, S], root: [S / 2, S / 2, S / 2] };
  const posed = poseInto(rig, { j: { root: rot } });
  const t = renderStackTrimmed(posed.vox, ang, { outline: INK, ao: 0.25, cols: posed.cols });
  return { img: t.img, ax: t.ax, ay: t.ay - S / 2 };
}

/** pose of each base in the icon: weapons diagonal, body parts upright, slightly turned to show the face */
const PROFILE = { rot: [0, 0, 90] as V3, ang: -0.75 };
const ICON_POSE: Record<string, { rot: V3; ang: number }> = { blade: PROFILE, hammer: PROFILE, pulse: PROFILE, scatter: PROFILE, shredder_fist: PROFILE };

/** Icon: largest integer scale that fits, centred on an ICON x ICON canvas. */
export function iconImage(base: string, maker: string): Img {
  const parts = itemParts(base, maker);
  const pose = ICON_POSE[base] ?? { rot: [0, 0, 0] as V3, ang: 0.55 };
  let img = render(parts, pose.rot, pose.ang, 1).img;
  for (let k = 3; k >= 2; k--) { const t = render(parts, pose.rot, pose.ang, k).img; if (t.w <= ICON - 2 && t.h <= ICON - 2) { img = t; break; } }
  const c = new Canvas2(ICON, ICON);
  c.stamp(img, Math.floor((ICON - img.w) / 2), Math.floor((ICON - img.h) / 2));
  return c;
}

/** Shape mark of a rarity, drawn at (x, y) with size s. */
function mark(c: Canvas2, r: RarityId, x: number, y: number, s: number, rgb: number, accent: number): void {
  const h = s / 2;
  switch (RARITY[r].frame) {
    case 'plain': c.ring(x, y, h, 1.4, rgb); break;
    case 'bar': c.fill(Math.round(x - h), Math.round(y - 1.5), Math.round(s), 3, rgb); break;
    case 'notch': for (let i = 0; i <= h * 1.6; i++) c.fill(Math.round(x - i / 1.6), Math.round(y - h + i), Math.max(1, Math.round((2 * i) / 1.6)), 1, rgb); break;
    case 'diamond': for (let i = -h; i <= h; i++) { const w = h - Math.abs(i); c.fill(Math.round(x - w), Math.round(y + i), Math.max(1, Math.round(2 * w)), 1, rgb); } break;
    case 'crown': {
      const g = accent || rgb;
      c.fill(Math.round(x - h), Math.round(y), Math.round(s), Math.round(h * 0.7), g);
      for (const dx of [-h, 0, h]) c.lineTo(x + dx * 0.9, y, x + dx * 0.9, y - h * 0.9, g, 255, 2);
      break;
    }
    case 'link': for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6, b = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6; c.lineTo(x + Math.cos(a) * h, y + Math.sin(a) * h, x + Math.cos(b) * h, y + Math.sin(b) * h, rgb, 255, 1.6); } break;
    case 'core': {
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; c.lineTo(x, y, x + Math.cos(a) * h, y + Math.sin(a) * h, rgb, 255, 1.6); }
      c.circle(x, y, h * 0.4, accent || rgb);
      break;
    }
  }
}

/** Rarity frame: dark plate, border in the rarity colour, shape mark in the top-right corner. */
export function frameImage(r: RarityId): Img {
  const c = new Canvas2(FRAME, FRAME);
  const lk = RARITY[r];
  const F = FRAME;
  c.fill(2, 2, F - 4, F - 4, P.night1).fill(3, 3, F - 6, 1, P.night3);
  const edge = (rgb: number, a = 255) => { c.fill(1, 1, F - 2, 1, rgb, a).fill(1, F - 2, F - 2, 1, rgb, a).fill(1, 1, 1, F - 2, rgb, a).fill(F - 2, 1, 1, F - 2, rgb, a); };
  edge(lk.color, r === 'normal' ? 150 : 255);
  if (r !== 'normal' && r !== 'reinforced') edge(lk.color, 255), c.fill(0, 0, F, 1, lk.color, 90).fill(0, F - 1, F, 1, lk.color, 90);
  // chamfered corners (studio frame language), then the shape
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) for (const [x, y] of [[j, i], [F - 1 - j, i], [j, F - 1 - i], [F - 1 - j, F - 1 - i]]) c.px[y * F + x] = 0;
  if (lk.frame === 'bar') c.fill(6, F - 4, F - 12, 3, lk.color);
  else if (lk.frame === 'diamond') for (const [x, y] of [[F / 2, 1.5], [F / 2, F - 1.5], [1.5, F / 2], [F - 1.5, F / 2]]) mark(c, r, x, y, 6, lk.color, lk.accent);
  else if (lk.frame === 'crown') mark(c, r, F / 2, 4, 12, lk.color, lk.accent);
  if (lk.frame !== 'bar') mark(c, r, F - 7, 7, 7, lk.color, lk.accent);
  return c;
}

/** Shape marker over a ground item (white unless the shape has its own second colour). */
export function markerImage(r: RarityId): Img {
  const c = new Canvas2(13, 13);
  const lk = RARITY[r];
  mark(c, r, 6.5, 6.5, 10, 0xffffff, lk.accent ? lk.accent : 0);
  return c;
}

export const ITEM_META = {
  bases: [...ITEM_BASES] as string[], makers: [...ITEM_MAKERS] as string[], rarities: [...RARITY_IDS] as string[],
  icon: ICON, frame: FRAME, groundSteps: GROUND_STEPS,
  frames: [] as string[],
};

export function bakeItems(add: Add): void {
  ITEM_META.frames.length = 0;
  const put: Add = (e) => { ITEM_META.frames.push(e.name); add(e); };
  for (const base of ITEM_BASES) for (const maker of ITEM_MAKERS) {
    put({ name: `i/${base}/${maker}`, img: iconImage(base, maker), ax: ICON / 2, ay: ICON / 2 });
    const parts = itemParts(base, maker);
    // ground form: lying on the floor (weapons flat, body parts tipped over), 8 rotation steps
    const lie: V3 = ICON_POSE[base] ? [0, 0, 90] : [0, 80, 0];
    for (let s = 0; s < GROUND_STEPS; s++) {
      const r = render(parts, lie, (s / GROUND_STEPS) * Math.PI * 2, 1);
      put({ name: `g/${base}/${maker}/${s}`, img: r.img, ax: r.ax, ay: r.ay });
    }
  }
  for (const r of RARITY_IDS) {
    put({ name: `i/frame/${r}`, img: frameImage(r), ax: FRAME / 2, ay: FRAME / 2 });
    put({ name: `m/${r}`, img: markerImage(r), ax: 6.5, ay: 6.5 });
  }
}


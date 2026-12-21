/**
 * Humanoid KILN units (design 3.6, 5.1): baked from the SAME part registry and rig as the player, one full-body
 * image set per variant (8 directions), weapons as separate weapon images (the player's models in furnace orange).
 * Tear states are prefix masks: mask m = the first m parts of the kind's tear order are gone (weapon arm first).
 * Frame names (cast atlas):
 *   e/<kind>/<variant>/<mask>/<anim>/<frame>/<dir>   body (masks below the tear count: every anim; last mask: death)
 *   e/<kind>/<variant>/<mask>/wreck/0/<dir>           wreck on the floor (lights out)
 *   e/<kind>/<variant>/part/<i>/<dir>                 torn-off part i as a small flying image
 *   w/<model>/<maker>/<yaw>/<pitch>                    hostile weapon image (only the steps the units use)
 */
import type { V3 } from '../voxel';
import { poseInto, projectRel, type FigPart, type FigRig } from '../figure';
import { fullRig } from '../rig';
import { gripsOf, renderBody, weaponRig, poseWeapon, weaponShot, WEAPON_YAWS } from '../bake';
import { USE } from '../anims';
import { bodyPiece, weaponPieceOf } from '../parts/registry';
import type { Piece } from '../parts/types';
import { part as lp, weapon as lw } from '../looks';
import type { BodyLook } from '../look';
import { ENEMY_ANIMS, enemyPoses, type EnemyClass } from './enemy-anims';
import { chargePiece, shieldPiece, stumpPiece } from './pieces';
import { xy, type Add } from './types';

export const ENEMY_DIRS = 8;
const AO = 0.3;

/** One part of the tear order: what it hides, which look slot goes bare, which item slot drops. */
export interface TearPart {
  id: 'weapon' | 'torso' | 'head' | 'back' | 'shield' | 'charge';
  /** item slot that drops (null: nothing wearable) */
  drop: 'melee' | 'ranged' | 'torso' | 'head' | 'back' | 'arms' | null;
  /** figure parts no longer drawn */
  hide: string[];
  /** look slot that shows the bare frame afterwards */
  bare?: 'torso' | 'head' | 'back';
  /** torn arm: stump at this shoulder */
  stump?: 'L' | 'R';
  /** socket (figure part.socket) where it tears: sparks and the finisher aim there */
  at: string;
}
/** dual (Teil 2.3): the same melee weapon in the left hand too, baked into the body (the right one is its own image) */
export interface EnemyVariantArt { id: number; maker: string; weapon: string | null; cls: EnemyClass; dual?: boolean }
export interface HumanoidKind { id: string; tear: TearPart[]; variants: EnemyVariantArt[]; }

const WEAPON_R: TearPart = { id: 'weapon', drop: 'melee', hide: ['armR'], stump: 'R', at: 'torso.shoulderR' };
const WEAPON_L: TearPart = { id: 'weapon', drop: 'ranged', hide: ['armL'], stump: 'L', at: 'torso.shoulderL' };
const TORSO: TearPart = { id: 'torso', drop: 'torso', hide: [], bare: 'torso', at: 'torso.neck' };
const HEAD: TearPart = { id: 'head', drop: 'head', hide: [], bare: 'head', at: 'head.center' };
const BACK: TearPart = { id: 'back', drop: 'back', hide: [], bare: 'back', at: 'torso.back' };
const SHIELD: TearPart = { id: 'shield', drop: 'arms', hide: ['armL', 'shield'], stump: 'L', at: 'torso.shoulderL' };
const CHARGE: TearPart = { id: 'charge', drop: null, hide: ['charge'], at: 'charge.lamp' };

const vars = (list: [string, string | null, EnemyClass, boolean?][]): EnemyVariantArt[] => list.map(([maker, weapon, cls, dual], id) => (dual ? { id, maker, weapon, cls, dual } : { id, maker, weapon, cls }));

/** The four humanoid kinds of the slice; variant ids are stable (EnemyVariant.id). */
export const HUMANOIDS: Record<string, HumanoidKind> = {
  slasher: { id: 'slasher', tear: [WEAPON_R, TORSO, HEAD], variants: vars([['ferrox', 'blade', '1h'], ['ferrox', 'hammer', '2h'], ['nivex', 'blade', '1h'], ['nivex', 'hammer', '2h'], ['ferrox', 'blade', '1h', true]]) },
  gunner: { id: 'gunner', tear: [WEAPON_L, BACK, HEAD], variants: vars([['ferrox', 'pulse', 'gun1h'], ['ferrox', 'scatter', 'armgun'], ['nivex', 'pulse', 'gun1h'], ['nivex', 'scatter', 'armgun']]) },
  shield_guard: { id: 'shield_guard', tear: [WEAPON_R, SHIELD, HEAD], variants: vars([['ferrox', 'blade', 'shield'], ['nivex', 'blade', 'shield']]) },
  kamikaze: { id: 'kamikaze', tear: [CHARGE], variants: vars([['ferrox', null, 'charge'], ['nivex', null, 'charge']]) },
};

/** Look of a variant: every visible part of its maker (the kamikaze is a stripped puppet: legs only). */
export function variantLook(kind: HumanoidKind, v: EnemyVariantArt): BodyLook {
  const p = (m: string) => lp(m, v.maker);
  const parts: BodyLook['parts'] = kind.id === 'kamikaze'
    ? { head: null, torso: null, arms: null, legs: p('shade_legs'), back: null }
    : { head: p('shade_head'), torso: p('shade_torso'), arms: p('shade_arms'), legs: p('shade_legs'), back: p('shade_back') };
  const w = v.weapon ? lw(v.weapon, v.maker) : null;
  const ranged = v.cls === 'gun1h' || v.cls === 'armgun';
  return { frame: 'shade', species: 'android', parts, handR: ranged ? null : w, handL: ranged ? w : null };
}

/** Gear of a variant for the game data (GearRef without rarity): what it wears and drops. */
export function variantGear(kind: HumanoidKind, v: EnemyVariantArt): { slot: string; model: string; maker: string }[] {
  const lk = variantLook(kind, v), out: { slot: string; model: string; maker: string }[] = [];
  if (lk.handR) out.push({ slot: 'melee', model: lk.handR.model, maker: v.maker });
  if (lk.handL) out.push({ slot: 'ranged', model: lk.handL.model, maker: v.maker });
  if (v.dual && lk.handR) out.push({ slot: 'melee', model: lk.handR.model, maker: v.maker });
  for (const [s, r] of Object.entries(lk.parts)) if (r) out.push({ slot: s, model: r.model, maker: r.maker });
  return out;
}

const fp = (name: string, p: Piece, parent: string, socket: string, joint = '_fix'): FigPart =>
  ({ name, vox: p.vox, pivot: p.pivot, parent, socket, joint, sockets: p.sockets, layer: p.layer });

/** Rig of a variant at tear mask m (the first m parts torn; lights out for wrecks). */
export function variantRig(kind: HumanoidKind, v: EnemyVariantArt, mask: number, off = false): { rig: FigRig; use: number } {
  return variantRigTorn(kind, v, kind.tear.slice(0, mask), off);
}

/** Parts of the tear order torn in a part mask (bit 1 << k = part k, as Enemy.partMask; E-083). */
export const tornOf = (kind: HumanoidKind, bits: number): TearPart[] => kind.tear.filter((_t, k) => (bits & (1 << k)) !== 0);

/** Rig of a variant with exactly these parts torn (E-083: any part, in any order; lights out for wrecks). */
export function variantRigTorn(kind: HumanoidKind, v: EnemyVariantArt, torn: readonly TearPart[], off = false): { rig: FigRig; use: number } {
  const look = variantLook(kind, v);
  const parts = { ...look.parts };
  for (const t of torn) if (t.bare) parts[t.bare] = null;
  const style = { maker: v.maker, rarity: 'normal' as const, hostile: true, off };
  const extra: FigPart[] = [];
  if (v.cls === 'shield') extra.push(fp('shield', shieldPiece(style), 'armL', 'hand', 'shield'));
  if (v.cls === 'charge') extra.push(fp('charge', chargePiece(style), 'torso', 'back'));
  for (const t of torn) if (t.stump) extra.push(fp('stump' + t.stump, stumpPiece(off), 'torso', t.stump === 'R' ? 'shoulderR' : 'shoulderL'));
  // two blades (Teil 2.3): the left one sits in the left hand until the weapon tears (both blades go with it)
  if (v.dual && v.weapon && !torn.some((t) => t.id === 'weapon')) extra.push(fp('offhand', weaponPieceOf(lw(v.weapon, v.maker), true, off), 'armL', 'hand', 'melee'));
  const hide = torn.flatMap((t) => t.hide);
  const rig = fullRig({ ...look, parts }, { hostile: true, off, hide, extra });
  let use = look.handR ? USE.melee : look.handL ? USE.ranged : 0;
  if (torn.some((t) => t.id === 'weapon')) use = 0;
  return { rig, use };
}

/** Which masks get which animations: every mask below the tear count gets all, the last mask only death. */
export function masksOf(kind: HumanoidKind): { mask: number; anims: readonly string[] }[] {
  const out: { mask: number; anims: readonly string[] }[] = [];
  for (let m = 0; m < kind.tear.length; m++) out.push({ mask: m, anims: ENEMY_ANIMS });
  out.push({ mask: kind.tear.length, anims: ['death'] });
  return out;
}

const angleOf = (d: number): number => (d / ENEMY_DIRS) * Math.PI * 2;

/** Weapon steps used by the units: `<model>/<maker>` -> set of `yaw/pitch`. */
export type WeaponUse = Map<string, Set<string>>;

export function bakeHumanoids(add: Add, wuse: WeaponUse): Record<string, Record<number, Record<string, number>>> {
  const counts: Record<string, Record<number, Record<string, number>>> = {};
  for (const kind of Object.values(HUMANOIDS)) {
    counts[kind.id] = {};
    for (const v of kind.variants) {
      const poses = enemyPoses(v.cls);
      const look = variantLook(kind, v);
      const wref = look.handR ?? look.handL;
      const mount = look.handR ? 0 : 1; // MOUNTS index: mR (melee, right hand) / mL (ranged, left hand)
      const wkey = wref ? `${wref.model}/${v.maker}` : '';
      const anims: Record<string, number> = {};
      for (const { mask, anims: list } of masksOf(kind)) {
        const { rig, use } = variantRig(kind, v, mask);
        const nextAt = kind.tear[mask]?.at;
        for (const a of list) {
          const ps = poses[a as keyof typeof poses];
          anims[a] = ps.length;
          ps.forEach((p, fi) => {
            const posed = poseInto(rig, p);
            for (let d = 0; d < ENEMY_DIRS; d++) {
              const ang = angleOf(d);
              const r = renderBody(posed.vox, ang, posed.cols, AO);
              const grip = gripsOf(rig, posed, ang);
              const pt: Record<string, [number, number]> = {
                top: xy(projectRel(rig.size, ang, posed.points['head.center'] ?? rig.root)),
                hit: xy(projectRel(rig.size, ang, posed.points['torso.back'] ?? rig.root)),
              };
              if (nextAt && posed.points[nextAt]) pt.tear = xy(projectRel(rig.size, ang, posed.points[nextAt]));
              if (posed.points['charge.lamp'] && mask === 0) pt.blink = xy(projectRel(rig.size, ang, posed.points['charge.lamp']));
              add({ name: `e/${kind.id}/${v.id}/${mask}/${a}/${fi}/${d}`, img: r.img, ax: r.ax, ay: r.ay, data: { grip, use, pt } });
              if (use && wkey) {
                let s = wuse.get(wkey);
                if (!s) wuse.set(wkey, (s = new Set()));
                s.add(`${grip[mount * 5 + 2]}/${grip[mount * 5 + 3]}`);
              }
            }
          });
        }
        // wreck: last death pose, lights out
        const wr = variantRig(kind, v, mask, true).rig;
        const last = poses.death[poses.death.length - 1];
        const posed = poseInto(wr, last);
        for (let d = 0; d < ENEMY_DIRS; d++) {
          const r = renderBody(posed.vox, angleOf(d), posed.cols, AO);
          add({ name: `e/${kind.id}/${v.id}/${mask}/wreck/0/${d}`, img: r.img, ax: r.ax, ay: r.ay });
        }
      }
      anims.wreck = 1;
      counts[kind.id][v.id] = anims;
      kind.tear.forEach((t, i) => bakeTornPart(add, kind, v, t, i));
    }
  }
  return counts;
}

/** The torn-off part as a small tumbling image (8 angles, tilted so its face reads from above). */
function bakeTornPart(add: Add, kind: HumanoidKind, v: EnemyVariantArt, t: TearPart, i: number): void {
  const look = variantLook(kind, v);
  const style = { maker: v.maker, rarity: 'normal' as const, hostile: true };
  const parts: FigPart[] = [];
  const P = (name: string, p: Piece, parent?: string, socket?: string, rest?: V3): FigPart => ({ name, vox: p.vox, pivot: p.pivot, parent, socket, rest, joint: name === 'root' ? 'root' : '_fix', sockets: p.sockets, layer: p.layer });
  if (t.id === 'weapon') {
    const ref = look.handR ?? look.handL!;
    const side = look.handR ? 'R' : 'L';
    const forearm = ref.mount === 'forearm';
    parts.push(P('root', bodyPiece('shade', look.parts.arms, forearm ? 'armUpper' : 'arm', side, true)));
    parts.push(P('w', weaponPieceOf(ref, true), 'root', forearm ? 'elbow' : 'hand', [0, 90, 0]));
  } else if (t.id === 'shield') {
    parts.push(P('root', bodyPiece('shade', look.parts.arms, 'arm', 'L', true)));
    parts.push(P('s', shieldPiece(style), 'root', 'hand', [0, 90, 0]));
  } else if (t.id === 'charge') {
    parts.push(P('root', chargePiece(style)));
  } else {
    const slot = t.bare!;
    parts.push(P('root', bodyPiece('shade', look.parts[slot], slot, 'R', true)));
  }
  let rad = 0;
  for (const q of parts) rad = Math.max(rad, q.vox.w, q.vox.d, q.vox.h);
  const S = Math.ceil(rad * 2.4 / 8) * 8 + 8;
  const rig: FigRig = { parts, size: [S, S, S], root: [S / 2, S / 2, S / 2] };
  const posed = poseInto(rig, { j: { root: [0, 55, 25] } });
  for (let d = 0; d < ENEMY_DIRS; d++) {
    const r = renderBody(posed.vox, angleOf(d), posed.cols, AO);
    add({ name: `e/${kind.id}/${v.id}/part/${i}/${d}`, img: r.img, ax: r.ax, ay: r.ay - S / 2 });
  }
}

/** Hostile weapon images for the steps the units use. */
export function bakeEnemyWeapons(add: Add, wuse: WeaponUse): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [key, steps] of [...wuse.entries()].sort()) {
    const [model, maker] = key.split('/');
    const wp = weaponPieceOf({ model, maker, rarity: 'normal' }, true);
    const rig = weaponRig(wp);
    const list = [...steps].sort();
    out[key] = list;
    const byPitch = new Map<number, number[]>();
    for (const s of list) { const [y, p] = s.split('/').map(Number); if (!byPitch.has(p)) byPitch.set(p, []); byPitch.get(p)!.push(y); }
    for (const [pi, yaws] of byPitch) {
      const posed = poseWeapon(rig, pi);
      for (const yi of yaws) {
        const w = weaponShot(rig, posed, yi % WEAPON_YAWS);
        add({ name: `w/${model}/${maker}/${yi}/${pi}`, img: w.img, ax: w.ax, ay: w.ay, data: { tip: w.tip } });
      }
    }
  }
  return out;
}


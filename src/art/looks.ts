/** Named looks: the starter look (design 2.8, baked at build time) and sample looks for sheets, tests and benches. */
import type { Rarity } from '../core/types/ids';
import type { BodyLook, LookPart, LookWeapon } from './look';
import { WEAPON_INFO } from './parts/weapons';

export const part = (model: string, maker: string, rarity: Rarity = 'normal'): LookPart => ({ model, maker, rarity });
export function weapon(model: string, maker: string, rarity: Rarity = 'normal'): LookWeapon {
  const info = WEAPON_INFO[model] ?? { poseClass: '1h', mount: 'hand' };
  return { model, maker, rarity, poseClass: info.poseClass, mount: info.mount };
}
const body = (maker: string, rarity: Rarity = 'normal'): BodyLook['parts'] => ({
  head: part('shade_head', maker, rarity), torso: part('shade_torso', maker, rarity), arms: part('shade_arms', maker, rarity),
  legs: part('shade_legs', maker, rarity), back: part('shade_back', maker, rarity),
});

/** A whole look from one maker. */
export function makerLook(maker: string, melee: string, ranged: string, rarity: Rarity = 'normal'): BodyLook {
  return { frame: 'shade', species: 'android', parts: body(maker, rarity), handR: weapon(melee, maker, rarity), handL: weapon(ranged, maker, rarity) };
}

/** Starter look: blade and pulse gun on a shade body with mismatched normal parts of both makers (a prototype). */
export const STARTER_LOOK: BodyLook = {
  frame: 'shade', species: 'android',
  parts: {
    head: part('shade_head', 'nivex'), torso: part('shade_torso', 'ferrox'), arms: part('shade_arms', 'nivex'),
    legs: part('shade_legs', 'ferrox'), back: null,
  },
  handR: weapon('blade', 'nivex'), handL: weapon('pulse', 'ferrox'),
};

/** Bare frame: no parts at all (the skeleton and skin of the frame show). */
export const BARE_LOOK: BodyLook = {
  frame: 'shade', species: 'android', parts: { head: null, torso: null, arms: null, legs: null, back: null },
  handR: weapon('blade', 'nivex'), handL: weapon('pulse', 'nivex'),
};

export const SAMPLE_LOOKS: Record<string, BodyLook> = {
  starter: STARTER_LOOK,
  bare: BARE_LOOK,
  ferrox: makerLook('ferrox', 'hammer', 'scatter'),
  nivex: makerLook('nivex', 'blade', 'pulse'),
  ferroxLegendary: makerLook('ferrox', 'blade', 'pulse', 'legendary'),
  nivexRare: makerLook('nivex', 'hammer', 'scatter', 'rare'),
  signature: { ...makerLook('ferrox', 'shredder_fist', 'pulse', 'reinforced'), handR: weapon('shredder_fist', 'ferrox', 'signature') },
  mixed: {
    frame: 'shade', species: 'android',
    parts: { ...body('ferrox'), head: part('shade_head', 'nivex', 'rare'), arms: part('shade_arms', 'nivex', 'set'), back: part('shade_back', 'nivex', 'ancient') },
    handR: weapon('hammer', 'ferrox', 'legendary'), handL: weapon('pulse', 'nivex', 'reinforced'),
  },
  /** Teil 2.2: two blades, two guns, swapped hands, two empty fists */
  blades: { ...makerLook('nivex', 'blade', 'pulse'), handL: weapon('blade', 'ferrox') },
  guns: { ...makerLook('ferrox', 'pulse', 'scatter'), handR: weapon('pulse', 'nivex') },
  swapped: { ...makerLook('ferrox', 'hammer', 'pulse'), handR: weapon('pulse', 'ferrox'), handL: weapon('hammer', 'ferrox') },
  fists: { ...makerLook('nivex', 'blade', 'pulse'), handR: null, handL: null },
};

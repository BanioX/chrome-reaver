/** Sample looks for the spike (sheets, benchmarks). */
import type { BodyLook, PartRef, Rarity } from './look';

const body = (maker: string, rarity: Rarity = 'normal'): BodyLook['parts'] => ({
  head: { model: 'shade_head', maker, rarity },
  torso: { model: 'shade_torso', maker, rarity },
  arms: { model: 'shade_arms', maker, rarity },
  legs: { model: 'shade_legs', maker, rarity },
  back: { model: 'shade_back', maker, rarity },
});
const w = (model: string, maker: string, rarity: Rarity = 'normal'): PartRef => ({ model, maker, rarity });

export function look(maker: string, melee: string, ranged: string, rarity: Rarity = 'normal'): BodyLook {
  return { frame: 'shade', species: 'android', parts: body(maker, rarity), melee: w(melee, maker, rarity), ranged: w(ranged, maker, rarity) };
}

export const SAMPLE_LOOKS: Record<string, BodyLook> = {
  ferrox: look('ferrox', 'hammer', 'scatter'),
  ferroxLegendary: look('ferrox', 'blade', 'pulse', 'legendary'),
  nivex: look('nivex', 'blade', 'pulse'),
  nivexRare: look('nivex', 'hammer', 'scatter', 'rare'),
  mixA: { frame: 'shade', species: 'android', parts: { ...body('ferrox'), arms: { model: 'shade_arms', maker: 'nivex', rarity: 'rare' }, head: { model: 'shade_head', maker: 'nivex', rarity: 'normal' } }, melee: w('blade', 'nivex', 'signature'), ranged: w('scatter', 'ferrox', 'reinforced') },
  mixB: { frame: 'shade', species: 'android', parts: { ...body('nivex'), torso: { model: 'shade_torso', maker: 'ferrox', rarity: 'reinforced' }, back: { model: 'shade_back', maker: 'ferrox', rarity: 'normal' } }, melee: w('hammer', 'ferrox', 'legendary'), ranged: w('pulse', 'nivex', 'rare') },
  mixC: { frame: 'shade', species: 'android', parts: { ...body('ferrox'), legs: { model: 'shade_legs', maker: 'nivex', rarity: 'set' }, head: { model: 'shade_head', maker: 'nivex', rarity: 'ancient' } }, melee: w('blade', 'ferrox', 'rare'), ranged: w('pulse', 'ferrox', 'normal') },
  mixD: { frame: 'shade', species: 'android', parts: { ...body('nivex'), legs: { model: 'shade_legs', maker: 'ferrox', rarity: 'normal' }, arms: { model: 'shade_arms', maker: 'ferrox', rarity: 'legendary' } }, melee: w('hammer', 'nivex', 'normal'), ranged: w('scatter', 'nivex', 'signature') },
};

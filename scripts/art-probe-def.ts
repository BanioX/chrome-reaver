/** Fassungen der Bildprobe (Teil 1.1): Einstellungen fuer src/art/hires.ts. Gemeinsam fuer Bogen und Messungen. */
import type { ArtRes } from '../src/art/hires';
import { ROUND_PROP, roundRecipe } from '../src/art/parts/round';

export type FassungId = 'A' | 'B' | 'C' | 'D' | 'D2';
export const FASSUNGEN: Record<FassungId, { res: Partial<ArtRes>; text: string }> = {
  A: { res: {}, text: 'heute' },
  B: { res: { k: 2, smooth: true, stack: { soft: 4, ink: 3, crease: 5 } }, text: 'Teile 2x, geglaettet, weiches Licht, dicke Tusche (aussen und an Tiefenkanten)' },
  C: { res: { k: 3, smooth: true, stack: { soft: 6, ink: 4, crease: 7 } }, text: 'wie B, 3x' },
  D: { res: { k: 3, smooth: true, stack: { soft: 6, ink: 4, crease: 7 }, prop: ROUND_PROP, recipe: roundRecipe }, text: 'wie C, neue Proportionen, runde Rezepte fuer Kopf, Haende und Waffe' },
  D2: { res: { k: 2, smooth: true, stack: { soft: 4, ink: 3, crease: 5 }, prop: ROUND_PROP, recipe: roundRecipe }, text: 'D in 2x (Aufloesung von B): Empfehlung' },
};

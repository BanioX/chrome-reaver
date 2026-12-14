/**
 * Core bases (Kern, reactor). reactor_mk1: chargeMax stays the stat base (100), no exo-frame yet (the ult button
 * stays hidden until a core carries `exo`). Texts: `w.<id>` and `w.<id>.desc`.
 */
import type { BaseDef } from '../core/types';
import { CORE_STATS } from './balance';

export const CORE_BASES: readonly BaseDef[] = [
  { id: 'reactor_mk1', slot: 'core', family: 'reactor', model: 'reactor_mk1', stats: { ...CORE_STATS.reactor_mk1 } },
];

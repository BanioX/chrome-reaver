/**
 * Baut die RunConfig für die Testarena aus Spielstand und Einstellungen (Hangar → Arena → Hangar).
 */
import type { SaveData, Settings } from '../core/save';
import type { RunConfig } from './run';
import { MELEE } from '../data/melee';
import { TEST_RUN } from '../data/arenas';
import { renderSettingsFrom } from '../render/renderer';

export interface ArenaRunOpts {
  seed?: number;
  bot?: boolean;
  /** Wellen laufen endlos (Vorführung, Stresstest) */
  loop?: boolean;
  stress?: number;
  hints?: boolean;
  onEnd?: RunConfig['onEnd'];
}

export function arenaRunConfig(save: SaveData | null, settings: Settings, o: ArenaRunOpts = {}): RunConfig {
  const seed = o.seed ?? Math.floor(Math.random() * 1e6);
  return {
    seed,
    level: { seed: seed % 9973, arena: TEST_RUN.arena },
    difficulty: save?.difficulty ?? 'normal',
    melee: MELEE[0],
    arena: { waves: TEST_RUN.waves, boss: o.loop ? undefined : TEST_RUN.boss, par: TEST_RUN.par, loop: o.loop },
    music: 'action',
    render: renderSettingsFrom(settings),
    bot: o.bot,
    stress: o.stress,
    keys: settings.keys,
    colorblind: settings.colorblind,
    hitstop: settings.hitstop,
    aimAssist: settings.aimAssist,
    touch: settings.touch,
    showFps: settings.showFps,
    prompts: settings.prompts,
    hints: o.hints,
    onEnd: o.onEnd,
  };
}

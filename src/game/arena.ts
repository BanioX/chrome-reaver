/**
 * Baut die RunConfig für die Testarena aus Spielstand und Einstellungen (Hangar → Arena → Hangar).
 */
import type { SaveData, Settings } from '../core/save';
import type { RunConfig } from './run';
import { kitOf } from '../core/starter';
import { fresh } from '../core/save';
import { TEST_RUN } from '../data/arenas';
import { renderSettingsFrom } from '../render/renderer';

/** Test elite (three-part bar) in the second wave of the test arena */
const ELITE_WAVE = { groups: [['gunner', 1, true], ['slasher', 2]] as [string, number, boolean?][] };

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
    kit: kitOf(save ?? fresh()),
    pity: save?.pity,
    arena: { waves: [...TEST_RUN.waves.slice(0, 1), ELITE_WAVE, ...TEST_RUN.waves.slice(1)], boss: o.loop ? undefined : TEST_RUN.boss, par: TEST_RUN.par, loop: o.loop },
    music: 'action',
    render: renderSettingsFrom(settings),
    bot: o.bot,
    stress: o.stress,
    keys: settings.keys,
    colorblind: settings.colorblind,
    hitstop: settings.hitstop,
    aimAssist: settings.aimAssist,
    autoCharged: settings.autoCharged,
    autoFire: settings.autoFire,
    rumble: settings.rumble,
    touch: settings.touch,
    showFps: settings.showFps,
    prompts: settings.prompts,
    hints: o.hints,
    onEnd: o.onEnd,
  };
}

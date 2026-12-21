/**
 * Builds the RunConfig of a mission session (workbench, ?play, ?bot, ?stress): the session of core plus the settings.
 */
import type { SaveData, Settings } from '../core/save';
import type { RunConfig, RunMode } from './run';
import { Session } from '../core/session';
import { renderSettingsFrom } from '../render/renderer';

export interface MissionOpts {
  mode?: RunMode;
  bot?: boolean;
  stress?: number;
  hints?: boolean;
  onSave?: RunConfig['onSave'];
  onEnd?: RunConfig['onEnd'];
}

/** Session for "Einsatz starten": continue a stored run at its room, else a new mission */
export function sessionFor(save: SaveData, seed?: number): Session {
  return Session.resume(save) ?? Session.start(save, seed !== undefined ? { seed } : {});
}

export function missionRunConfig(session: Session, settings: Settings, o: MissionOpts = {}): RunConfig {
  return {
    session,
    mode: o.mode ?? 'mission',
    render: renderSettingsFrom(settings),
    bot: o.bot,
    stress: o.stress,
    keys: settings.keys,
    colorblind: settings.colorblind,
    hitstop: settings.hitstop,
    aimAssist: settings.aimAssist,
    autoCharged: settings.autoCharged,
    autoFire: settings.autoFire,
    autoTarget: settings.autoTarget,
    guide: settings.guide,
    autopilot: settings.autopilot,
    touchAbility: settings.touchAbility,
    rumble: settings.rumble,
    touch: settings.touch,
    showFps: settings.showFps,
    prompts: settings.prompts,
    hints: o.hints,
    onSave: o.onSave,
    onEnd: o.onEnd,
  };
}

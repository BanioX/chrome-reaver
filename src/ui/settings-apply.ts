/**
 * Einstellungen wirken lassen: Sprache, Lautstärken, Vibration, Bildschirm-Klassen, Textgrösse,
 * und – falls ein Einsatz läuft – Darstellung, Spielgefühl, Touch-Layout und Tasten.
 */
import type { Settings } from '../core/save';
import { setLang } from '../i18n';
import { audio } from '../audio/audio';
import { setHaptics } from '../platform/storage';
import { renderSettingsFrom } from '../render/renderer';
import { setQualityPref } from '../render/quality';
import { touch } from '../input/touch';
import type { RunScene } from '../game/run';

export function applySettings(s: Settings, run?: RunScene | null): void {
  setLang(s.lang);
  audio.setVolumes(s.music, s.sfx, s.voice);
  setHaptics(s.vibration);
  const b = document.body.classList;
  b.toggle('noscan', !s.scanlines);
  b.toggle('calm', s.calm);
  b.toggle('cb', s.colorblind);
  document.documentElement.style.setProperty('--ui', String(s.textSize));
  document.documentElement.lang = s.lang === 'auto' ? (navigator.language.startsWith('de') ? 'de' : 'en') : s.lang;
  setQualityPref(s.quality);
  touch.layout = { ...s.touch };
  touch.apply();
  if (run?.world) {
    run.rend.settings = renderSettingsFrom(s);
    run.world.hitstopK = s.hitstop;
    run.world.assistK = s.aimAssist;
    run.world.autoCharged = s.autoCharged;
    run.cfg.autoFire = s.autoFire; run.cfg.rumble = s.rumble;
    run.cfg.autoTarget = s.autoTarget; run.cfg.guide = s.guide; run.cfg.touchAbility = s.touchAbility;
    touch.abSel = s.touchAbility;
    // ?bot (tests, trailer) stays a bot; the menu switch follows the setting
    if (s.autopilot !== !!run.cfg.autopilot && (s.autopilot || !!run.bot)) run.setAutopilot(s.autopilot); else run.controls();
    Object.assign(run.input2.keys, s.keys);
  }
}

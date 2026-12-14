import type { CapacitorConfig } from '@capacitor/cli';

/** Android/iOS: die Web-Version aus dist/ läuft in einer nativen Hülle. Spielstand zusätzlich in Preferences, Vibration über Haptics. */
const config: CapacitorConfig = {
  appId: 'app.chromereaver.game',
  appName: 'Chrome Reaver',
  webDir: 'dist',
  backgroundColor: '#070912',
  android: { allowMixedContent: false, captureInput: true, webContentsDebuggingEnabled: false },
  ios: { contentInset: 'never', scrollEnabled: false },
};
export default config;

import {registerPlugin} from '@capacitor/core';
import {isMobileApp} from './mobile-app';

/** The live pulse on the phone (LivePulsePlugin in apps/mobile). */
export interface PhonePulseStatus {
  enabled: boolean;
  /** `off`, `searching`, `connecting`, `connected`, `lost`. */
  state: 'off' | 'searching' | 'connecting' | 'connected' | 'lost';
  /** The band's Bluetooth name; empty — none found yet. */
  device: string;
  /** The latest pulse and when (ms); `0` — none yet. */
  bpm: number;
  at: number;
  /** The alarm's threshold the server told last. */
  threshold: number;
  /** Why it is not reading, in words; empty — nothing wrong. */
  error: string;
  /** "Nearby devices" (Bluetooth) allowed. */
  bluetooth: boolean;
  notifications: boolean;
  /** The alarm may cover the lock screen (Android 14 asks). */
  fullScreen: boolean;
  /** The alarm may open over another app in use. */
  overlay: boolean;
}

export interface LivePulsePlugin {
  status(): Promise<PhonePulseStatus>;
  configure(options: {enabled: boolean}): Promise<PhonePulseStatus>;
  /** Forgets the band found; it is looked for again. */
  forget(): Promise<PhonePulseStatus>;
  allowBluetooth(): Promise<void>;
  openFullScreen(): Promise<void>;
  openOverlay(): Promise<void>;
  testAlarm(): Promise<void>;
}

let plugin: LivePulsePlugin | null = null;

/**
 * The live pulse of the phone; `{plugin: null}` outside the app or in an app built before it.
 * Wrapped in an object: a Capacitor plugin answers any property, `then` too (see phoneVpn).
 */
export async function phonePulse(): Promise<{plugin: LivePulsePlugin | null}> {
  if (!isMobileApp()) {
    return {plugin: null};
  }
  plugin ??= registerPlugin<LivePulsePlugin>('LivePulse');
  try {
    await plugin.status();
    return {plugin};
  } catch {
    return {plugin: null};
  }
}

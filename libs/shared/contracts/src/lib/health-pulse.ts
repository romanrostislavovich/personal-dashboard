import {z} from 'zod';

/**
 * The live pulse: the band broadcasts it over Bluetooth ("Heart rate sharing"), the phone reads
 * it every second and raises the alarm itself; the server only passes the latest reading on to
 * the open dashboards. Nothing of it is stored (docs/proposals/live-pulse.md).
 */

/** The pulse alarm's threshold when the owner set none. */
export const PULSE_ALARM_DEFAULT = 170;
export const PULSE_ALARM_MIN = 100;
export const PULSE_ALARM_MAX = 230;
/** How long the pulse must stay above the threshold: a single spike is not an alarm. */
export const PULSE_ALARM_HOLD_SECONDS = 12;
/** An alarm again only once the pulse fell this far below the threshold. */
export const PULSE_ALARM_RESET_BPM = 10;
/** A reading older than this is "no signal" on the page. */
export const PULSE_STALE_SECONDS = 15;

export const pulseAlarmSchema = z
  .number()
  .int()
  .min(PULSE_ALARM_MIN)
  .max(PULSE_ALARM_MAX);

/** What the phone sends: a reading, or `bpm: null` — the band is out of reach. */
export const livePulseInputSchema = z.object({
  bpm: z.number().int().min(20).max(250).nullable(),
  /** When the band measured it (ms since the epoch, the phone's clock). */
  at: z.number().int().positive(),
  /** The phone raised the alarm with this reading. */
  alarm: z.boolean().default(false),
});
export type LivePulseInput = z.input<typeof livePulseInputSchema>;
/** A reading as the server has it after the validation. */
export type LivePulseReading = z.output<typeof livePulseInputSchema>;

/** The server's answer to the phone. */
export interface LivePulseAnswer {
  threshold: number;
  /** A dashboard is open: the phone sends every 2 s, otherwise every 30 s. */
  watching: boolean;
}

/** The latest reading, as the page shows it. */
export interface LivePulse {
  /** `null` — no signal (the band is out of reach, or nothing came yet). */
  bpm: number | null;
  /** When it was measured (ISO); `null` — never. */
  at: string | null;
  threshold: number;
  /** The alarm is on: raised by the phone, the pulse not yet below threshold − 10. */
  alarm: boolean;
}

/** Whether a reading is too old to be shown as the pulse now. */
export function pulseStale(pulse: LivePulse, now = Date.now()): boolean {
  return (
    pulse.bpm === null ||
    pulse.at === null ||
    now - Date.parse(pulse.at) > PULSE_STALE_SECONDS * 1000
  );
}

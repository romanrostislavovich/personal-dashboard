import {Inject, Injectable} from '@nestjs/common';
import {DB, Database, RealtimeService, UsersService} from '@pd/api-core';
import {
  LivePulse,
  LivePulseAnswer,
  LivePulseReading,
  PULSE_ALARM_DEFAULT,
  PULSE_ALARM_RESET_BPM,
} from '@pd/contracts';
import {eq} from 'drizzle-orm';
import {healthProfiles} from '../health.schema';
import {bandMessages} from './band.messages';

/** A reading from the future by more than this is the phone's clock, not the band's: now. */
const CLOCK_SKEW_MS = 60_000;

/**
 * The live pulse (docs/proposals/live-pulse.md): the phone reads the band over Bluetooth, raises
 * the alarm itself and passes each reading on here. Nothing is written to the database — the
 * latest reading of each user stays in memory (one API instance) and goes to the open dashboards
 * as a realtime event; the alarm's rise goes there as a notification that stays on the desktop.
 */
@Injectable()
export class LivePulseService {
  private readonly latest = new Map<string, LivePulse>();

  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly realtime: RealtimeService,
    private readonly users: UsersService,
  ) {}

  async ingest(
    userId: string,
    reading: LivePulseReading,
  ): Promise<LivePulseAnswer> {
    const threshold = await this.threshold(userId);
    const before = this.latest.get(userId);
    const at = new Date(Math.min(reading.at, Date.now() + CLOCK_SKEW_MS));
    // The alarm holds until the pulse is well below the threshold (or the band is gone).
    const alarm =
      reading.bpm !== null &&
      (reading.alarm ||
        (!!before?.alarm && reading.bpm >= threshold - PULSE_ALARM_RESET_BPM));
    const pulse: LivePulse = {
      bpm: reading.bpm,
      at: at.toISOString(),
      threshold,
      alarm,
    };
    this.latest.set(userId, pulse);
    this.realtime.emit(userId, {type: 'pulse', ...pulse});
    if (alarm && !before?.alarm && reading.bpm !== null) {
      await this.notifyAlarm(userId, reading.bpm, threshold);
    }
    return {threshold, watching: this.realtime.isConnected(userId)};
  }

  /** The latest reading; never one — no signal. */
  async current(userId: string): Promise<LivePulse> {
    return (
      this.latest.get(userId) ?? {
        bpm: null,
        at: null,
        threshold: await this.threshold(userId),
        alarm: false,
      }
    );
  }

  private async threshold(userId: string): Promise<number> {
    const [row] = await this.db
      .select({pulseAlarm: healthProfiles.pulseAlarm})
      .from(healthProfiles)
      .where(eq(healthProfiles.userId, userId));
    return row?.pulseAlarm ?? PULSE_ALARM_DEFAULT;
  }

  /** The phone has its own alarm; this one is for the computer (and an open page). */
  private async notifyAlarm(
    userId: string,
    bpm: number,
    threshold: number,
  ): Promise<void> {
    const text = bandMessages((await this.users.findById(userId))?.locale);
    this.realtime.emit(userId, {
      type: 'notification',
      title: text.pulseAlarm.title(bpm),
      body: text.pulseAlarm.body(threshold),
      source: 'health',
      route: '/health/band',
      urgent: true,
    });
  }
}

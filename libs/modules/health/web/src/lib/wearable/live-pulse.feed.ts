import {computed, DestroyRef, inject, Injectable, signal} from '@angular/core';
import {LivePulse, pulseStale} from '@pd/contracts';
import {RealtimeClient} from '@pd/web-core';
import {HealthApi} from '../health.api';

/** How often "how long ago" and the "no signal" state are counted again. */
const TICK_MS = 1_000;

/**
 * The live pulse for the pages: the latest reading from the server, then every reading the phone
 * passes on (realtime events `pulse`). One per page that shows it; stops with it.
 */
@Injectable()
export class LivePulseFeed {
  private readonly first = inject(HealthApi).livePulse();
  private readonly pushed = signal<LivePulse | null>(null);
  private readonly now = signal(Date.now());

  /** The latest reading; `undefined` — not loaded yet. */
  readonly pulse = computed<LivePulse | undefined>(
    () =>
      this.pushed() ?? (this.first.hasValue() ? this.first.value() : undefined),
  );
  /** No reading of the last seconds: the band is off, out of reach or not shared. */
  readonly stale = computed(() => {
    const pulse = this.pulse();
    return !pulse || pulseStale(pulse, this.now());
  });
  /** Seconds since the latest reading; `null` — never one. */
  readonly secondsAgo = computed(() => {
    const at = this.pulse()?.at;
    return at
      ? Math.max(0, Math.round((this.now() - Date.parse(at)) / 1000))
      : null;
  });
  /** Red: the alarm is on, or the pulse is at the threshold now. */
  readonly high = computed(() => {
    const pulse = this.pulse();
    return (
      !!pulse &&
      !this.stale() &&
      (pulse.alarm || (pulse.bpm ?? 0) >= pulse.threshold)
    );
  });

  constructor() {
    const subscription = inject(RealtimeClient).events$.subscribe(event => {
      if (event.type === 'pulse') {
        const {type: _type, ...pulse} = event;
        this.pushed.set(pulse);
      }
    });
    const tick = setInterval(() => this.now.set(Date.now()), TICK_MS);
    inject(DestroyRef).onDestroy(() => {
      subscription.unsubscribe();
      clearInterval(tick);
    });
  }
}

import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatIconModule} from '@angular/material/icon';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {TranslocoPipe} from '@jsverse/transloco';
import {LivePulsePlugin, phonePulse, PhonePulseStatus} from '@pd/web-core';

/** The card reads the phone's state this often (and on coming back from Android's settings). */
const POLL_MS = 3_000;

/**
 * Settings → Devices, in the Android app: the live pulse from the band over Bluetooth and its
 * alarm. On or off, the band found and its pulse now, what Android still has to allow for an
 * alarm that cannot be missed, a test of the alarm, and "look for another band".
 */
@Component({
  selector: 'pd-live-pulse-device',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatSlideToggleModule,
    TranslocoPipe,
  ],
  template: `
    @if (status(); as s) {
      <mat-card appearance="outlined">
        <mat-card-header>
          <mat-icon mat-card-avatar>monitor_heart</mat-icon>
          <mat-card-title>{{
            'health.band.live.device.title' | transloco
          }}</mat-card-title>
          <mat-card-subtitle>{{
            'health.band.live.device.hint' | transloco
          }}</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content class="content">
          <mat-slide-toggle
            [checked]="s.enabled"
            [disabled]="busy()"
            (change)="setEnabled($event.checked)"
          >
            {{
              'health.band.live.device.enable'
                | transloco: {threshold: s.threshold}
            }}
          </mat-slide-toggle>

          @if (!s.bluetooth) {
            <div class="need">
              <span>{{
                'health.band.live.device.needBluetooth' | transloco
              }}</span>
              <button matButton="tonal" (click)="call('allowBluetooth')">
                {{ 'health.band.live.device.allow' | transloco }}
              </button>
            </div>
          }
          @if (!s.notifications) {
            <div class="need">
              <span>{{
                'health.band.live.device.needNotifications' | transloco
              }}</span>
              <button matButton="tonal" (click)="call('allowBluetooth')">
                {{ 'health.band.live.device.allow' | transloco }}
              </button>
            </div>
          }
          @if (!s.fullScreen) {
            <div class="need">
              <span>{{
                'health.band.live.device.needFullScreen' | transloco
              }}</span>
              <button matButton="tonal" (click)="call('openFullScreen')">
                {{ 'health.band.live.device.allow' | transloco }}
              </button>
            </div>
          }
          @if (!s.overlay) {
            <div class="need">
              <span>{{
                'health.band.live.device.needOverlay' | transloco
              }}</span>
              <button matButton="tonal" (click)="call('openOverlay')">
                {{ 'health.band.live.device.allow' | transloco }}
              </button>
            </div>
          }

          @if (s.enabled) {
            <p class="state">
              <b>{{
                'health.band.live.device.states.' + s.state | transloco
              }}</b>
              @if (s.device) {
                · {{ s.device }}
              }
              @if (s.state === 'connected' && s.bpm) {
                · {{ s.bpm }} {{ 'health.band.live.bpm' | transloco }}
              }
            </p>
            @if (s.error) {
              <p class="warn">{{ s.error }}</p>
            }
          }

          <div class="actions">
            <button matButton="tonal" (click)="call('testAlarm')">
              <mat-icon>notifications_active</mat-icon>
              {{ 'health.band.live.device.test' | transloco }}
            </button>
            @if (s.enabled && s.device) {
              <button matButton (click)="forget()">
                {{ 'health.band.live.device.forget' | transloco }}
              </button>
            }
          </div>
          <p class="hint">{{ 'health.band.live.device.about' | transloco }}</p>
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: `
    .content {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .need {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 12px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .state {
      margin: 0;
    }
    .hint {
      color: var(--mat-sys-on-surface-variant);
    }
    .warn {
      color: var(--mat-sys-error);
    }
  `,
})
export class LivePulseDeviceComponent implements OnInit {
  protected readonly status = signal<PhonePulseStatus | null>(null);
  protected readonly busy = signal(false);
  private plugin: LivePulsePlugin | null = null;
  private readonly destroyRef = inject(DestroyRef);

  async ngOnInit(): Promise<void> {
    this.plugin = (await phonePulse()).plugin;
    if (!this.plugin) {
      return;
    }
    await this.read();
    const poll = setInterval(() => void this.read(), POLL_MS);
    const onVisible = () => {
      if (!document.hidden) {
        void this.read();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    this.destroyRef.onDestroy(() => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
    });
  }

  protected async setEnabled(enabled: boolean): Promise<void> {
    if (!this.plugin) {
      return;
    }
    this.busy.set(true);
    try {
      if (enabled && !this.status()?.bluetooth) {
        await this.plugin.allowBluetooth();
      }
      this.status.set(await this.plugin.configure({enabled}));
    } finally {
      this.busy.set(false);
    }
  }

  protected async forget(): Promise<void> {
    if (this.plugin) {
      this.status.set(await this.plugin.forget());
    }
  }

  protected async call(
    method: 'allowBluetooth' | 'openFullScreen' | 'openOverlay' | 'testAlarm',
  ): Promise<void> {
    await this.plugin?.[method]();
    await this.read();
  }

  private async read(): Promise<void> {
    try {
      const status = await this.plugin?.status();
      if (status) {
        this.status.set(status);
      }
    } catch {
      // The app went to the background mid-call: the next poll reads it.
    }
  }
}

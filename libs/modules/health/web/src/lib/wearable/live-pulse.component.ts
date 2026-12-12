import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatIconModule} from '@angular/material/icon';
import {RouterLink} from '@angular/router';
import {TranslocoPipe} from '@jsverse/transloco';
import {LivePulseFeed} from './live-pulse.feed';

/**
 * The live pulse from the band (Bluetooth through the phone): the number, how fresh it is,
 * red above the alarm's threshold, "no signal" when nothing came in the last seconds. On
 * Health → Band and as a home widget (`compact`).
 */
@Component({
  selector: 'pd-live-pulse',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [LivePulseFeed],
  imports: [
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    RouterLink,
    TranslocoPipe,
  ],
  template: `
    <mat-card appearance="outlined" [class.high]="feed.high()">
      <mat-card-content class="content">
        <mat-icon class="heart" [class.beating]="!feed.stale()">
          favorite
        </mat-icon>
        <div class="main">
          <span class="label">{{ 'health.band.live.title' | transloco }}</span>
          @if (feed.pulse(); as p) {
            @if (feed.stale()) {
              <span class="value muted">{{
                'health.band.live.noSignal' | transloco
              }}</span>
              <span class="hint">
                @if (feed.secondsAgo(); as ago) {
                  @let s = since(ago);
                  {{ 'health.band.live.ago.' + s.unit | transloco: {n: s.n} }}
                } @else {
                  {{ 'health.band.live.never' | transloco }}
                }
              </span>
            } @else {
              <span class="value" aria-live="polite">
                {{ p.bpm }}
                <small>{{ 'health.band.live.bpm' | transloco }}</small>
              </span>
              <span class="hint">
                @if (p.alarm) {
                  <b>{{
                    'health.band.live.alarm'
                      | transloco: {threshold: p.threshold}
                  }}</b>
                } @else {
                  {{
                    'health.band.live.threshold'
                      | transloco: {threshold: p.threshold}
                  }}
                }
              </span>
            }
          }
        </div>
      </mat-card-content>
      @if (!compact()) {
        <mat-card-actions align="end">
          <a matButton routerLink="/health/profile">{{
            'health.band.live.setThreshold' | transloco
          }}</a>
          <a
            matButton
            routerLink="/settings"
            [queryParams]="{tab: 'devices'}"
            >{{ 'health.band.live.setup' | transloco }}</a
          >
        </mat-card-actions>
      } @else {
        <mat-card-actions align="end">
          <a matButton routerLink="/health/band">{{
            'health.band.widget.open' | transloco
          }}</a>
        </mat-card-actions>
      }
    </mat-card>
  `,
  styles: `
    .content {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .main {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .label,
    .hint {
      color: var(--mat-sys-on-surface-variant);
    }
    .value {
      font: var(--mat-sys-display-small);
      font-variant-numeric: tabular-nums;
    }
    .value small {
      font: var(--mat-sys-title-medium);
      color: var(--mat-sys-on-surface-variant);
    }
    .muted {
      font: var(--mat-sys-headline-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .heart {
      width: 40px;
      height: 40px;
      font-size: 40px;
      color: var(--mat-sys-outline);
    }
    .heart.beating {
      color: var(--mat-sys-primary);
      animation: beat 1s ease-in-out infinite;
    }
    .high {
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    .high .heart,
    .high .hint,
    .high .label,
    .high .value small {
      color: var(--mat-sys-on-error-container);
    }
    @keyframes beat {
      0%,
      100% {
        transform: scale(1);
      }
      15% {
        transform: scale(1.15);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .heart.beating {
        animation: none;
      }
    }
  `,
})
export class LivePulseComponent {
  protected readonly feed = inject(LivePulseFeed);
  /** The home widget: no settings links. */
  readonly compact = input(false);

  /** "Last seen 12 s / 5 min / 3 h / 2 d ago": the unit and the number. */
  protected since(seconds: number): {unit: 's' | 'min' | 'h' | 'd'; n: number} {
    if (seconds < 60) {
      return {unit: 's', n: seconds};
    }
    if (seconds < 3600) {
      return {unit: 'min', n: Math.round(seconds / 60)};
    }
    if (seconds < 86_400) {
      return {unit: 'h', n: Math.round(seconds / 3600)};
    }
    return {unit: 'd', n: Math.round(seconds / 86_400)};
  }
}

import {DatePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {MatCardModule} from '@angular/material/card';
import {MatIconModule} from '@angular/material/icon';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {MusicSettings, ScrobbleSource} from '@pd/contracts';
import {firstValueFrom} from 'rxjs';
import {MusicApi} from './music.api';

/**
 * Where the plays come from: Last.fm or ListenBrainz, chosen explicitly. Only a connected
 * service can be chosen; the last sync of the chosen one and its error are shown here.
 */
@Component({
  selector: 'pd-scrobble-source',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatIconModule,
    TranslocoPipe,
  ],
  template: `
    @let s = settings();
    <mat-card appearance="outlined">
      <mat-card-header>
        <mat-card-title>{{
          'music.connect.source' | transloco
        }}</mat-card-title>
        <mat-card-subtitle>{{
          'music.connect.sourceHint' | transloco
        }}</mat-card-subtitle>
      </mat-card-header>
      <mat-card-content>
        <mat-button-toggle-group
          [value]="s.source"
          (change)="choose($event.value)"
          [disabled]="busy()"
          hideSingleSelectionIndicator
        >
          <mat-button-toggle value="lastfm" [disabled]="!s.lastfm.username"
            >Last.fm</mat-button-toggle
          >
          <mat-button-toggle
            value="listenbrainz"
            [disabled]="!s.listenbrainz.username"
            >ListenBrainz</mat-button-toggle
          >
        </mat-button-toggle-group>
        @if (!s.source) {
          <p class="hint">
            {{ 'music.connect.sourceNotConnected' | transloco }}
          </p>
        } @else {
          @if (s.lastSyncedAt) {
            <p class="hint">
              {{ 'music.connect.synced' | transloco }}
              {{ s.lastSyncedAt | date: 'd MMM, HH:mm' }}
            </p>
          }
          @if (s.lastError) {
            <p class="error">{{ s.lastError }}</p>
          }
        }
      </mat-card-content>
      @if (s.source) {
        <mat-card-actions align="end">
          <button matButton (click)="sync()" [disabled]="busy()">
            <mat-icon>sync</mat-icon>
            {{ 'music.connect.syncNow' | transloco }}
          </button>
        </mat-card-actions>
      }
    </mat-card>
  `,
  styles: `
    mat-button-toggle-group {
      margin-top: 8px;
    }
    .hint {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
    }
    .error {
      color: var(--mat-sys-error);
      font: var(--mat-sys-body-small);
    }
  `,
})
export class ScrobbleSourceComponent {
  readonly settings = input.required<MusicSettings>();
  /** The source changed or was refreshed — time for the page to reload data. */
  readonly changed = output<void>();

  private readonly api = inject(MusicApi);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly busy = signal(false);

  async choose(source: ScrobbleSource): Promise<void> {
    await this.run(() => firstValueFrom(this.api.setSource(source)));
  }

  async sync(): Promise<void> {
    await this.run(() => firstValueFrom(this.api.sync()));
  }

  private async run(action: () => Promise<unknown>): Promise<void> {
    this.busy.set(true);
    try {
      await action();
    } catch {
      this.snackBar.open(
        this.transloco.translate('music.connect.error'),
        this.transloco.translate('core.actions.ok'),
        {duration: 6000},
      );
    } finally {
      this.busy.set(false);
      // Also after a failure: the toggle shows what the server has, not what was clicked.
      this.changed.emit();
    }
  }
}

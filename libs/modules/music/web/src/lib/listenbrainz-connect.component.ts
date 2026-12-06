import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {MusicSettings} from '@pd/contracts';
import {IntegrationGuideComponent, errorStatus} from '@pd/web-core';
import {firstValueFrom} from 'rxjs';
import {MusicApi} from './music.api';

/** Connecting ListenBrainz: a public profile, only its username. */
@Component({
  selector: 'pd-listenbrainz-connect',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    IntegrationGuideComponent,
    TranslocoPipe,
  ],
  template: `
    @let username = settings().listenbrainz.username;
    <mat-card appearance="outlined">
      <mat-card-header>
        <mat-card-title>ListenBrainz</mat-card-title>
        <mat-card-subtitle>{{
          'music.connect.listenbrainzDescription' | transloco
        }}</mat-card-subtitle>
      </mat-card-header>
      <mat-card-content>
        @if (username) {
          <p class="ok">
            <mat-icon inline>check_circle</mat-icon>
            {{ 'music.connect.connectedAs' | transloco }}
            <b>{{ username }}</b>
          </p>
        } @else {
          <p class="hint">
            {{ 'music.connect.listenbrainzHint' | transloco }}
          </p>
          <form class="form" [formGroup]="form" (ngSubmit)="connect()">
            <mat-form-field subscriptSizing="dynamic">
              <mat-label>{{
                'music.connect.listenbrainzUsername' | transloco
              }}</mat-label>
              <input matInput formControlName="username" autocomplete="off" />
            </mat-form-field>
            <button
              matButton="filled"
              type="submit"
              [disabled]="form.invalid || busy()"
            >
              {{ 'music.connect.connect' | transloco }}
            </button>
          </form>
        }
        <pd-integration-guide
          guide="music.guide.listenbrainz"
          [steps]="3"
          link="https://listenbrainz.org/"
        />
      </mat-card-content>
      @if (username) {
        <mat-card-actions align="end">
          <button matButton (click)="disconnect()" [disabled]="busy()">
            {{ 'music.connect.disconnect' | transloco }}
          </button>
        </mat-card-actions>
      }
    </mat-card>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .form button {
      align-self: flex-end;
    }
    .ok {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--mat-sys-primary);
    }
    .hint {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
    }
  `,
})
export class ListenbrainzConnectComponent {
  readonly settings = input.required<MusicSettings>();
  /** Connected or disconnected — time for the page to reload data. */
  readonly changed = output<void>();

  private readonly api = inject(MusicApi);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly busy = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['', Validators.required],
  });

  async connect(): Promise<void> {
    await this.run(() =>
      firstValueFrom(this.api.connectListenbrainz(this.form.getRawValue())),
    );
  }

  async disconnect(): Promise<void> {
    const question = this.transloco.translate(
      'music.connect.confirmDisconnectListenbrainz',
    );
    if (confirm(question)) {
      await this.run(() => firstValueFrom(this.api.disconnectListenbrainz()));
    }
  }

  private async run(action: () => Promise<unknown>): Promise<void> {
    this.busy.set(true);
    try {
      await action();
      this.changed.emit();
    } catch (error) {
      const key =
        errorStatus(error) === 400
          ? 'music.connect.invalid'
          : 'music.connect.error';
      this.snackBar.open(
        this.transloco.translate(key),
        this.transloco.translate('core.actions.ok'),
        {duration: 6000},
      );
    } finally {
      this.busy.set(false);
    }
  }
}

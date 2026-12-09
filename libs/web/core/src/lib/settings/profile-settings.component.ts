import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {MatAutocompleteModule} from '@angular/material/autocomplete';
import {
  deviceTimeZone,
  isValidTimeZone,
  Locale,
  SUPPORTED_LOCALES,
} from '@pd/contracts';
import {AuthService} from '../auth/auth.service';

/**
 * Name, language and time zone. The language changes the UI, notifications and AI answers (the
 * page reloads); the zone is the clock of reminders, "today" and the digest — chosen, not
 * followed from whatever device was opened last.
 */
@Component({
  selector: 'pd-profile-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
    TranslocoPipe,
  ],
  template: `
    <mat-card appearance="outlined">
      <mat-card-header>
        <mat-card-title>{{
          'core.settings.profile.title' | transloco
        }}</mat-card-title>
        <mat-card-subtitle>{{ auth.user()?.email }}</mat-card-subtitle>
      </mat-card-header>
      <mat-card-content>
        <form class="form" [formGroup]="form" (ngSubmit)="save()">
          <mat-form-field>
            <mat-label>{{
              'core.settings.profile.displayName' | transloco
            }}</mat-label>
            <input matInput formControlName="displayName" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>{{
              'core.settings.profile.language' | transloco
            }}</mat-label>
            <mat-select formControlName="locale">
              @for (locale of locales; track locale) {
                <mat-option [value]="locale">
                  {{ 'core.settings.languages.' + locale | transloco }}
                </mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field>
            <mat-label>{{
              'core.settings.profile.timeZone' | transloco
            }}</mat-label>
            <input
              matInput
              formControlName="timeZone"
              [matAutocomplete]="zones"
              autocomplete="off"
            />
            <mat-autocomplete #zones="matAutocomplete">
              @for (zone of zoneOptions(); track zone) {
                <mat-option [value]="zone">{{ zone }}</mat-option>
              }
            </mat-autocomplete>
            <mat-hint>{{
              'core.settings.profile.timeZoneHint' | transloco
            }}</mat-hint>
            @if (form.controls.timeZone.hasError('zone')) {
              <mat-error>{{
                'core.settings.profile.timeZoneUnknown' | transloco
              }}</mat-error>
            }
          </mat-form-field>
          @if (device !== form.controls.timeZone.value) {
            <button
              class="device"
              matButton
              type="button"
              (click)="useDeviceZone()"
            >
              {{ 'core.settings.profile.timeZoneDevice' | transloco }}
              {{ device }}
            </button>
          }
          <button
            matButton="filled"
            type="submit"
            [disabled]="form.invalid || saving()"
          >
            {{ 'core.settings.profile.save' | transloco }}
          </button>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding-top: 16px;
    }
    .form button {
      align-self: flex-end;
    }
    .form button.device {
      align-self: flex-start;
      margin-bottom: 8px;
    }
  `,
})
export class ProfileSettingsComponent {
  protected readonly auth = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly locales = SUPPORTED_LOCALES;
  /** The zone of this device: one tap makes it the user's. */
  protected readonly device = deviceTimeZone();
  protected readonly saving = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    displayName: ['', Validators.required],
    locale: ['en' as Locale],
    timeZone: ['', [Validators.required, knownZone]],
  });

  private readonly zoneText = toSignal(
    this.form.controls.timeZone.valueChanges,
    {initialValue: ''},
  );
  /** The zones whose name holds what is typed: `minsk` finds Europe/Minsk. */
  protected readonly zoneOptions = computed(() => {
    const text = this.zoneText().trim().toLowerCase();
    return ALL_ZONES.filter(zone => zone.toLowerCase().includes(text)).slice(
      0,
      ZONE_OPTIONS_MAX,
    );
  });

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (user) {
        this.form.setValue({
          displayName: user.displayName,
          locale: user.locale as Locale,
          timeZone: user.timeZone ?? this.device,
        });
      }
    });
  }

  protected useDeviceZone(): void {
    this.form.controls.timeZone.setValue(this.device);
    this.form.markAsDirty();
  }

  async save(): Promise<void> {
    this.saving.set(true);
    try {
      await this.auth.updateProfile(this.form.getRawValue());
      this.snackBar.open(
        this.transloco.translate('core.settings.profile.saved'),
        this.transloco.translate('core.actions.ok'),
        {
          duration: 3000,
        },
      );
    } finally {
      this.saving.set(false);
    }
  }
}

/**
 * The zones the browser knows (`Europe/Minsk`…), for the field's suggestions. Chrome lists Kyiv
 * only by its old name: the new one is added, so that typing "kyiv" finds it.
 */
const ALL_ZONES: readonly string[] = [
  ...new Set([...Intl.supportedValuesOf('timeZone'), 'Europe/Kyiv']),
]
  .filter(isValidTimeZone)
  .sort();
const ZONE_OPTIONS_MAX = 50;

function knownZone(control: AbstractControl<string>): ValidationErrors | null {
  return !control.value || isValidTimeZone(control.value) ? null : {zone: true};
}

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {TranslocoPipe} from '@jsverse/transloco';
import {MovieKind, MovieSearchResult, MovieTitle} from '@pd/contracts';
import {firstValueFrom} from 'rxjs';
import {MovieSearchComponent} from './movie-search.component';
import {MoviesApi} from './movies.api';
import {RatingInputComponent} from './rating-input.component';
import {today} from './today';

const ACTIONS = [{id: 'pick', icon: 'add', labelKey: 'movies.add.pick'}];
/** As the contract takes it. */
const MIN_YEAR = 1870;
const MAX_YEAR = 2100;

export interface AddDialogData {
  /** Without TMDB there is nothing to search in: the title is typed in at once. */
  tmdb: boolean;
}

/**
 * A film or a show watched away from the browser (a cinema, a TV): found in TMDB or typed in by
 * hand, then the day, the rating and a note. Closes with the title once it is saved.
 */
@Component({
  selector: 'pd-add-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MovieSearchComponent,
    RatingInputComponent,
    TranslocoPipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ 'movies.add.title' | transloco }}</h2>
    <mat-dialog-content>
      @if (step() === 'search') {
        <pd-movie-search [actions]="actions" (picked)="pick($event.result)" />
        <button matButton type="button" (click)="manual.set(true)">
          <mat-icon>edit</mat-icon> {{ 'movies.add.manual' | transloco }}
        </button>
      } @else {
        @if (picked(); as film) {
          <p class="picked">
            {{ film.title }}
            @if (film.year) {
              <span class="sub">({{ film.year }})</span>
            }
          </p>
        } @else {
          <mat-button-toggle-group
            [attr.aria-label]="'movies.add.kind' | transloco"
            [value]="kind()"
            (change)="kind.set($event.value)"
          >
            <mat-button-toggle value="movie">{{
              'movies.film' | transloco
            }}</mat-button-toggle>
            <mat-button-toggle value="tv">{{
              'movies.show' | transloco
            }}</mat-button-toggle>
          </mat-button-toggle-group>
          <div class="row">
            <mat-form-field class="name" subscriptSizing="dynamic">
              <mat-label>{{ 'movies.add.name' | transloco }}</mat-label>
              <input
                matInput
                required
                maxlength="200"
                autocomplete="off"
                [(ngModel)]="name"
              />
            </mat-form-field>
            <mat-form-field class="year" subscriptSizing="dynamic">
              <mat-label>{{ 'movies.add.year' | transloco }}</mat-label>
              <input
                matInput
                type="number"
                [min]="minYear"
                [max]="maxYear"
                [(ngModel)]="year"
              />
            </mat-form-field>
          </div>
        }
        <mat-form-field subscriptSizing="dynamic">
          <mat-label>{{ 'movies.add.watchedOn' | transloco }}</mat-label>
          <input
            matInput
            type="date"
            required
            [max]="today"
            [(ngModel)]="watchedOn"
          />
        </mat-form-field>
        <p class="label">{{ 'movies.dialog.rating' | transloco }}</p>
        <pd-rating-input [(rating)]="rating" />
        <mat-form-field class="note" subscriptSizing="dynamic">
          <mat-label>{{ 'movies.dialog.note' | transloco }}</mat-label>
          <textarea
            matInput
            rows="3"
            maxlength="2000"
            [(ngModel)]="note"
          ></textarea>
        </mat-form-field>
        @if (failed()) {
          <p class="error" role="alert">
            {{ 'movies.errors.generic' | transloco }}
          </p>
        }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      @if (tmdb && step() === 'details') {
        <button matButton type="button" (click)="back()">
          {{ 'movies.add.back' | transloco }}
        </button>
      }
      <button matButton type="button" mat-dialog-close>
        {{ 'core.actions.cancel' | transloco }}
      </button>
      @if (step() === 'details') {
        <button
          matButton="filled"
          type="button"
          [disabled]="!valid() || busy()"
          (click)="save()"
        >
          {{ 'core.actions.save' | transloco }}
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: `
    .picked {
      margin: 0 0 16px;
      font: var(--mat-sys-title-medium);
    }
    .sub {
      color: var(--mat-sys-on-surface-variant);
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin: 16px 0;
    }
    .name {
      flex: 1 1 220px;
    }
    .year {
      flex: 0 1 110px;
    }
    .label {
      margin: 12px 0 4px;
      font: var(--mat-sys-label-large);
    }
    .note {
      width: 100%;
      margin-top: 16px;
    }
    .error {
      color: var(--mat-sys-error);
    }
  `,
})
export class AddDialog {
  private readonly api = inject(MoviesApi);
  private readonly ref = inject(MatDialogRef<AddDialog, MovieTitle>);

  protected readonly tmdb = inject<AddDialogData>(MAT_DIALOG_DATA).tmdb;
  protected readonly actions = ACTIONS;
  protected readonly minYear = MIN_YEAR;
  protected readonly maxYear = MAX_YEAR;
  protected readonly today = today();

  /** The title found in TMDB; `null` — not picked, or typed in by hand. */
  protected readonly picked = signal<MovieSearchResult | null>(null);
  protected readonly manual = signal(!this.tmdb);
  protected readonly step = computed(() =>
    this.picked() || this.manual() ? 'details' : 'search',
  );

  protected readonly kind = signal<MovieKind>('movie');
  protected readonly name = signal('');
  protected readonly year = signal<number | null>(null);
  protected readonly watchedOn = signal(this.today);
  protected readonly rating = signal<number | null>(null);
  protected readonly note = signal('');

  protected readonly busy = signal(false);
  protected readonly failed = signal(false);

  protected readonly valid = computed(() => {
    const day = this.watchedOn();
    const year = this.year();
    const yearFits =
      year === null ||
      (Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR);
    return (
      !!day &&
      day <= this.today &&
      (!!this.picked() || (!!this.name().trim() && yearFits))
    );
  });

  pick(film: MovieSearchResult): void {
    this.picked.set(film);
  }

  back(): void {
    this.picked.set(null);
    this.manual.set(false);
    this.failed.set(false);
  }

  async save(): Promise<void> {
    this.busy.set(true);
    this.failed.set(false);
    try {
      this.ref.close(await firstValueFrom(this.request()));
    } catch {
      this.failed.set(true);
    } finally {
      this.busy.set(false);
    }
  }

  private request() {
    const seen = {
      watchedOn: this.watchedOn(),
      rating: this.rating(),
      note: this.note().trim() || null,
    };
    const film = this.picked();
    return film
      ? this.api.add({
          tmdbId: film.tmdbId,
          kind: film.kind,
          wanted: false,
          ...seen,
        })
      : this.api.addManual({
          kind: this.kind(),
          title: this.name().trim(),
          year: this.year(),
          ...seen,
        });
  }
}

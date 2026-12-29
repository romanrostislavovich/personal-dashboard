import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {TranslocoPipe} from '@jsverse/transloco';
import {MovieTitle, MovieTitleUpdate} from '@pd/contracts';
import {firstValueFrom} from 'rxjs';
import {MoviesApi} from './movies.api';
import {RatingInputComponent} from './rating-input.component';
import {today} from './today';

/**
 * A film or a show: the rating (1–10), a note, seen or not, in the list to watch or not. The
 * list under it reloads when it closes, whatever was changed.
 */
@Component({
  selector: 'pd-title-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    RatingInputComponent,
    TranslocoPipe,
  ],
  template: `
    @let t = title();
    <h2 mat-dialog-title>
      {{ t.title }}
      @if (t.year) {
        <span class="year">({{ t.year }})</span>
      }
    </h2>
    <mat-dialog-content>
      @if (t.originalTitle) {
        <p class="sub">{{ t.originalTitle }}</p>
      }
      @if (t.genres.length) {
        <p class="sub">{{ t.genres.join(', ') }}</p>
      }
      @if (t.watchedOn) {
        <mat-form-field class="date" subscriptSizing="dynamic">
          <mat-label>{{ 'movies.add.watchedOn' | transloco }}</mat-label>
          <input
            matInput
            type="date"
            required
            [max]="today"
            [(ngModel)]="watchedOn"
          />
        </mat-form-field>
      }
      <p class="label">{{ 'movies.dialog.rating' | transloco }}</p>
      <pd-rating-input [(rating)]="rating" />
      <mat-form-field class="note" subscriptSizing="dynamic">
        <mat-label>{{ 'movies.dialog.note' | transloco }}</mat-label>
        <textarea
          matInput
          rows="4"
          maxlength="2000"
          [(ngModel)]="note"
        ></textarea>
      </mat-form-field>
      <div class="actions">
        @if (t.watchedOn) {
          <button matButton (click)="patch({watchedOn: null})">
            <mat-icon>undo</mat-icon> {{ 'movies.dialog.notSeen' | transloco }}
          </button>
        } @else {
          <button matButton="tonal" (click)="patch({watchedOn: today})">
            <mat-icon>check</mat-icon> {{ 'movies.dialog.seen' | transloco }}
          </button>
        }
        @if (!t.watchedOn) {
          <button matButton (click)="patch({wanted: !t.wantedAt})">
            <mat-icon>{{
              t.wantedAt ? 'bookmark_remove' : 'bookmark_add'
            }}</mat-icon>
            {{
              (t.wantedAt ? 'movies.dialog.unwant' : 'movies.dialog.want')
                | transloco
            }}
          </button>
        }
        <button matButton class="danger" (click)="remove()">
          <mat-icon>delete</mat-icon> {{ 'movies.dialog.remove' | transloco }}
        </button>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton mat-dialog-close>
        {{ 'core.actions.cancel' | transloco }}
      </button>
      <button matButton="filled" [disabled]="busy()" (click)="save()">
        {{ 'core.actions.save' | transloco }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .year,
    .sub {
      color: var(--mat-sys-on-surface-variant);
    }
    .date {
      margin-top: 12px;
    }
    .label {
      margin: 12px 0 4px;
      font: var(--mat-sys-label-large);
    }
    .note {
      width: 100%;
      margin-top: 16px;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 12px;
    }
    .danger {
      color: var(--mat-sys-error);
    }
  `,
})
export class TitleDialog {
  private readonly api = inject(MoviesApi);
  private readonly ref = inject(MatDialogRef<TitleDialog>);

  protected readonly title = signal(inject<MovieTitle>(MAT_DIALOG_DATA));
  protected readonly today = today();
  protected readonly rating = signal<number | null>(this.title().rating);
  /** The day it was seen, changed here; kept with "Save". */
  protected watchedOn = this.title().watchedOn ?? '';
  protected note = this.title().note ?? '';
  protected readonly busy = signal(false);

  async patch(patch: MovieTitleUpdate): Promise<void> {
    const title = await firstValueFrom(this.api.update(this.title().id, patch));
    this.title.set(title);
    this.watchedOn = title.watchedOn ?? '';
  }

  async save(): Promise<void> {
    this.busy.set(true);
    try {
      const day = this.watchedOn;
      // A day cleared, or not come yet, changes nothing: "Not seen" has its own button.
      const newDay =
        !!this.title().watchedOn &&
        !!day &&
        day <= this.today &&
        day !== this.title().watchedOn;
      await this.patch({
        rating: this.rating(),
        note: this.note.trim() || null,
        ...(newDay ? {watchedOn: day} : {}),
      });
      this.ref.close();
    } finally {
      this.busy.set(false);
    }
  }

  async remove(): Promise<void> {
    await firstValueFrom(this.api.remove(this.title().id));
    this.ref.close();
  }
}

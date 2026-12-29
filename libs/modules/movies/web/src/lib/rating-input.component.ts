import {ChangeDetectionStrategy, Component, model} from '@angular/core';
import {TranslocoPipe} from '@jsverse/transloco';

const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** The rating 1–10 as a row of circles; the chosen one clicked again takes it back. */
@Component({
  selector: 'pd-rating-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoPipe],
  template: `
    <div
      class="ratings"
      role="radiogroup"
      [attr.aria-label]="'movies.dialog.rating' | transloco"
    >
      @for (n of ratings; track n) {
        <button
          type="button"
          class="rate"
          role="radio"
          [class.on]="(rating() ?? 0) >= n"
          [attr.aria-checked]="rating() === n"
          (click)="rating.set(rating() === n ? null : n)"
        >
          {{ n }}
        </button>
      }
    </div>
  `,
  styles: `
    .ratings {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .rate {
      width: 36px;
      height: 36px;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 50%;
      background: none;
      color: inherit;
      font: var(--mat-sys-label-large);
      cursor: pointer;
    }
    .rate.on {
      border-color: var(--mat-sys-primary);
      background: var(--mat-sys-primary);
      color: var(--mat-sys-on-primary);
    }
  `,
})
export class RatingInputComponent {
  readonly rating = model.required<number | null>();
  protected readonly ratings = RATINGS;
}

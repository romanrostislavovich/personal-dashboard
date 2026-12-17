import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {toSignal} from '@angular/core/rxjs-interop';
import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {Quest} from '@pd/contracts';

/** One quest: what to do, how far along, its XP; an active one can be skipped. */
@Component({
  selector: 'pd-quest-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, TranslocoPipe],
  template: `
    @let q = quest();
    <div class="card" [class.done]="q.status === 'done'">
      <span class="icon" aria-hidden="true">{{ q.icon }}</span>
      <div class="body">
        <div class="head">
          <span class="title">{{ q.title }}</span>
          <span class="xp">+{{ q.xp }} XP</span>
        </div>
        <p class="description">{{ q.description }}</p>
        @if (q.status === 'done') {
          <span class="state">
            <mat-icon inline>check_circle</mat-icon>
            {{ 'achievements.quests.done' | transloco }}
          </span>
        } @else if (q.direction === 'below') {
          <!-- Judged once the day is over: no bar to fill. -->
          <span class="state muted">{{
            'achievements.quests.below'
              | transloco: {value: format()(q.progress)}
          }}</span>
        } @else {
          <div
            class="bar"
            role="progressbar"
            aria-valuemin="0"
            [attr.aria-valuenow]="q.progress"
            [attr.aria-valuemax]="q.target"
            [attr.aria-label]="q.title"
          >
            <span [style.width.%]="percent()"></span>
          </div>
          <span class="state muted"
            >{{ format()(q.progress) }} / {{ format()(q.target) }} ·
            {{ 'achievements.quests.difficulty.' + q.difficulty | transloco }}
          </span>
        }
      </div>
      @if (q.status === 'active') {
        <button
          matIconButton
          [attr.aria-label]="'achievements.quests.skip' | transloco"
          [title]="'achievements.quests.skip' | transloco"
          [disabled]="busy()"
          (click)="skip.emit(q.id)"
        >
          <mat-icon>close</mat-icon>
        </button>
      }
    </div>
  `,
  styles: `
    .card {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 14px 16px;
      border: 1px solid var(--pd-border);
      border-radius: var(--pd-radius);
      background: var(--pd-card);
    }
    .card.done {
      border-color: color-mix(
        in srgb,
        var(--mat-sys-primary) 45%,
        var(--pd-border)
      );
    }
    .icon {
      font-size: 1.6rem;
      line-height: 1;
    }
    .body {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .head {
      display: flex;
      align-items: baseline;
      gap: 8px;
    }
    .title {
      font: 700 1rem / 1.3 var(--pd-font-heading);
      margin-right: auto;
    }
    .xp {
      font: 600 0.75rem / 1 var(--pd-font);
      color: var(--mat-sys-primary);
      white-space: nowrap;
    }
    .description {
      margin: 0;
      font: 0.9rem / 1.35 var(--pd-font);
    }
    .bar {
      height: 6px;
      border-radius: 3px;
      background: color-mix(
        in srgb,
        var(--mat-sys-on-surface) 10%,
        transparent
      );
      overflow: hidden;
    }
    .bar span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--pd-gradient);
    }
    .state {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font: 600 0.8rem / 1.3 var(--pd-font);
      color: var(--mat-sys-primary);
    }
    .state.muted {
      font-weight: 400;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class QuestCardComponent {
  readonly quest = input.required<Quest>();
  /** Another action of the page runs: no second skip meanwhile. */
  readonly busy = input(false);
  readonly skip = output<string>();

  /** Numbers as the server writes {target} in the description: by the language, one decimal. */
  private readonly lang = toSignal(inject(TranslocoService).langChanges$);
  protected readonly format = computed(() => {
    const formatter = new Intl.NumberFormat(this.lang(), {
      maximumFractionDigits: 1,
    });
    return (value: number) => formatter.format(value);
  });

  protected readonly percent = computed(() => {
    const {progress, target} = this.quest();
    return target > 0
      ? Math.min(100, Math.round((progress / target) * 100))
      : 0;
  });
}

import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {TranslocoPipe} from '@jsverse/transloco';
import {Achievement} from '@pd/contracts';
import {AchievementCardComponent} from './achievement-card.component';

/**
 * Removed achievements the owner earned: collapsed, with an arrow that says it opens; they still
 * count in the level.
 */
@Component({
  selector: 'pd-achievements-archive',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslocoPipe, AchievementCardComponent],
  template: `
    <details class="archive">
      <summary>
        <mat-icon class="arrow" aria-hidden="true">chevron_right</mat-icon>
        {{ 'achievements.archive' | transloco }}
        <span class="count">{{ achievements().length }}</span>
      </summary>
      <p class="note">{{ 'achievements.archiveNote' | transloco }}</p>
      <div class="grid">
        @for (achievement of achievements(); track achievement.id) {
          <pd-achievement-card [achievement]="achievement" />
        }
      </div>
    </details>
  `,
  styles: `
    .archive {
      margin-bottom: 28px;
    }
    summary {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 0 0 12px;
      cursor: pointer;
      list-style: none;
      font: 700 1.1rem / 1.3 var(--pd-font-heading);
    }
    summary::-webkit-details-marker {
      display: none;
    }
    .arrow {
      transition: transform 0.15s;
    }
    .archive[open] .arrow {
      transform: rotate(90deg);
    }
    .count {
      font: 600 0.8rem / 1 var(--pd-font);
      color: var(--mat-sys-on-surface-variant);
    }
    .note {
      margin: 0 0 12px;
      font: 0.8rem / 1.35 var(--pd-font);
      color: var(--mat-sys-on-surface-variant);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
      gap: 12px;
    }
  `,
})
export class AchievementsArchiveComponent {
  readonly achievements = input.required<Achievement[]>();
}

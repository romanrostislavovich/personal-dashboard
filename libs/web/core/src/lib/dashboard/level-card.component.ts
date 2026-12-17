import {httpResource} from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  untracked,
} from '@angular/core';
import {RouterLink} from '@angular/router';
import {TranslocoPipe} from '@jsverse/transloco';
import {CORE_READS} from '@pd/client-core';
import {Achievement, levelFromXp, QuestsOverview} from '@pd/contracts';
import {PlayerLevelService} from '../level/player-level.service';
import {RealtimeClient} from '../realtime/realtime.client';

/**
 * Player level from unlocked achievements (XP by rarity) and done quests, and a line of today's
 * quests.
 * Achievements are computed by the API core, so the web core may read them directly.
 */
@Component({
  selector: 'pd-level-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslocoPipe],
  template: `
    @let p = progress();
    <a class="level" routerLink="/achievements">
      <span class="ring" [style.--pct]="percent()">
        <span class="level-number">{{ p.level }}</span>
      </span>
      <span class="text">
        <span class="title"
          >{{ 'core.dashboard.level' | transloco: {level: p.level} }}
          @if (server(); as s) {
            · {{ 'core.levelTitles.' + s.title | transloco }}
          }
        </span>
        <span class="bar"><span [style.width.%]="percent()"></span></span>
        <span class="muted">
          {{
            'core.dashboard.xp'
              | transloco: {current: p.xpInLevel, next: p.xpForNext}
          }}
        </span>
        <!-- Nothing while the first load runs, and no "0 of 0" when it failed. -->
        @if (list().length) {
          <span class="muted">
            {{
              'core.dashboard.unlocked'
                | transloco: {unlocked: unlocked(), total: total()}
            }}
          </span>
        } @else if (achievements.error()) {
          <span class="muted">{{
            'core.dashboard.achievementsFailed' | transloco
          }}</span>
        }
        @if (server()?.nextTitle; as next) {
          <span class="muted">{{
            'core.dashboard.nextTitle'
              | transloco
                : {
                    title: 'core.levelTitles.' + next.id | transloco,
                    level: next.level,
                  }
          }}</span>
        }
        @if (today(); as t) {
          <span class="muted">{{
            'core.dashboard.quests' | transloco: {done: t.done, total: t.total}
          }}</span>
        }
      </span>
    </a>
  `,
  styles: `
    :host {
      display: block;
    }
    .level {
      box-sizing: border-box;
      height: 100%;
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 16px 20px;
      border: 1px solid var(--pd-border);
      border-radius: var(--pd-radius);
      background: var(--pd-card);
      color: inherit;
      text-decoration: none;
      transition: border-color 160ms ease;
    }
    .level:hover {
      border-color: color-mix(
        in srgb,
        var(--mat-sys-primary) 45%,
        var(--pd-border)
      );
    }
    .ring {
      --pct: 0;
      display: grid;
      place-items: center;
      flex: none;
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: conic-gradient(
        var(--mat-sys-primary) calc(var(--pct) * 1%),
        color-mix(in srgb, var(--mat-sys-on-surface) 10%, transparent) 0
      );
    }
    .level-number {
      display: grid;
      place-items: center;
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: var(--mat-sys-surface-container);
      font: 800 1.35rem / 1 var(--pd-font-heading);
    }
    .text {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .title {
      font: 700 1rem / 1.2 var(--pd-font-heading);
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
    .muted {
      font: 0.8rem / 1.3 var(--pd-font);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class LevelCardComponent {
  protected readonly achievements = httpResource<Achievement[]>(
    () => CORE_READS.achievements(),
    {
      defaultValue: [],
    },
  );

  /** The list last loaded: kept while a reload runs or fails, empty before the first load. */
  protected readonly list = linkedSignal<
    Achievement[] | undefined,
    Achievement[]
  >({
    source: () =>
      this.achievements.hasValue() ? this.achievements.value() : undefined,
    computation: (loaded, previous) => loaded ?? previous?.value ?? [],
  });

  /** Quests add their XP to the level; their failure only leaves them out. */
  private readonly quests = httpResource<QuestsOverview>(() =>
    CORE_READS.quests(),
  );
  private readonly questXp = computed(() =>
    this.quests.hasValue() ? (this.quests.value()?.xp ?? 0) : 0,
  );
  /** Today's quests done of all (none on a gentle day or when they are off). */
  protected readonly today = computed(() => {
    const overview = this.quests.hasValue() ? this.quests.value() : undefined;
    if (!overview?.enabled || overview.paused) {
      return null;
    }
    const daily = overview.quests.filter(q => q.kind === 'daily');
    return daily.length
      ? {
          done: daily.filter(q => q.status === 'done').length,
          total: daily.length,
        }
      : null;
  });

  /** "N of M" counts the catalogue as it is now, like the widget: archived ones apart. */
  private readonly current = computed(() =>
    this.list().filter(a => !a.archived),
  );
  protected readonly total = computed(() => this.current().length);
  protected readonly unlocked = computed(
    () => this.current().filter(a => a.unlockedAt).length,
  );
  /** Every unlocked one, archived too: the fallback level counts them, as the server does. */
  private readonly unlockedList = computed(() =>
    this.list().filter(a => a.unlockedAt),
  );
  /** The level counted by the server (achievements, archived ones, quests) and its title. */
  private readonly levels = inject(PlayerLevelService);
  protected readonly server = this.levels.level;
  /** The server's level; until it answers (or if it fails), the same sum counted here. */
  protected readonly progress = computed(
    () =>
      this.server() ??
      levelFromXp(
        this.unlockedList().reduce((sum, a) => sum + a.xp, 0) + this.questXp(),
      ),
  );
  constructor() {
    // A new achievement changes the level right away.
    const unlocks = inject(RealtimeClient).achievementUnlocks;
    effect(() => {
      if (unlocks() > 0) {
        untracked(() => {
          this.achievements.reload();
          this.quests.reload();
        });
      }
    });
    // Reading the achievements and quests may unlock and complete some (on a fresh instance the
    // level is read before they are): the level is read again once they have answered.
    effect(() => {
      if (this.achievements.hasValue() && this.quests.hasValue()) {
        untracked(() => this.levels.reload());
      }
    });
  }

  protected readonly percent = computed(() => {
    const {xpInLevel, xpForNext} = this.progress();
    return Math.round((xpInLevel / xpForNext) * 100);
  });
}

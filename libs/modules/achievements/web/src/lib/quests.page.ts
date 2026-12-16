import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {TranslocoPipe} from '@jsverse/transloco';
import {QuestSettings, QuestSettingsInput} from '@pd/contracts';
import {EmptyStateComponent} from '@pd/web-core';
import {firstValueFrom} from 'rxjs';
import {AchievementsTabsComponent} from './achievements-tabs.component';
import {AchievementsApi} from './achievements.api';
import {QuestCardComponent} from './quest-card.component';

/**
 * The quests tab: today's and this week's quests, made by the server from the owner's own
 * numbers. Skipping costs nothing; today's can be swapped once a day; a quest not done just ends.
 */
@Component({
  selector: 'pd-quests-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    TranslocoPipe,
    AchievementsTabsComponent,
    EmptyStateComponent,
    QuestCardComponent,
  ],
  template: `
    <header class="page-header">
      <h1 class="page-title">{{ 'achievements.title' | transloco }}</h1>
      @if (overview()?.rerollAvailable) {
        <button matButton [disabled]="busy()" (click)="reroll()">
          <mat-icon>casino</mat-icon>
          {{ 'achievements.quests.reroll' | transloco }}
        </button>
      }
    </header>
    <pd-achievements-tabs />

    @if (overview(); as o) {
      @if (!o.enabled) {
        <pd-empty-state
          icon="flag"
          [title]="'achievements.quests.offTitle' | transloco"
          [text]="'achievements.quests.offText' | transloco"
        >
          <button
            matButton="filled"
            [disabled]="busy()"
            (click)="save({enabled: true})"
          >
            {{ 'achievements.quests.turnOn' | transloco }}
          </button>
        </pd-empty-state>
      } @else {
        @if (o.paused) {
          <p class="note">{{ 'achievements.quests.paused' | transloco }}</p>
        }
        @if (nothingToSwap()) {
          <p class="note">
            {{ 'achievements.quests.nothingToSwap' | transloco }}
          </p>
        }
        @if (o.overload) {
          <p class="note">{{ 'achievements.quests.overload' | transloco }}</p>
        }
        @for (group of groups(); track group.kind) {
          <section class="group">
            <h2 class="group-title">
              {{ 'achievements.quests.' + group.kind | transloco }}
              <span class="group-count"
                >{{ group.done }} / {{ group.items.length }}</span
              >
            </h2>
            <div class="grid">
              @for (quest of group.items; track quest.id) {
                <pd-quest-card [quest]="quest" (skip)="skip($event)" />
              }
            </div>
          </section>
        } @empty {
          <pd-empty-state
            icon="flag"
            [title]="'achievements.quests.emptyTitle' | transloco"
            [text]="'achievements.quests.empty' | transloco"
          />
        }
        <p class="xp">
          {{ 'achievements.quests.xp' | transloco: {xp: o.xp} }}
        </p>
      }
    } @else if (quests.error()) {
      <pd-empty-state
        icon="error_outline"
        [title]="'achievements.quests.failed' | transloco"
      >
        <button matButton="filled" (click)="quests.reload()">
          <mat-icon>refresh</mat-icon>
          {{ 'achievements.retry' | transloco }}
        </button>
      </pd-empty-state>
    }

    @if (settings.value(); as s) {
      <details class="settings">
        <summary>{{ 'achievements.quests.settings' | transloco }}</summary>
        <mat-slide-toggle
          [checked]="s.enabled"
          [disabled]="busy()"
          (change)="save({enabled: $event.checked})"
          >{{ 'achievements.quests.enabled' | transloco }}</mat-slide-toggle
        >
        <mat-slide-toggle
          [checked]="s.ai"
          [disabled]="busy() || !s.enabled"
          (change)="save({ai: $event.checked})"
          >{{ 'achievements.quests.ai' | transloco }}</mat-slide-toggle
        >
        <p class="hint">{{ 'achievements.quests.modulesHint' | transloco }}</p>
        @for (module of s.modules; track module) {
          <mat-slide-toggle
            [checked]="!s.offModules.includes(module)"
            [disabled]="busy() || !s.enabled"
            (change)="toggleModule(s, module, $event.checked)"
            >{{ module + '.title' | transloco }}</mat-slide-toggle
          >
        }
      </details>
    }
  `,
  styles: `
    .page-header .page-title {
      margin-right: auto;
    }
    .note {
      margin: 0 0 16px;
      padding: 12px 16px;
      border-radius: var(--pd-radius);
      background: var(--mat-sys-surface-container);
      font: 0.9rem / 1.4 var(--pd-font);
    }
    .group {
      margin-bottom: 28px;
    }
    .group-title {
      display: flex;
      align-items: baseline;
      gap: 10px;
      font: 700 1.1rem / 1.3 var(--pd-font-heading);
      margin: 0 0 12px;
    }
    .group-count,
    .xp,
    .hint {
      font: 0.8rem / 1.35 var(--pd-font);
      color: var(--mat-sys-on-surface-variant);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr));
      gap: 12px;
    }
    .settings {
      margin-top: 24px;
    }
    .settings summary {
      cursor: pointer;
      font: 700 1rem / 1.3 var(--pd-font-heading);
      margin-bottom: 8px;
    }
    .settings mat-slide-toggle {
      display: block;
      margin: 6px 0;
    }
  `,
})
export class QuestsPage {
  private readonly api = inject(AchievementsApi);
  protected readonly quests = this.api.quests();
  protected readonly settings = this.api.questSettings();
  protected readonly busy = signal(false);
  /** The swap found no other quests (the other sections have no numbers yet). */
  protected readonly nothingToSwap = signal(false);

  /** Kept while a reload runs, so the cards do not blink after a skip. */
  protected readonly overview = computed(() =>
    this.quests.hasValue() ? this.quests.value() : undefined,
  );

  protected readonly groups = computed(() => {
    const overview = this.overview();
    if (!overview) {
      return [];
    }
    return (['daily', 'weekly'] as const)
      .map(kind => {
        const items = overview.quests.filter(
          q => q.kind === kind && !(kind === 'daily' && overview.paused),
        );
        return {
          kind,
          items,
          done: items.filter(q => q.status === 'done').length,
        };
      })
      .filter(group => group.items.length > 0);
  });

  protected skip(id: string): Promise<void> {
    return this.run(() => firstValueFrom(this.api.skipQuest(id)));
  }

  protected reroll(): Promise<void> {
    return this.run(async () => {
      const {swapped} = await firstValueFrom(this.api.rerollQuests());
      this.nothingToSwap.set(swapped === 0);
    });
  }

  protected save(change: Partial<QuestSettingsInput>): Promise<void> {
    const current = this.settings.value();
    if (!current) {
      return Promise.resolve();
    }
    return this.run(async () => {
      await firstValueFrom(
        this.api.saveQuestSettings({
          enabled: current.enabled,
          ai: current.ai,
          offModules: current.offModules,
          ...change,
        }),
      );
      this.settings.reload();
    });
  }

  protected toggleModule(
    settings: QuestSettings,
    module: string,
    on: boolean,
  ): Promise<void> {
    const off = new Set(settings.offModules);
    if (on) {
      off.delete(module);
    } else {
      off.add(module);
    }
    return this.save({offModules: [...off]});
  }

  private async run(work: () => Promise<unknown>): Promise<void> {
    this.busy.set(true);
    try {
      await work();
    } finally {
      this.quests.reload();
      this.busy.set(false);
    }
  }
}

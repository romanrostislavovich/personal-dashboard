import {HttpResourceRef, httpResource} from '@angular/common/http';
import {inject, Injectable, linkedSignal} from '@angular/core';
import {achievementsApi, CORE_READS, questsApi} from '@pd/client-core';
import {
  Achievement,
  QuestSettings,
  QuestSettingsInput,
  QuestsOverview,
} from '@pd/contracts';
import {DASHBOARD_CLIENT, fromCore} from '@pd/web-core';

/** Achievements are computed by the core (`/api/achievements`); each module adds its own metrics. */
@Injectable({providedIn: 'root'})
export class AchievementsApi {
  private readonly client = inject(DASHBOARD_CLIENT).api;
  private readonly achievements = achievementsApi(this.client);
  private readonly questRequests = questsApi(this.client);

  list() {
    return httpResource<Achievement[]>(() => CORE_READS.achievements(), {
      defaultValue: [],
    });
  }

  /** Counts all achievements now; it only adds, never takes one back. */
  recount() {
    return fromCore(() => this.achievements.recount());
  }

  /** Today's and this week's quests (the server checks their progress on every read). */
  quests() {
    return httpResource<QuestsOverview>(() => CORE_READS.quests());
  }

  questSettings() {
    return httpResource<QuestSettings>(() => CORE_READS.questSettings());
  }

  saveQuestSettings(input: QuestSettingsInput) {
    return fromCore(() => this.questRequests.saveSettings(input));
  }

  skipQuest(id: string) {
    return fromCore(() => this.questRequests.skip(id));
  }

  /** Swaps today's unfinished quests; once a day. */
  rerollQuests() {
    return fromCore(() => this.questRequests.reroll());
  }
}

/**
 * The achievements last loaded: kept while a reload runs or fails, empty before the first load.
 * A failed request must not read as "0 of 0" — the caller tells it apart by `error()`.
 */
export function lastLoaded(achievements: HttpResourceRef<Achievement[]>) {
  return linkedSignal<Achievement[] | undefined, Achievement[]>({
    source: () => (achievements.hasValue() ? achievements.value() : undefined),
    computation: (loaded, previous) => loaded ?? previous?.value ?? [],
  });
}

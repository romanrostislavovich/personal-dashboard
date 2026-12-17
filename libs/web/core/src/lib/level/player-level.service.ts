import {httpResource} from '@angular/common/http';
import {computed, effect, inject, Injectable, untracked} from '@angular/core';
import {CORE_READS} from '@pd/client-core';
import {PlayerLevel} from '@pd/contracts';
import {AuthService} from '../auth/auth.service';
import {RealtimeClient} from '../realtime/realtime.client';

/**
 * The player level counted by the server (achievements, archived ones too, and quests): one
 * read for the avatar badge, the level card and the accents that open with it. Read again on a
 * new achievement and after a quest is done or swapped (`reload`).
 */
@Injectable({providedIn: 'root'})
export class PlayerLevelService {
  private readonly auth = inject(AuthService);
  private readonly resource = httpResource<PlayerLevel>(() =>
    this.auth.user() ? CORE_READS.level() : undefined,
  );

  /** The level; `undefined` while it loads, when signed out or if it failed. */
  readonly level = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );
  /** The level is known (loaded at least once) — accents are judged only then. */
  readonly known = computed(() => this.level() !== undefined);

  constructor() {
    const unlocks = inject(RealtimeClient).achievementUnlocks;
    effect(() => {
      if (unlocks() > 0) {
        untracked(() => this.reload());
      }
    });
  }

  reload(): void {
    this.resource.reload();
  }
}

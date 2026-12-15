import {Inject, Injectable, OnModuleInit} from '@nestjs/common';
import {DB, Database, QuestsService} from '@pd/api-core';
import {and, eq} from 'drizzle-orm';
import {psychologyGentleDays} from './psychology.schema';

/**
 * Psychology gives no quests (the owner's decision): it only tells the quests that a day is a
 * gentle one, so the day's quests wait and one left undone is not counted as missed.
 */
@Injectable()
export class PsychologyQuests implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly quests: QuestsService,
  ) {}

  onModuleInit(): void {
    this.quests.registerPause({
      module: 'psychology',
      paused: async (userId, day) =>
        (await this.db.$count(
          psychologyGentleDays,
          and(
            eq(psychologyGentleDays.userId, userId),
            eq(psychologyGentleDays.localDate, day),
          ),
        )) > 0,
    });
  }
}

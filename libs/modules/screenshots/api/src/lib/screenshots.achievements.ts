import {Inject, Injectable, OnModuleInit} from '@nestjs/common';
import {
  AchievementsService,
  achievementTiers,
  DB,
  Database,
} from '@pd/api-core';
import {eq} from 'drizzle-orm';
import {screenshots} from './screenshots.schema';

/** Screenshots achievements: how many are kept (taken on the computer and synced here). */
@Injectable()
export class ScreenshotsAchievements implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly achievements: AchievementsService,
  ) {}

  onModuleInit(): void {
    this.achievements.register({
      id: 'screenshots.kept',
      module: 'screenshots',
      measure: userId =>
        this.db.$count(screenshots, eq(screenshots.userId, userId)),
      tiers: achievementTiers(
        [
          1,
          '📸',
          {en: 'Snap', ru: 'Щёлк'},
          {en: 'The first screenshot', ru: 'Первый скриншот'},
        ],

        [
          100,
          '🗂️',
          {en: 'An archive', ru: 'Архив'},
          {en: '100 screenshots', ru: '100 скриншотов'},
        ],
      ),
    });
  }
}

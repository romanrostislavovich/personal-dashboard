import {Inject, Injectable, OnModuleInit} from '@nestjs/common';
import {
  achievementTiers,
  AchievementsService,
  DB,
  Database,
} from '@pd/api-core';
import {and, count, eq} from 'drizzle-orm';
import {trackedRepos} from './open-source.schema';

/** Open source achievements: one's own public repositories (stars and downloads are other people's doing). */
@Injectable()
export class OpenSourceAchievements implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly achievements: AchievementsService,
  ) {}

  onModuleInit(): void {
    this.registerPopularity();
    this.registerCommunity();
  }

  /** Stars and npm downloads. */
  private registerPopularity(): void {}

  /** Forks and the number of own repositories. */
  private registerCommunity(): void {
    this.achievements.register({
      id: 'development.repos',
      module: 'development',
      measure: userId => this.repoCount(userId),
      tiers: achievementTiers(
        [
          5,
          '📦',
          {en: 'Showcase', ru: 'Витрина'},
          {
            en: '5 public repositories of your own, forks aside',
            ru: '5 своих публичных репозиториев, не считая форков',
          },
        ],
        [
          15,
          '🗂️',
          {en: 'Maintainer', ru: 'Мейнтейнер'},
          {
            en: '15 public repositories of your own, forks aside',
            ru: '15 своих публичных репозиториев, не считая форков',
          },
        ],
      ),
    });
  }

  /**
   * Achievements are about one's own open source: organizations' and hand-added repositories
   * do not count, and neither do forks of other people's projects and private repositories.
   */
  private own(userId: string) {
    return and(
      eq(trackedRepos.userId, userId),
      eq(trackedRepos.relation, 'owner'),
      eq(trackedRepos.isFork, false),
      eq(trackedRepos.isPrivate, false),
    );
  }

  private async repoCount(userId: string): Promise<number> {
    const [row] = await this.db
      .select({value: count()})
      .from(trackedRepos)
      .where(this.own(userId));
    return row?.value ?? 0;
  }
}

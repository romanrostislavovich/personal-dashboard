import {Inject, Injectable, OnModuleInit} from '@nestjs/common';
import {
  AchievementsService,
  achievementTiers,
  DB,
  Database,
  hideGoals,
} from '@pd/api-core';
import {eq, SQL, sql} from 'drizzle-orm';
import {gameAccounts, steamGames} from '../games.schema';

/**
 * Steam achievements: games played and achievements unlocked in them (no hours: games are a
 * reward, not a goal).
 */
@Injectable()
export class SteamAchievements implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly achievements: AchievementsService,
  ) {}

  onModuleInit(): void {
    const g = steamGames;
    this.achievements.register({
      id: 'games.steam-played',
      module: 'games',
      measure: userId =>
        this.total(
          userId,
          sql`count(*) FILTER (WHERE ${g.playtimeMinutes} > 0)`,
        ),
      tiers: achievementTiers(
        [
          10,
          '📀',
          {en: 'A shelf of games', ru: 'Полка с играми'},
          {en: '10 Steam games played', ru: '10 игр Steam, в которые ты играл'},
        ],
        [
          50,
          '🗄️',
          {en: 'Collection', ru: 'Коллекция'},
          {en: '50 Steam games played', ru: '50 игр Steam, в которые ты играл'},
        ],
        [
          200,
          '🏛️',
          {en: 'Museum of games', ru: 'Музей игр'},
          {
            en: '200 Steam games played',
            ru: '200 игр Steam, в которые ты играл',
          },
        ],
      ),
    });
    this.achievements.register({
      id: 'games.steam-achievements',
      module: 'games',
      measure: userId =>
        this.total(userId, sql`coalesce(sum(${g.achievementsUnlocked}), 0)`),
      tiers: hideGoals(
        achievementTiers(
          [
            100,
            '🏅',
            {en: 'Achiever', ru: 'Добытчик'},
            {
              en: '100 achievements in Steam games',
              ru: '100 достижений в играх Steam',
            },
          ],
          [
            500,
            '🏆',
            {en: 'Trophy room', ru: 'Зал трофеев'},
            {
              en: '500 achievements in Steam games',
              ru: '500 достижений в играх Steam',
            },
          ],
          [
            2000,
            '👑',
            {en: 'Trophy cabinet', ru: 'Полка трофеев'},
            {
              en: '2,000 achievements in Steam games',
              ru: '2 000 достижений в играх Steam',
            },
          ],
        ),
        [2000],
        {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      ),
    });
  }

  /** An aggregate over the libraries of all Steam accounts of the user. */
  private async total(userId: string, aggregate: SQL): Promise<number> {
    const [row] = await this.db
      .select({value: sql<number>`(${aggregate})::int`})
      .from(steamGames)
      .innerJoin(gameAccounts, eq(gameAccounts.id, steamGames.accountId))
      .where(eq(gameAccounts.userId, userId));
    return row?.value ?? 0;
  }
}

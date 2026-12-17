import {Inject, Injectable, OnModuleInit} from '@nestjs/common';
import {achievementTier, AchievementsService, DB, Database} from '@pd/api-core';
import {WowVersion} from '@pd/contracts';
import {and, eq, sql} from 'drizzle-orm';
import {gameAccounts} from './games.schema';
import {parseRef} from './wow/wow.service';

/**
 * The top level of each version of the game, November 2026: Midnight 90, The Burning Crusade
 * Anniversary 70, Classic Era 60, Mists of Pandaria Classic 90, WoW Forever 60. Raise it with
 * an expansion.
 */
const WOW_MAX_LEVELS: Record<WowVersion, number> = {
  retail: 90,
  anniversary: 70,
  era: 60,
  progression: 90,
  forever: 60,
};

/** Account-based game achievements: WoW achievement points and characters at the level cap (match-based Dota ones are in DotaAchievements). */
@Injectable()
export class GamesAchievements implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly achievements: AchievementsService,
  ) {}

  onModuleInit(): void {
    this.registerWowCharacters();

    this.achievements.register({
      id: 'games.wow-points',
      module: 'games',
      measure: userId =>
        this.maxProfileNumber(userId, 'wow', 'achievementPoints'),
      tiers: [
        achievementTier(
          5_000,
          '🏆',
          {en: 'Achievement hunter', ru: 'Охотник за достижениями'},
          {
            en: '5,000 achievement points in WoW',
            ru: '5 000 очков достижений в WoW',
          },
        ),
        achievementTier(
          10_000,
          '🥇',
          {en: 'Collector of Azeroth', ru: 'Коллекционер Азерота'},
          {
            en: '10,000 achievement points in WoW',
            ru: '10 000 очков достижений в WoW',
          },
        ),
        achievementTier(
          20_000,
          '🌍',
          {en: 'Conqueror of Azeroth', ru: 'Покоритель Азерота'},
          {
            en: '20,000 achievement points in WoW',
            ru: '20 000 очков достижений в WoW',
          },
        ),
      ],
    });
  }

  /** The other WoW achievements count characters: how many, at the top level, in how many versions. */
  private registerWowCharacters(): void {
    this.achievements.register({
      id: 'games.wow-capped',
      module: 'games',
      measure: async userId =>
        (await this.wowCharacters(userId)).filter(
          c => c.level >= WOW_MAX_LEVELS[c.version],
        ).length,
      tiers: [
        achievementTier(
          1,
          '⭐',
          {en: 'Capped', ru: 'Капнутый'},
          {
            en: 'A WoW character at the top level of its version',
            ru: 'Персонаж WoW на максимальном уровне своей версии',
          },
        ),
        achievementTier(
          5,
          '🌟',
          {en: 'Five at the cap', ru: 'Пятеро на капе'},
          {
            en: '5 WoW characters at the top level',
            ru: '5 персонажей WoW на максимальном уровне',
          },
        ),
        achievementTier(
          10,
          '✨',
          {en: 'Cap factory', ru: 'Фабрика капа'},
          {
            en: '10 WoW characters at the top level',
            ru: '10 персонажей WoW на максимальном уровне',
          },
        ),
      ],
    });
  }

  /** The version and level of each WoW character of the user (level 0 until the first sync). */
  private async wowCharacters(
    userId: string,
  ): Promise<{version: WowVersion; level: number}[]> {
    const rows = await this.db
      .select({
        externalId: gameAccounts.externalId,
        level: sql<number | null>`(${gameAccounts.profile} ->> 'level')::int`,
      })
      .from(gameAccounts)
      .where(
        and(eq(gameAccounts.userId, userId), eq(gameAccounts.game, 'wow')),
      );
    return rows.map(row => ({
      version: parseRef(row.externalId).version,
      level: row.level ?? 0,
    }));
  }

  /** Maximum of a numeric profile field across the game's accounts (the profile is stored in jsonb). */
  private async maxProfileNumber(
    userId: string,
    game: 'dota2' | 'wow',
    field: string,
  ): Promise<number> {
    const [row] = await this.db
      .select({
        value: sql<
          number | null
        >`max((${gameAccounts.profile} ->> ${field})::numeric)::int`,
      })
      .from(gameAccounts)
      .where(and(eq(gameAccounts.userId, userId), eq(gameAccounts.game, game)));
    return row?.value ?? 0;
  }
}

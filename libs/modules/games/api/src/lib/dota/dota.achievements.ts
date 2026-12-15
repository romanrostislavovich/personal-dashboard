import {Injectable, OnModuleInit} from '@nestjs/common';
import {
  AchievementsService,
  achievementTiers,
  AchievementTierTuple,
  hideGoals,
  LocalizedText,
} from '@pd/api-core';
import {DotaCareer, DotaCareerService} from './dota-career.service';

/** Dota 2 achievements computed from the saved match history (every game mode). */
@Injectable()
export class DotaAchievements implements OnModuleInit {
  constructor(
    private readonly achievements: AchievementsService,
    private readonly career: DotaCareerService,
  ) {}

  onModuleInit(): void {
    this.registerMatchCounts();
    this.registerModeWins();
    this.registerHeroes();
    this.registerFightRecords();
    this.registerFarmRecords();
    this.registerTimeRecords();
  }

  /** Matches, wins and the best streak. */
  private registerMatchCounts(): void {
    // Ids of existing metrics stay the same, so unlocked achievements are kept.
    this.metric(
      'games.dota-wins',
      'wins',
      [
        [
          10,
          '⚔️',
          {en: 'First blood', ru: 'Первая кровь'},
          {en: '10 wins in Dota 2', ru: '10 побед в Dota 2'},
        ],
        [
          100,
          '🗡️',
          {en: 'Veteran', ru: 'Ветеран'},
          {en: '100 wins in Dota 2', ru: '100 побед в Dota 2'},
        ],

        [
          1000,
          '🌋',
          {en: 'Throne breaker', ru: 'Разрушитель трона'},
          {en: '1,000 wins in Dota 2', ru: '1 000 побед в Dota 2'},
        ],
      ],
      {
        goals: [1000],
        hint: {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      },
    );
  }

  /** Wins in Turbo and ranked games. */
  private registerModeWins(): void {}

  /** How many heroes, and how much on one hero. */
  private registerHeroes(): void {}

  /** Best single match: kills, assists, a win without dying. */
  private registerFightRecords(): void {
    this.metric(
      'games.dota-flawless',
      'flawlessWins',
      [
        [
          1,
          '🛡️',
          {en: 'Untouchable', ru: 'Неприкасаемый'},
          {en: 'Win without dying', ru: 'Победа без единой смерти'},
        ],
      ],
      {
        goals: [1],
        hint: {
          en: 'Win without a scratch.',
          ru: 'Победить без единой царапины.',
        },
      },
    );
  }

  /** Best single match: gold per minute, hero damage, last hits. */
  private registerFarmRecords(): void {}

  /** Long and fast matches, and years in the game. */
  private registerTimeRecords(): void {}

  private metric(
    id: string,
    field: keyof DotaCareer,
    tiers: AchievementTierTuple[],
    /** Tiers that stay secret until unlocked (see `hideGoals`). */
    secret?: {goals: number[]; hint: LocalizedText},
  ): void {
    this.achievements.register({
      id,
      module: 'games',
      measure: async userId => (await this.career.career(userId))[field],
      tiers: hideGoals(
        achievementTiers(...tiers),
        secret?.goals ?? [],
        secret?.hint,
      ),
    });
  }
}

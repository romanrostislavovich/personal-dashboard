import {Injectable, OnModuleInit} from '@nestjs/common';
import {
  AchievementsService,
  achievementTiers,
  AchievementTierTuple,
  hideGoals,
  LocalizedText,
} from '@pd/api-core';
import {
  MusicHistoryStats,
  MusicHistoryStatsService,
} from './music-history.stats';

/**
 * Music achievements, all measured over the stored play history (`music_scrobbles`).
 *
 * Tiers added on top of an existing metric get an explicit rarity, and so do the tiers that were
 * there before: rarity follows the position from the top, so a new top tier would otherwise
 * demote achievements (and XP) the user already has.
 */
@Injectable()
export class MusicAchievements implements OnModuleInit {
  constructor(
    private readonly achievements: AchievementsService,
    private readonly history: MusicHistoryStatsService,
  ) {}

  onModuleInit(): void {
    this.registerVolume();
    this.registerVariety();
    this.registerHabit();
    this.registerFavourites();
  }

  /** How much is played: in total and in one day. */
  private registerVolume(): void {
    // Ids of existing metrics stay the same, so unlocked achievements are kept.
  }

  /** Different artists, tracks and albums. */
  private registerVariety(): void {
    this.metric('music.artists', 'artists', [
      [
        100,
        '🎤',
        {en: 'Explorer', ru: 'Исследователь'},
        {en: '100 different artists', ru: '100 разных исполнителей'},
        'common',
      ],
      [
        500,
        '🗺️',
        {en: 'Globetrotter', ru: 'Путешественник'},
        {en: '500 different artists', ru: '500 разных исполнителей'},
        'rare',
      ],
      [
        2_000,
        '🌌',
        {en: 'Music universe', ru: 'Музыкальная вселенная'},
        {en: '2,000 different artists', ru: '2 000 разных исполнителей'},
        'epic',
      ],
    ]);
  }

  /** Music as a habit: days with music, streaks and years. */
  private registerHabit(): void {
    this.metric(
      'music.listening-days',
      'listeningDays',
      [
        [
          30,
          '📅',
          {en: 'Daily soundtrack', ru: 'Саундтрек каждого дня'},
          {en: 'Music on 30 different days', ru: 'Музыка в 30 разных дней'},
          'rare',
        ],
        [
          365,
          '🎧',
          {en: 'Year of music', ru: 'Год с музыкой'},
          {en: 'Music on 365 different days', ru: 'Музыка в 365 разных дней'},
          'epic',
        ],
        [
          1_000,
          '🗓️',
          {en: 'A thousand days of music', ru: 'Тысяча дней с музыкой'},
          {
            en: 'Music on 1,000 different days',
            ru: 'Музыка в 1 000 разных дней',
          },
          'epic',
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
    this.metric(
      'music.years',
      'yearsSinceFirstPlay',
      [
        [
          1,
          '🎂',
          {en: 'Music birthday', ru: 'Музыкальный день рождения'},
          {
            en: 'A year since the first play',
            ru: 'Год с первого прослушивания',
          },
        ],
        [
          5,
          '🎸',
          {en: 'Five years on air', ru: 'Пять лет в эфире'},
          {
            en: '5 years since the first play',
            ru: '5 лет с первого прослушивания',
          },
        ],
        [
          10,
          '🎻',
          {en: 'Ten years on air', ru: 'Десять лет в эфире'},
          {
            en: '10 years since the first play',
            ru: '10 лет с первого прослушивания',
          },
        ],
      ],
      {
        goals: [10],
        hint: {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      },
    );
  }

  /** Coming back to the same music. */
  private registerFavourites(): void {
    this.metric(
      'music.track-plays',
      'maxTrackPlays',
      [
        [
          50,
          '🔂',
          {en: 'On repeat', ru: 'На повторе'},
          {en: 'One track played 50 times', ru: 'Один трек 50 раз'},
        ],

        [
          500,
          '🎺',
          {en: 'Anthem of my life', ru: 'Гимн моей жизни'},
          {en: 'One track played 500 times', ru: 'Один трек 500 раз'},
        ],
      ],
      {
        goals: [50, 500],
        hint: {en: 'There is that one song…', ru: 'Есть одна песня…'},
      },
    );
  }

  private metric(
    id: string,
    field: keyof MusicHistoryStats,
    tiers: AchievementTierTuple[],
    /** Tiers that stay secret until unlocked (see `hideGoals`). */
    secret?: {goals: number[]; hint: LocalizedText},
  ): void {
    this.achievements.register({
      id,
      module: 'music',
      measure: async userId => (await this.history.stats(userId))[field],
      tiers: hideGoals(
        achievementTiers(...tiers),
        secret?.goals ?? [],
        secret?.hint,
      ),
    });
  }
}

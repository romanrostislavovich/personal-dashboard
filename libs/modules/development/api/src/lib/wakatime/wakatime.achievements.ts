import {Injectable, OnModuleInit} from '@nestjs/common';
import {
  AchievementsService,
  achievementTiers,
  AchievementTierTuple,
  hideGoals,
} from '@pd/api-core';
import {WakatimeDay} from '@pd/contracts';
import {codingTotals, longestCodingStreak} from './coding-stats';
import {WakatimeService} from './wakatime.service';

const HOUR = 3600;
/** A language counts as used once an hour was spent in it. */
const LANGUAGE_MIN_SECONDS = HOUR;

/** Coding time achievements: hours in total, a streak and languages (no hours in a day: no crunch). */
@Injectable()
export class WakatimeAchievements implements OnModuleInit {
  constructor(
    private readonly achievements: AchievementsService,
    private readonly wakatime: WakatimeService,
  ) {}

  onModuleInit(): void {
    this.registerHours();
    this.registerDays();
    this.registerLanguages();
    this.registerProjects();
  }

  /** Hours of coding: all of them and the best day. */
  private registerHours(): void {
    this.metric(
      'development.coding-hours',
      days => codingTotals(days).totalSeconds / HOUR,
      [
        [
          10,
          '⌨️',
          {en: 'Warmed up', ru: 'Разогрелся'},
          {en: '10 hours of coding', ru: '10 часов кодинга'},
        ],
        [
          100,
          '💻',
          {en: 'A hundred hours of code', ru: 'Сотня часов кода'},
          {en: '100 hours of coding', ru: '100 часов кодинга'},
        ],

        [
          1000,
          '🏅',
          {en: 'A thousand hours of code', ru: 'Тысяча часов кода'},
          {en: '1,000 hours of coding', ru: '1 000 часов кодинга'},
        ],
        [
          5000,
          '🧙',
          {en: 'Halfway to mastery', ru: 'Полпути к мастерству'},
          {en: '5,000 hours of coding', ru: '5 000 часов кодинга'},
        ],
      ],
    );
  }

  /** Days with coding: how many and how many in a row. */
  private registerDays(): void {
    this.metric(
      'development.coding-streak',
      days => longestCodingStreak(days, this.wakatime.today()),
      [
        [
          7,
          '🔥',
          {en: 'Code without days off', ru: 'Код без выходных'},
          {en: 'Coding 7 days in a row', ru: 'Кодинг 7 дней подряд'},
        ],
        [
          30,
          '⛓️',
          {en: 'Unbroken chain', ru: 'Неразрывная цепь'},
          {en: 'Coding 30 days in a row', ru: 'Кодинг 30 дней подряд'},
        ],
      ],
    );
  }

  private registerLanguages(): void {
    this.achievements.register({
      id: 'development.coding-languages',
      module: 'development',
      measure: userId =>
        this.wakatime.distinctCount(userId, 'language', LANGUAGE_MIN_SECONDS),
      tiers: hideGoals(
        achievementTiers(
          [
            3,
            '🗣️',
            {en: 'Trilingual', ru: 'Три языка'},
            {
              en: 'An hour or more in 3 languages',
              ru: 'По часу и больше на 3 языках',
            },
          ],
          [
            5,
            '📖',
            {en: 'Polyglot', ru: 'Полиглот'},
            {
              en: 'An hour or more in 5 languages',
              ru: 'По часу и больше на 5 языках',
            },
          ],
          [
            10,
            '🌍',
            {en: 'Tower of Babel', ru: 'Вавилонская башня'},
            {
              en: 'An hour or more in 10 languages',
              ru: 'По часу и больше на 10 языках',
            },
          ],
        ),
        [10],
        {
          en: 'How many languages do you speak?',
          ru: 'На скольких языках ты говоришь?',
        },
      ),
    });
  }

  /** The projects that became numbers of Links of their own: coded in on 10 days or more. */
  private registerProjects(): void {}

  /** A metric computed from all saved days; a part of an hour does not count. */
  private metric(
    id: string,
    value: (days: WakatimeDay[]) => number,
    tiers: AchievementTierTuple[],
  ): void {
    this.achievements.register({
      id,
      module: 'development',
      measure: async userId =>
        Math.floor(value(await this.wakatime.allDays(userId))),
      tiers: achievementTiers(...tiers),
    });
  }
}

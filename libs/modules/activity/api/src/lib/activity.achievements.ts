import {Injectable, OnModuleInit} from '@nestjs/common';
import {
  AchievementsService,
  achievementTiers,
  AchievementTierTuple,
  hideGoals,
} from '@pd/api-core';
import {focusSessionMetrics} from './activity.links';
import {IndicesService} from './indices/indices.service';
import {PhoneUsageService} from './phone/phone-usage.service';
import {ActivityAllTime, ActivityService} from './activity.service';
import {ProjectTimeService} from './project-time.service';
import {WellbeingService} from './wellbeing.service';

const HOUR = 3600;
/** One check measures every metric: they share the numbers instead of asking again each. */
const RECORDS_FRESH_MS = 30_000;

/** A day of the phone this quiet or quieter is a quiet day. */
const QUIET_NOTIFICATIONS = 20;

const hours = (seconds: number) => Math.floor(seconds / HOUR);
/**
 * Achievements of the Activity section reward attention and rest, never time spent: focus
 * sessions, deep work, hours on one's own projects, quiet days of the phone and weekends with
 * the computer barely opened. Long days, nights and weekends at work are not achievements.
 */
@Injectable()
export class ActivityAchievements implements OnModuleInit {
  private readonly fresh = new Map<
    string,
    {at: number; records: Promise<ActivityAllTime>}
  >();

  constructor(
    private readonly achievements: AchievementsService,
    private readonly activity: ActivityService,
    private readonly wellbeing: WellbeingService,
    private readonly projectTime: ProjectTimeService,
    private readonly phone: PhoneUsageService,
    private readonly dayIndices: IndicesService,
  ) {}

  onModuleInit(): void {
    this.metric(
      'activity.project-hours',
      records => hours(records.projectSeconds),
      [
        [
          10,
          '📌',
          {en: 'On the project', ru: 'По делу'},
          {
            en: '10 hours of work on your projects',
            ru: '10 часов работы над своими проектами',
          },
        ],
        [
          100,
          '🏗️',
          {en: 'Builder', ru: 'Строитель'},
          {
            en: '100 hours of work on your projects',
            ru: '100 часов работы над своими проектами',
          },
        ],
        [
          500,
          '🏰',
          {en: 'Founder', ru: 'Основатель'},
          {
            en: '500 hours of work on your projects',
            ru: '500 часов работы над своими проектами',
          },
        ],
      ],
    );

    this.focusMetric('activity.focus-sessions', records => records.sessions, [
      [
        1,
        '🍅',
        {en: 'The first tomato', ru: 'Первый помидор'},
        {
          en: 'The first focus session completed',
          ru: 'Первая завершённая фокус-сессия',
        },
      ],
      [
        25,
        '🎯',
        {en: 'Focused', ru: 'Собранный'},
        {en: '25 focus sessions completed', ru: '25 завершённых фокус-сессий'},
      ],
      [
        100,
        '🧘',
        {en: 'Zen', ru: 'Дзен'},
        {
          en: '100 focus sessions completed',
          ru: '100 завершённых фокус-сессий',
        },
      ],
      [
        500,
        '🥷',
        {en: 'Master of attention', ru: 'Мастер внимания'},
        {
          en: '500 focus sessions completed',
          ru: '500 завершённых фокус-сессий',
        },
      ],
    ]);

    this.focusMetric(
      'activity.focus-hours',
      records => hours(records.seconds),
      [
        [
          10,
          '⏱️',
          {en: 'Ten hours of focus', ru: 'Десять часов фокуса'},
          {en: '10 hours in focus sessions', ru: '10 часов в фокус-сессиях'},
        ],
        [
          100,
          '🔭',
          {en: 'Deep focus', ru: 'Глубокое погружение'},
          {en: '100 hours in focus sessions', ru: '100 часов в фокус-сессиях'},
        ],
      ],
    );

    this.focusMetric(
      'activity.focus-streak',
      records => records.longestStreak,
      [
        [
          5,
          '🔥',
          {en: 'Focus habit', ru: 'Привычка к фокусу'},
          {
            en: 'A focus session 5 days in a row',
            ru: 'Фокус-сессия 5 дней подряд',
          },
        ],
        [
          30,
          '🏔️',
          {en: 'Unwavering focus', ru: 'Непоколебимый фокус'},
          {
            en: 'A focus session 30 days in a row',
            ru: 'Фокус-сессия 30 дней подряд',
          },
        ],
      ],
    );

    this.achievements.register({
      id: 'activity.deep-work-hours',
      module: 'activity',
      measure: async userId =>
        Math.floor(await this.dayIndices.total(userId, 'deepWork')),
      tiers: hideGoals(
        achievementTiers(
          [
            1,
            '🌊',
            {en: 'Deep water', ru: 'На глубине'},
            {
              en: 'An hour of deep work (25+ min with no switch or notification)',
              ru: 'Час глубокой работы (25+ мин без переключений и уведомлений)',
            },
          ],
          [
            10,
            '🐋',
            {en: 'Diver', ru: 'Ныряльщик'},
            {en: '10 hours of deep work', ru: '10 часов глубокой работы'},
          ],
          [
            100,
            '🔱',
            {en: 'The depths are home', ru: 'Глубина — дом'},
            {en: '100 hours of deep work', ru: '100 часов глубокой работы'},
          ],
          [
            500,
            '🌌',
            {en: 'Abyss', ru: 'Бездна'},
            {en: '500 hours of deep work', ru: '500 часов глубокой работы'},
          ],
        ),
        [500],
        {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      ),
    });
    this.achievements.register({
      id: 'activity.rest-weekend',
      module: 'activity',
      measure: userId => this.activity.restWeekendDays(userId),
      tiers: hideGoals(
        achievementTiers(
          [
            1,
            '🏖️',
            {en: 'A day off', ru: 'Выходной'},
            {
              en: 'A weekend day with less than an hour at the computer',
              ru: 'Выходной меньше чем с часом за компьютером',
            },
          ],
          [
            10,
            '🌴',
            {en: 'Weekends are for living', ru: 'Выходные — для жизни'},
            {
              en: '10 weekend days with less than an hour at the computer',
              ru: '10 выходных меньше чем с часом за компьютером',
            },
          ],
        ),
        [1, 10],
        {
          en: 'Sometimes the best thing to do is close the lid.',
          ru: 'Иногда лучшее, что можно сделать, — закрыть крышку.',
        },
      ),
    });
    this.achievements.register({
      id: 'activity.quiet-phone-days',
      module: 'activity',
      measure: userId => this.phone.quietDays(userId, QUIET_NOTIFICATIONS),
      tiers: hideGoals(
        achievementTiers(
          [
            1,
            '🔕',
            {en: 'A quiet day', ru: 'Тихий день'},
            {
              en: `A day with ${QUIET_NOTIFICATIONS} notifications on the phone at most`,
              ru: `День, когда на телефон пришло не больше ${QUIET_NOTIFICATIONS} уведомлений`,
            },
          ],
          [
            10,
            '🍃',
            {en: 'Silence suits me', ru: 'Тишина мне к лицу'},
            {en: '10 quiet days', ru: '10 тихих дней'},
          ],
          [
            50,
            '🏝️',
            {en: 'An island of calm', ru: 'Остров спокойствия'},
            {en: '50 quiet days', ru: '50 тихих дней'},
          ],
        ),
        [50],
        {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      ),
    });
    this.achievements.register({
      id: 'activity.focus-all-finished',
      module: 'activity',
      measure: async userId => {
        const today = await this.activity.today(userId);
        const {sessions} = await this.wellbeing.focusStats(userId, {
          from: '2000-01-01',
          to: today,
        });
        const [finished] = focusSessionMetrics(
          sessions,
          await this.activity.timeZone(userId),
        );
        return finished?.days.filter(day => day.value === 100).length ?? 0;
      },
      tiers: hideGoals(
        achievementTiers(
          [
            1,
            '🎬',
            {en: 'To the end', ru: 'До конца'},
            {
              en: 'A day with every focus session run to the end',
              ru: 'День, когда все фокус-сессии доведены до конца',
            },
          ],
          [
            10,
            '🧱',
            {en: 'Solid focus', ru: 'Крепкий фокус'},
            {
              en: '10 days with every focus session run to the end',
              ru: '10 дней, когда все фокус-сессии доведены до конца',
            },
          ],
          [
            50,
            '🗿',
            {en: 'Unbreakable', ru: 'Несгибаемый'},
            {
              en: '50 days with every focus session run to the end',
              ru: '50 дней, когда все фокус-сессии доведены до конца',
            },
          ],
        ),
        [50],
        {
          en: 'Finish what you start, again and again.',
          ru: 'Доводи начатое до конца — снова и снова.',
        },
      ),
    });
  }

  private metric(
    id: string,
    value: (records: ActivityAllTime) => number,
    tiers: AchievementTierTuple[],
  ): void {
    this.achievements.register({
      id,
      module: 'activity',
      measure: async userId => value(await this.records(userId)),
      tiers: achievementTiers(...tiers),
    });
  }

  private focusMetric(
    id: string,
    value: (records: {
      sessions: number;
      seconds: number;
      longestStreak: number;
    }) => number,
    tiers: AchievementTierTuple[],
  ): void {
    this.achievements.register({
      id,
      module: 'activity',
      measure: async userId => value(await this.wellbeing.focusRecords(userId)),
      tiers: achievementTiers(...tiers),
    });
  }

  private records(userId: string): Promise<ActivityAllTime> {
    const known = this.fresh.get(userId);
    if (known && Date.now() - known.at < RECORDS_FRESH_MS) {
      return known.records;
    }
    // The time on projects as their overview counts it: windows, sites, the IDE and the context.
    const records = Promise.all([
      this.activity.records(userId),
      this.projectTime.allTimeSeconds(userId),
    ]).then(([found, projectSeconds]) => ({...found, projectSeconds}));
    this.fresh.set(userId, {at: Date.now(), records});
    // A failed reading is not kept: the next metric asks again.
    records.catch(() => this.fresh.delete(userId));
    return records;
  }
}

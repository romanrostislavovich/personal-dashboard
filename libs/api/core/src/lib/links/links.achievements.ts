import {Inject, Injectable, OnModuleInit} from '@nestjs/common';
import {
  addDays,
  parseLocalDate,
  ProjectOverview,
  toLocalDate,
  todayIn,
} from '@pd/contracts';
import {eq} from 'drizzle-orm';
import {
  achievementTier,
  achievementTiers,
  hiddenTier,
  hideGoals,
} from '../achievements/achievement-metric';
import {AchievementsService} from '../achievements/achievements.service';
import {automationRules} from '../automations/automations.schema';
import {DB, Database} from '../database/database.module';
import {ProjectsService} from '../projects/projects.service';
import {UsersService} from '../users/users.service';
import {LinksService, Period} from './links.service';
import {ProjectOverviewService} from './project-overview.service';
import {ChangePointsService, EVEN_DAY} from './change-points.service';
import {ForecastsService} from './forecasts.service';
import {IN_WINDOW_DAY} from './hours/hours.service';
import {QuestionsService} from './questions/questions.service';
import {LabService} from './lab/lab.service';
import {LapseService} from './overload/lapse.service';
import {OverloadService} from './overload/overload.service';

/** Shown under "Life" on the achievements page: what the sections know together. */
const MODULE = 'life';
/** A project is looked at over this long. */
const PROJECT_DAYS = 90;
/** The mood is compared over this long. */
const MOOD_DAYS = 180;
/** Projects looked at: each is a question to every section. */
const MAX_PROJECTS = 20;
/** One check measures several metrics of the projects: they share the answer. */
const FRESH_MS = 60_000;
const HOUR = 3600;
/** The kinds of Links views counted by the explorer achievement (ChangePointsService). */
const EXPLORED_KINDS = [
  'change',
  'dose',
  'forecast',
  'rhythm',
  'after',
  'insight',
] as const;
const PERFECT_WEEK_DAYS = 7;

/** How many sections know something about a project. */
export function sectionsOf(overview: Pick<ProjectOverview, 'facts'>): number {
  return new Set(overview.facts.map(fact => fact.module)).size;
}

/** A project that has brought more than it cost over at least ten hours of work. */
export function paysOff(
  overview: Pick<ProjectOverview, 'facts' | 'perHour'>,
): boolean {
  const seconds = Math.max(
    0,
    ...overview.facts
      .filter(
        fact => fact.metric === 'seconds' || fact.metric === 'codingSeconds',
      )
      .map(fact => fact.value),
  );
  const rate = overview.perHour;
  return seconds >= 10 * HOUR && rate !== null && rate.income > rate.expense;
}

/**
 * Achievements for what the sections know together (see LinksService): a project seen from
 * several sides, a project that pays for its hours, what goes with a good day, the rules that
 * join the sections.
 */
@Injectable()
export class LinksAchievements implements OnModuleInit {
  private readonly fresh = new Map<
    string,
    {at: number; overviews: Promise<ProjectOverview[]>}
  >();

  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly achievements: AchievementsService,
    private readonly projects: ProjectsService,
    private readonly overviews: ProjectOverviewService,
    private readonly users: UsersService,
    private readonly changes: ChangePointsService,
    private readonly forecasts: ForecastsService,
    private readonly questions: QuestionsService,
    private readonly overload: OverloadService,
    private readonly lapse: LapseService,
    private readonly lab: LabService,
    private readonly links: LinksService,
  ) {}

  onModuleInit(): void {
    this.achievements.register({
      id: 'dashboard.project-sections',
      module: MODULE,
      measure: async userId =>
        Math.max(0, ...(await this.projectsOf(userId)).map(sectionsOf)),
      tiers: achievementTiers(
        [
          3,
          '🧩',
          {en: 'Pieces together', ru: 'Пазл складывается'},
          {
            en: 'Three sections know one project: its time, its money, its tasks, its sites or its code',
            ru: 'Об одном проекте знают три раздела: его время, деньги, задачи, сайты или код',
          },
        ],
        [
          5,
          '🗺️',
          {en: 'The whole picture', ru: 'Вся картина'},
          {
            en: 'Five sections know one project over the last three months',
            ru: 'Об одном проекте знают пять разделов за последние три месяца',
          },
        ],
      ),
    });

    this.achievements.register({
      id: 'dashboard.project-pays',
      module: MODULE,
      measure: async userId =>
        (await this.projectsOf(userId)).filter(paysOff).length,
      tiers: hideGoals(
        achievementTiers([
          1,
          '💸',
          {en: 'Worth the hours', ru: 'Стоит своих часов'},
          {
            en: 'A project brought more than it cost over ten or more hours of work in three months',
            ru: 'Проект принёс больше, чем стоил, за десять и больше часов работы за три месяца',
          },
        ]),
        [1],
        {
          en: 'Some work pays for itself.',
          ru: 'Некоторая работа окупает себя.',
        },
      ),
    });

    this.achievements.register({
      id: 'dashboard.mood-insights',
      module: MODULE,
      measure: async userId =>
        (
          await this.overviews.moodInsights(
            userId,
            await this.last(userId, MOOD_DAYS),
          )
        ).insights.length,
      tiers: achievementTiers(
        [
          1,
          '🔍',
          {en: 'Know thyself', ru: 'Познай себя'},
          {
            en: 'Enough days with a mood to see what goes with a good day and what with a bad one',
            ru: 'Достаточно дней с настроением, чтобы увидеть, что сопутствует хорошему дню, а что плохому',
          },
        ],
        [
          5,
          '🧭',
          {en: 'Patterns of a life', ru: 'Закономерности жизни'},
          {
            en: 'Five things differ between your good and bad days',
            ru: 'Пять вещей отличают ваши хорошие дни от плохих',
          },
        ],
      ),
    });

    this.achievements.register({
      id: 'dashboard.even-days',
      module: MODULE,
      measure: userId => this.changes.seenCount(userId, EVEN_DAY),
      tiers: hideGoals(
        achievementTiers(
          [
            1,
            '🌤️',
            {en: 'An even day', ru: 'Ровный день'},
            {
              en: 'A day with none of your numbers far from usual',
              ru: 'День, когда ни одно из ваших чисел не ушло далеко от обычного',
            },
          ],
          [
            10,
            '🍃',
            {en: 'Steady pace', ru: 'Ровный ход'},
            {en: 'Ten even days', ru: 'Десять ровных дней'},
          ],
        ),
        [1, 10],
        {
          en: 'A day when nothing stood out. Rarer than it sounds.',
          ru: 'День, когда ничего не выбилось. Реже, чем кажется.',
        },
      ),
    });

    this.achievements.register({
      // One achievement for looking into the numbers, not one per screen: the kinds of Links
      // views opened at least once (a change, a dose, a forecast, a rhythm, an hour after, an
      // insight's proof).
      id: 'life.explorer',
      module: MODULE,
      measure: async userId =>
        (
          await Promise.all(
            EXPLORED_KINDS.map(kind => this.changes.seenCount(userId, kind)),
          )
        ).filter(count => count > 0).length,
      tiers: achievementTiers(
        [
          3,
          '🔍',
          {en: 'Curious', ru: 'Любопытный'},
          {
            en: 'Open three kinds of Links views: changes, forecasts, rhythms…',
            ru: 'Открыть три вида разборов в Links: переломы, прогнозы, ритмы…',
          },
        ],
        [
          EXPLORED_KINDS.length,
          '🧭',
          {en: 'Explorer of oneself', ru: 'Исследователь себя'},
          {
            en: 'Open every kind of Links view',
            ru: 'Открыть все виды разборов в Links',
          },
        ],
      ),
    });

    this.achievements.register({
      id: 'life.perfect-week',
      module: MODULE,
      measure: async userId => ((await this.perfectWeek(userId)) ? 1 : 0),
      tiers: [
        hiddenTier(
          achievementTier(
            1,
            '🌈',
            {en: 'A perfect week', ru: 'Идеальная неделя'},
            {
              en: 'Seven days in a row, each with a diary entry and a task done',
              ru: 'Семь дней подряд, и в каждом — запись в дневнике и сделанная задача',
            },
          ),
          {
            en: 'Seven good days, one after another.',
            ru: 'Семь хороших дней, один за другим.',
          },
        ),
      ],
    });

    this.achievements.register({
      id: 'dashboard.forecast-targets',
      module: MODULE,
      measure: userId => this.forecasts.chosenCount(userId),
      tiers: achievementTiers([
        1,
        '🎯',
        {en: 'A forecast of my own', ru: 'Свой прогноз'},
        {
          en: 'Choose a number of yours to forecast beyond the default ones',
          ru: 'Выбрать для прогноза своё число сверх обычных',
        },
      ]),
    });

    this.achievements.register({
      id: 'dashboard.in-window',
      module: MODULE,
      measure: userId => this.changes.seenCount(userId, IN_WINDOW_DAY),
      tiers: achievementTiers([
        10,
        '🌅',
        {en: 'Own hours', ru: 'Свои часы'},
        {
          en: 'Ten such days',
          ru: 'Десять таких дней',
        },
      ]),
    });

    this.achievements.register({
      id: 'dashboard.own-questions',
      module: MODULE,
      measure: userId => this.questions.ownCount(userId),
      tiers: achievementTiers([
        1,
        '❓',
        {en: 'A question of my own', ru: 'Свой вопрос'},
        {
          en: 'Ask your own question of your numbers (Links → My questions)',
          ru: 'Задать свой вопрос своим числам (Links → Мои вопросы)',
        },
      ]),
    });

    // Links v2, overload and lapses: for coming back, never for the load itself.
    this.achievements.register({
      id: 'dashboard.overload-recovered',
      module: MODULE,
      measure: userId => this.overload.recoveries(userId),
      tiers: hideGoals(
        achievementTiers(
          [
            1,
            '🌤️',
            {en: 'After the rain', ru: 'После дождя'},
            {
              en: 'Back to your usual after an overload warning',
              ru: 'Вернуться к своей норме после предупреждения о перегрузке',
            },
          ],
          [
            5,
            '🌈',
            {en: 'Bouncing back', ru: 'Снова в строю'},
            {
              en: 'Five times back to your usual after a warning',
              ru: 'Пять раз вернуться к норме после предупреждения',
            },
          ],
        ),
        [5],
        {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      ),
    });

    this.achievements.register({
      id: 'dashboard.lapse-kept',
      module: MODULE,
      measure: userId => this.lapse.kept(userId),
      tiers: hideGoals(
        achievementTiers(
          [
            1,
            '🛡️',
            {en: 'Despite the odds', ru: 'Вопреки прогнозу'},
            {
              en: 'Keep a habit the day the evening said it was likely to lapse',
              ru: 'Сохранить привычку в день, когда вечером сказали, что её легко пропустить',
            },
          ],
          [
            10,
            '🏔️',
            {en: 'Steady hand', ru: 'Твёрдая рука'},
            {en: 'Ten such days', ru: 'Десять таких дней'},
          ],
        ),
        [10],
        {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      ),
    });

    // Links v2, the lab: for seeing a trial through and keeping its plan, never for its result.
    this.achievements.register({
      id: 'dashboard.experiments-done',
      module: MODULE,
      measure: async userId => (await this.lab.counts(userId)).done,
      tiers: achievementTiers(
        [
          1,
          '🧪',
          {en: 'Tried, not guessed', ru: 'Проверил, а не угадал'},
          {
            en: 'See a personal experiment through to its end (Life → Lab)',
            ru: 'Довести личный эксперимент до конца (Жизнь → Лаборатория)',
          },
        ],
        [
          3,
          '🔬',
          {en: 'Own scientist', ru: 'Сам себе учёный'},
          {en: 'Three experiments to the end', ru: 'Три эксперимента до конца'},
        ],
      ),
    });

    this.achievements.register({
      id: 'dashboard.automations',
      module: MODULE,
      measure: userId =>
        this.db.$count(automationRules, eq(automationRules.userId, userId)),
      tiers: achievementTiers(
        [
          1,
          '🤖',
          {en: 'If this, then that', ru: 'Если это, то то'},
          {
            en: 'A rule that joins two sections: something happens in one, another acts',
            ru: 'Правило, которое связывает два раздела: в одном что-то происходит — другой действует',
          },
        ],
        [
          5,
          '🕸️',
          {en: 'A web of rules', ru: 'Паутина правил'},
          {en: 'Five automation rules', ru: 'Пять правил автоматизации'},
        ],
      ),
    });
  }

  /** The user's projects across the sections over the last three months. */
  private projectsOf(userId: string): Promise<ProjectOverview[]> {
    const known = this.fresh.get(userId);
    if (known && Date.now() - known.at < FRESH_MS) {
      return known.overviews;
    }
    const overviews = (async () => {
      const period = await this.last(userId, PROJECT_DAYS);
      const found: ProjectOverview[] = [];
      for (const project of (await this.projects.list(userId)).slice(
        0,
        MAX_PROJECTS,
      )) {
        found.push(await this.overviews.overview(userId, project.id, period));
      }
      return found;
    })();
    this.fresh.set(userId, {at: Date.now(), overviews});
    // A failed reading is not kept: the next metric asks again.
    overviews.catch(() => this.fresh.delete(userId));
    return overviews;
  }

  /**
   * The last seven whole days (today is not over) each had a diary entry and a task done.
   * Checked on every evaluation, so any such week unlocks it while it is the last one.
   */
  private async perfectWeek(userId: string): Promise<boolean> {
    const {from, to} = await this.last(userId, PERFECT_WEEK_DAYS);
    const period = {
      from,
      to: toLocalDate(addDays(parseLocalDate(to), -1)),
    };
    const [tasks, diary] = await Promise.all([
      this.links.dailyMetric(userId, 'tasks.done', period),
      this.links.dailyMetric(userId, 'diary.words', period),
    ]);
    const done = new Set(
      (tasks?.days ?? []).filter(d => d.value > 0).map(d => d.day),
    );
    const written = new Set(
      (diary?.days ?? []).filter(d => d.value > 0).map(d => d.day),
    );
    let day = period.from;
    for (let i = 0; i < PERFECT_WEEK_DAYS; i++) {
      if (!done.has(day) || !written.has(day)) {
        return false;
      }
      day = toLocalDate(addDays(parseLocalDate(day), 1));
    }
    return true;
  }

  private async last(userId: string, days: number): Promise<Period> {
    const today = todayIn(
      this.users.timeZoneOf(await this.users.findById(userId)),
    );
    return {
      from: toLocalDate(addDays(parseLocalDate(toLocalDate(today)), -days)),
      to: toLocalDate(today),
    };
  }
}

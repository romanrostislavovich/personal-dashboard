import {Injectable, OnModuleInit} from '@nestjs/common';
import {AchievementsService, achievementTiers, hideGoals} from '@pd/api-core';
import {TasksLinks} from './tasks.links';
import {TasksService} from './tasks.service';

/**
 * Achievements of the tasks section: tasks done (in total, in a day, in a row, on time), long and
 * big ones seen through, and the days of Links' numbers: no open loops, everything due done.
 */
@Injectable()
export class TasksAchievements implements OnModuleInit {
  constructor(
    private readonly achievements: AchievementsService,
    private readonly tasks: TasksService,
    private readonly links: TasksLinks,
  ) {}

  onModuleInit(): void {
    this.achievements.register({
      id: 'tasks.completed',
      module: 'tasks',
      measure: userId => this.tasks.completedCount(userId),
      tiers: hideGoals(
        achievementTiers(
          [
            1,
            '✅',
            {en: 'The first tick', ru: 'Первая галочка'},
            {en: 'The first task done', ru: 'Первая выполненная задача'},
          ],

          [
            100,
            '🧹',
            {en: 'A hundred off the list', ru: 'Сотня с плеч'},
            {en: '100 tasks done', ru: '100 выполненных задач'},
          ],

          [
            1000,
            '🏆',
            {en: 'A thousand done', ru: 'Тысяча дел'},
            {en: '1,000 tasks done', ru: '1 000 выполненных задач'},
          ],
        ),
        [1000],
        {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      ),
    });
    this.achievements.register({
      id: 'tasks.big-group-done',
      module: 'tasks',
      measure: async userId => (await this.tasks.groupRecords(userId)).big,
      tiers: hideGoals(
        achievementTiers([
          1,
          '🚚',
          {en: 'A big project', ru: 'Большой проект'},
          {
            en: 'A task of 10 steps or more done',
            ru: 'Закрыта задача из 10 и более подзадач',
          },
        ]),
        [1],
        {
          en: 'A really big one, seen through to the end.',
          ru: 'Что-то по-настоящему большое, доведённое до конца.',
        },
      ),
    });
    this.achievements.register({
      id: 'tasks.long-done',
      module: 'tasks',
      measure: async userId => (await this.tasks.horizonRecords(userId)).long,
      tiers: achievementTiers(
        [
          1,
          '⛰️',
          {en: 'The long road', ru: 'Долгая дорога'},
          {en: 'A long-running task done', ru: 'Закрыта долгоиграющая задача'},
        ],
        [
          5,
          '🧭',
          {en: 'Seeing it through', ru: 'Довожу до конца'},
          {
            en: '5 long-running tasks done',
            ru: '5 закрытых долгоиграющих задач',
          },
        ],
        [
          20,
          '🏔️',
          {en: 'The marathoner', ru: 'Марафонец'},
          {
            en: '20 long-running tasks done',
            ru: '20 закрытых долгоиграющих задач',
          },
        ],
      ),
    });
    this.achievements.register({
      id: 'tasks.completed-in-day',
      module: 'tasks',
      measure: async userId =>
        (await this.tasks.completionRecords(userId)).bestDay,
      tiers: achievementTiers(
        [
          5,
          '🖐️',
          {en: 'High five', ru: 'Дай пять'},
          {en: '5 tasks done in one day', ru: '5 задач за один день'},
        ],
        [
          10,
          '⚡',
          {en: 'Productive day', ru: 'Ударный день'},
          {en: '10 tasks done in one day', ru: '10 задач за один день'},
        ],
      ),
    });
    this.achievements.register({
      id: 'tasks.streak',
      module: 'tasks',
      measure: async userId =>
        (await this.tasks.completionRecords(userId)).longestStreak,
      tiers: achievementTiers(
        [
          7,
          '🔥',
          {en: 'A week of deeds', ru: 'Неделя дел'},
          {
            en: 'A task done 7 days in a row',
            ru: '7 дней подряд с выполненной задачей',
          },
        ],
        [
          30,
          '📆',
          {en: 'A month of deeds', ru: 'Месяц дел'},
          {
            en: 'A task done 30 days in a row',
            ru: '30 дней подряд с выполненной задачей',
          },
        ],
        [
          100,
          '🗿',
          {en: 'No stopping', ru: 'Не остановить'},
          {
            en: 'A task done 100 days in a row',
            ru: '100 дней подряд с выполненной задачей',
          },
        ],
      ),
    });
    this.achievements.register({
      id: 'tasks.on-time',
      module: 'tasks',
      measure: async userId =>
        (await this.tasks.completionRecords(userId)).onTime,
      tiers: achievementTiers(
        [
          10,
          '🎯',
          {en: 'On time', ru: 'В срок'},
          {
            en: '10 tasks done by their due date',
            ru: '10 задач выполнено в срок',
          },
        ],
        [
          100,
          '⏱️',
          {en: 'Punctual', ru: 'Пунктуальность'},
          {
            en: '100 tasks done by their due date',
            ru: '100 задач выполнено в срок',
          },
        ],
        [
          500,
          '🚄',
          {en: 'On schedule', ru: 'Строго по расписанию'},
          {
            en: '500 tasks done by their due date',
            ru: '500 задач выполнено в срок',
          },
        ],
      ),
    });
    // Counted back from the tasks (see taskDayNumbers): a date changed later counts as it is now.
    this.achievements.register({
      id: 'tasks.no-open-loops',
      module: 'tasks',
      measure: async userId =>
        (await this.links.allDays(userId)).openLoops.filter(
          day => day.value === 0,
        ).length,
      tiers: hideGoals(
        achievementTiers(
          [
            1,
            '🧶',
            {en: 'No loose ends', ru: 'Ни одного хвоста'},
            {
              en: 'A day ended with no undated or overdue task',
              ru: 'День закончился без задач без даты и просроченных',
            },
          ],
          [
            7,
            '🪢',
            {en: 'All tied up', ru: 'Всё подвязано'},
            {
              en: '7 days ended with no loose ends',
              ru: '7 дней без хвостов',
            },
          ],
          [
            30,
            '🧘',
            {en: 'Clear head', ru: 'Чистая голова'},
            {
              en: '30 days ended with no loose ends',
              ru: '30 дней без хвостов',
            },
          ],
        ),
        [30],
        {
          en: 'A clear head, many evenings.',
          ru: 'Чистая голова — много вечеров.',
        },
      ),
    });
    this.achievements.register({
      id: 'tasks.due-all-done',
      module: 'tasks',
      measure: async userId =>
        (await this.links.allDays(userId)).dueDone.filter(
          day => day.value === 100,
        ).length,
      tiers: hideGoals(
        achievementTiers(
          [
            1,
            '🎯',
            {en: 'Today, all of it', ru: 'Всё на сегодня'},
            {
              en: 'Every task due on a day done that day',
              ru: 'Все задачи на день сделаны в тот же день',
            },
          ],
          [
            10,
            '📅',
            {en: 'Keeps the plan', ru: 'Держу план'},
            {
              en: '10 days with every task due done',
              ru: '10 дней, когда сделано всё запланированное',
            },
          ],
          [
            50,
            '🗓️',
            {en: 'The plan is the law', ru: 'План — закон'},
            {
              en: '50 days with every task due done',
              ru: '50 дней, когда сделано всё запланированное',
            },
          ],
          [
            100,
            '🏅',
            {en: 'A hundred days to plan', ru: 'Сто дней по плану'},
            {
              en: '100 days with every task due done',
              ru: '100 дней, когда сделано всё запланированное',
            },
          ],
        ),
        [100],
        {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      ),
    });
  }
}

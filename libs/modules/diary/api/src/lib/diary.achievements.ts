import {Inject, Injectable, OnModuleInit} from '@nestjs/common';
import {eq, SQL, sql} from 'drizzle-orm';
import {
  achievementTier,
  achievementTiers,
  AchievementsService,
  hiddenTier,
  DB,
  Database,
  hideGoals,
} from '@pd/api-core';
import {
  daysBetween,
  LocalDate,
  parseLocalDate,
  toLocalDate,
} from '@pd/contracts';
import {diaryEntries} from './diary.schema';
import {DiaryService} from './diary.service';

/**
 * Diary achievements: the longest streak of days in a row, the number of entries and words, the
 * good days and the evening check-ins answered; secrets for coming back and for a year later.
 */
@Injectable()
export class DiaryAchievements implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly achievements: AchievementsService,
    private readonly diary: DiaryService,
  ) {}

  onModuleInit(): void {
    this.registerHabit();
    this.registerMoodAndTags();
    this.registerRichEntries();
    this.registerSecrets();
  }

  /** Hidden ones, found by living: coming back after a break, a year to the day. */
  private registerSecrets(): void {
    this.achievements.register({
      id: 'diary.comeback',
      module: 'diary',
      measure: async userId =>
        longestBreak(await this.entryDays(userId)) >= COMEBACK_DAYS ? 1 : 0,
      tiers: [
        hiddenTier(
          achievementTier(
            1,
            '📖',
            {en: 'Here again', ru: 'Снова здесь'},
            {
              en: 'A diary entry after a month or more without one',
              ru: 'Запись в дневнике после месяца и больше без записей',
            },
          ),
          {
            en: 'A diary waits. It is never late to come back.',
            ru: 'Дневник ждёт. Вернуться никогда не поздно.',
          },
        ),
      ],
    });
    this.achievements.register({
      id: 'diary.year-ago',
      module: 'diary',
      measure: async userId =>
        hasYearAgo(await this.entryDays(userId)) ? 1 : 0,
      tiers: [
        hiddenTier(
          achievementTier(
            1,
            '🗓️',
            {en: 'A year later', ru: 'Год спустя'},
            {
              en: 'An entry on the same date as one a year before',
              ru: 'Запись в тот же день, что и год назад',
            },
          ),
          {
            en: 'Time is a circle. Some dates come back.',
            ru: 'Время идёт по кругу. Некоторые даты возвращаются.',
          },
        ),
      ],
    });
  }

  private async entryDays(userId: string): Promise<LocalDate[]> {
    const rows = await this.db
      .select({day: diaryEntries.day})
      .from(diaryEntries)
      .where(eq(diaryEntries.userId, userId));
    return rows.map(row => row.day);
  }

  /** Writing regularly: streaks and the number of entries. */
  private registerHabit(): void {
    this.achievements.register({
      id: 'diary.longest-streak',
      module: 'diary',
      measure: async userId => (await this.diary.stats(userId)).longestStreak,
      tiers: hideGoals(
        [
          achievementTier(
            7,
            '🔥',
            {en: 'A week in a row', ru: 'Неделя подряд'},
            {
              en: '7 days in a row with a diary entry',
              ru: '7 дней подряд с записью в дневнике',
            },
          ),
          achievementTier(
            30,
            '📅',
            {en: 'A month in a row', ru: 'Месяц подряд'},
            {
              en: '30 days in a row with a diary entry',
              ru: '30 дней подряд с записью в дневнике',
            },
          ),
          achievementTier(
            100,
            '💯',
            {en: 'Hundred', ru: 'Сотня'},
            {
              en: '100 days in a row with a diary entry',
              ru: '100 дней подряд с записью в дневнике',
            },
          ),
          achievementTier(
            365,
            '🏛️',
            {en: 'A year of pages', ru: 'Год страниц'},
            {
              en: '365 days in a row with a diary entry',
              ru: '365 дней подряд с записью в дневнике',
            },
          ),
        ],
        [365],
        {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      ),
    });

    this.achievements.register({
      id: 'diary.entries',
      module: 'diary',
      measure: async userId => (await this.diary.stats(userId)).totalEntries,
      tiers: [
        achievementTier(
          10,
          '✍️',
          {en: 'First pages', ru: 'Первые страницы'},
          {en: '10 diary entries', ru: '10 записей в дневнике'},
        ),

        achievementTier(
          100,
          '📚',
          {en: 'Volume one', ru: 'Том первый'},
          {en: '100 diary entries', ru: '100 записей в дневнике'},
        ),
        achievementTier(
          365,
          '🗂️',
          {en: 'A year on paper', ru: 'Год жизни на бумаге'},
          {en: '365 diary entries', ru: '365 записей в дневнике'},
        ),
      ],
    });
  }

  /** Great days and the variety of hashtags. */
  private registerMoodAndTags(): void {
    // Answering is what counts, never the answer: no anxiety level is "better" here.
    this.achievements.register({
      id: 'diary.check-ins',
      module: 'diary',
      measure: userId =>
        this.aggregate(
          userId,
          sql`count(*) FILTER (WHERE ${diaryEntries.energy} IS NOT NULL AND ${diaryEntries.anxiety} IS NOT NULL)`,
        ),
      tiers: achievementTiers(
        [
          1,
          '🫶',
          {en: 'Listening to myself', ru: 'Прислушиваюсь к себе'},
          {
            en: 'The evening check-in answered: energy and anxiety',
            ru: 'Ответил на вечерний опрос: энергия и тревога',
          },
        ],
        [
          30,
          '🧭',
          {en: 'A month of check-ins', ru: 'Месяц опросов'},
          {en: '30 evening check-ins', ru: '30 вечерних опросов'},
        ],
        [
          100,
          '🌿',
          {en: 'A habit of noticing', ru: 'Привычка замечать'},
          {en: '100 evening check-ins', ru: '100 вечерних опросов'},
        ],
      ),
    });
    this.achievements.register({
      id: 'diary.great-days',
      module: 'diary',
      measure: userId =>
        this.aggregate(
          userId,
          sql`count(*) FILTER (WHERE ${diaryEntries.mood} = 5)`,
        ),
      tiers: achievementTiers(
        [
          10,
          '😄',
          {en: 'Good days', ru: 'Хорошие дни'},
          {en: '10 days rated 5 out of 5', ru: '10 дней с оценкой 5 из 5'},
        ],
        [
          50,
          '🌞',
          {en: 'Sunny side', ru: 'Солнечная сторона'},
          {en: '50 days rated 5 out of 5', ru: '50 дней с оценкой 5 из 5'},
        ],
      ),
    });
  }

  /** What goes into entries: words, emoji marks, photos. */
  private registerRichEntries(): void {
    this.achievements.register({
      id: 'diary.words',
      module: 'diary',
      measure: userId =>
        this.aggregate(
          userId,
          // Counted on save (the text itself is encrypted).
          sql`coalesce(sum(${diaryEntries.words}), 0)`,
        ),
      tiers: hideGoals(
        achievementTiers(
          [
            10_000,
            '✍️',
            {en: 'Writer', ru: 'Писатель'},
            {en: '10,000 words in the diary', ru: '10 000 слов в дневнике'},
          ],
          [
            100_000,
            '📖',
            {en: 'Novelist', ru: 'Романист'},
            {en: '100,000 words in the diary', ru: '100 000 слов в дневнике'},
          ],
        ),
        [100000],
        {
          en: 'The top of this path. Keep going to find out.',
          ru: 'Вершина этого пути. Продолжай — и узнаешь.',
        },
      ),
    });
  }

  private async aggregate(userId: string, expression: SQL): Promise<number> {
    const [row] = await this.db
      .select({value: sql<number>`(${expression})::int`})
      .from(diaryEntries)
      .where(eq(diaryEntries.userId, userId));
    return row?.value ?? 0;
  }
}

/** A break this long between entries makes a comeback. */
const COMEBACK_DAYS = 30;

/** The most days between two entries in a row. */
function longestBreak(days: LocalDate[]): number {
  const sorted = [...days].sort();
  let longest = 0;
  for (let i = 1; i < sorted.length; i++) {
    longest = Math.max(
      longest,
      daysBetween(parseLocalDate(sorted[i - 1]), parseLocalDate(sorted[i])),
    );
  }
  return longest;
}

/** Some entry has one on the same date a year before (29 February looks at the 28th). */
function hasYearAgo(days: LocalDate[]): boolean {
  const all = new Set(days);
  return days.some(day => {
    const {year, month, day: date} = parseLocalDate(day);
    const before = toLocalDate({year: year - 1, month, day: date});
    return (
      all.has(before) ||
      (month === 2 && date === 29 && all.has(`${year - 1}-02-28`))
    );
  });
}

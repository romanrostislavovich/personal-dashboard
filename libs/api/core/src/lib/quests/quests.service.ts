import {Inject, Injectable, Logger, OnModuleInit} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {
  DailyMetric,
  LocalDate,
  Quest,
  QUEST_COUNTS,
  QUEST_GAME_MINUTES,
  QUEST_GAME_MINUTES_CAP,
  QUEST_KINDS,
  QuestDay,
  QuestKind,
  QuestSettings,
  QuestSettingsInput,
  QuestsOverview,
  zonedDateTime,
} from '@pd/contracts';
import {and, desc, eq, gte, inArray, ne, sql} from 'drizzle-orm';
import {AiConnectionsService} from '../ai/ai-connections.service';
import {AiService} from '../ai/ai.service';
import {AppConfig} from '../config/env';
import {DB, Database} from '../database/database.module';
import {localize, toLocale} from '../i18n/locale';
import {shift} from '../links/daily-series';
import {LinksService} from '../links/links.service';
import {OverloadService} from '../links/overload/overload.service';
import {forEachUser} from '../scheduler/for-each-user';
import {SchedulerService} from '../scheduler/scheduler.service';
import {ServerActions} from '../sync/server-actions';
import {UsersService} from '../users/users.service';
import {
  parseQuestPicks,
  QUEST_PICK_INSTRUCTION,
  questPickContent,
} from './quest-ai';
import {
  baselineOf,
  completeSet,
  nextDifficulty,
  pickByRules,
  progressOf,
  QuestCandidate,
  targetOf,
  windowOf,
  xpOf,
} from './quest-rules';
import {QuestPauseSource, QuestTemplate} from './quest-template';
import {quests, questSettings} from './quests.schema';

export const QUEST_SKIP_ACTION = 'quests.skip';
export const QUEST_REROLL_ACTION = 'quests.reroll';

/** New quests are given from this hour of the owner's day (not at midnight, not at night). */
const FIRST_HOUR = 5;
/** Progress is read again at most this often for one owner (the page and Home ask often). */
const CHECK_EVERY_MS = 60_000;
/**
 * A quest of "no more than" (a quiet night) is judged only from this hour of the day after its
 * window: the night lasts till 04:00 and the phone's numbers reach the server late.
 */
const SETTLE_HOUR = 10;
/** The assistant gets this long to pick; then the rules do (the page waits for it). */
const AI_PICK_TIMEOUT_MS = 20_000;
/** How far back the numbers are read: the four whole weeks before this one, and this one. */
const READ_DAYS = 35;

type QuestRow = typeof quests.$inferSelect;

/**
 * Quests (docs/proposals/quests-and-achievements.md): sections register templates, the server
 * gives 3 dailies and 2 weeklies from the owner's own numbers (Links' daily series), checks the
 * progress hourly and when the page asks, and lets an unfinished quest quietly expire.
 * The assistant picks among the candidates when allowed; without it the rules do.
 *
 * A sync client never gives or completes quests: they arrive with the sync, like achievements.
 */
@Injectable()
export class QuestsService implements OnModuleInit {
  private readonly logger = new Logger(QuestsService.name);
  private readonly templates: QuestTemplate[] = [];
  private readonly pauses: QuestPauseSource[] = [];
  /** One refresh of an owner at a time: two at once would give a set twice. */
  private readonly running = new Map<string, Promise<void>>();
  private readonly checkedAt = new Map<string, number>();
  private readonly isSyncClient: boolean;

  constructor(
    @Inject(DB) private readonly db: Database,
    @Inject(ConfigService) config: AppConfig,
    private readonly users: UsersService,
    private readonly links: LinksService,
    private readonly overload: OverloadService,
    private readonly ai: AiService,
    private readonly connections: AiConnectionsService,
    private readonly scheduler: SchedulerService,
    private readonly actions: ServerActions,
  ) {
    this.isSyncClient = config.get('SYNC_MODE', {infer: true}) === 'client';
  }

  register(template: QuestTemplate): void {
    this.templates.push(template);
  }

  registerPause(source: QuestPauseSource): void {
    this.pauses.push(source);
  }

  onModuleInit(): void {
    this.actions.register(QUEST_SKIP_ACTION, (userId, args) =>
      this.skip(userId, String(args['id'])),
    );
    this.actions.register(QUEST_REROLL_ACTION, userId => this.reroll(userId));
    this.scheduler.register({
      name: 'quests.refresh',
      cron: '50 * * * *',
      // Made from the demo data too: nothing outside is asked (the assistant aside, which a
      // demo has none of, so the rules pick).
      demo: true,
      handler: async () =>
        forEachUser('quests.refresh', await this.users.findAll(), user =>
          this.refresh(user.id, true),
        ),
    });
  }

  /** Today's and this week's quests; checks the progress first (and gives new ones if due). */
  async overview(
    userId: string,
    options: {early?: boolean} = {},
  ): Promise<QuestsOverview> {
    await this.refresh(userId, false, options.early);
    const user = await this.users.findById(userId);
    const locale = user?.locale;
    const today = this.todayOf(user);
    const settings = await this.settingsRow(userId);
    const monday = windowOf('weekly', today).startsOn;
    const rows = await this.db
      .select()
      .from(quests)
      .where(and(eq(quests.userId, userId), gte(quests.endsOn, today)));
    const xp = await this.doneXp(userId);
    const paused = await this.paused(userId, today);
    const shown = rows
      .filter(row => row.status !== 'skipped' && row.startsOn >= monday)
      .flatMap(row => this.toQuest(row, locale));
    return {
      enabled: settings.enabled,
      quests: shown.sort(
        (a, b) =>
          Number(a.kind === 'weekly') - Number(b.kind === 'weekly') ||
          a.templateId.localeCompare(b.templateId),
      ),
      xp,
      rerollAvailable:
        settings.enabled &&
        !paused &&
        settings.rerolledOn !== today &&
        shown.some(q => q.kind === 'daily' && q.status === 'active'),
      paused,
      overload: await this.overloaded(userId),
    };
  }

  /** Gives up a quest: no XP, nothing lost, never counted against the owner. */
  async skip(userId: string, id: string): Promise<void> {
    await this.db
      .update(quests)
      .set({status: 'skipped'})
      .where(
        and(
          eq(quests.userId, userId),
          eq(quests.id, id),
          eq(quests.status, 'active'),
        ),
      );
  }

  /**
   * Swaps today's unfinished quests for others, once a day; returns how many new ones came.
   * With nothing to swap to (the other sections have no numbers yet) nothing changes and the
   * day's swap is not spent.
   */
  async reroll(userId: string): Promise<{swapped: number}> {
    let swapped = 0;
    await this.exclusive(userId, async () => {
      const user = await this.users.findById(userId);
      const today = this.todayOf(user);
      const settings = await this.settingsRow(userId);
      if (
        !settings.enabled ||
        settings.rerolledOn === today ||
        (await this.paused(userId, today))
      ) {
        return;
      }
      const todays = await this.db
        .select({
          id: quests.id,
          templateId: quests.templateId,
          status: quests.status,
        })
        .from(quests)
        .where(
          and(
            eq(quests.userId, userId),
            eq(quests.kind, 'daily'),
            eq(quests.startsOn, today),
          ),
        );
      const open = todays.filter(q => q.status === 'active');
      const overload = await this.overloaded(userId);
      const others = (
        await this.candidates(
          userId,
          'daily',
          today,
          settings.offModules,
          new Set(todays.map(q => q.templateId)),
        )
      ).filter(c => !overload || c.template.rest);
      if (!open.length || !others.length) {
        return;
      }
      // New ones first: as many old ones are put aside as new ones came (fewer alternatives
      // than open quests swap only some), so the day never ends up with fewer quests.
      swapped = await this.give(userId, 'daily', today, open.length, settings);
      if (!swapped) {
        return;
      }
      await this.db
        .update(quests)
        .set({status: 'skipped'})
        .where(
          and(
            eq(quests.userId, userId),
            inArray(
              quests.id,
              open.slice(0, swapped).map(q => q.id),
            ),
            eq(quests.status, 'active'),
          ),
        );
      await this.saveSettings(userId, {rerolledOn: today});
      // A new quest may be done already, like one given in the morning (see refresh).
      const timeZone = this.users.timeZoneOf(user);
      await this.check(
        userId,
        today,
        Number(zonedDateTime(new Date(), timeZone).time.slice(0, 2)),
        timeZone,
      );
    });
    return {swapped};
  }

  /** XP of all done quests (it goes into the level). */
  async doneXp(userId: string): Promise<number> {
    const [{xp}] = await this.db
      .select({xp: sql<number>`coalesce(sum(${quests.xp}), 0)::int`})
      .from(quests)
      .where(and(eq(quests.userId, userId), eq(quests.status, 'done')));
    return xp;
  }

  /**
   * Minutes of games the quests done on `day` (the owner's day) earn: QUEST_GAME_MINUTES each, at
   * most QUEST_GAME_MINUTES_CAP. Read by Activity for the limit of games.
   */
  async gameMinutes(userId: string, day: LocalDate): Promise<number> {
    const done = await this.doneOn(userId, day);
    return Math.min(
      QUEST_GAME_MINUTES_CAP,
      done.reduce((sum, q) => sum + QUEST_GAME_MINUTES[q.kind], 0),
    );
  }

  /** Today in quests, for the evening summary; `null` — quests are off or none were given. */
  async today(userId: string): Promise<QuestDay | null> {
    const user = await this.users.findById(userId);
    const today = this.todayOf(user);
    if (!(await this.settingsRow(userId)).enabled) {
      return null;
    }
    const daily = await this.db
      .select({status: quests.status})
      .from(quests)
      .where(
        and(
          eq(quests.userId, userId),
          eq(quests.kind, 'daily'),
          eq(quests.startsOn, today),
          ne(quests.status, 'skipped'),
        ),
      );
    const doneToday = await this.doneOn(userId, today);
    if (!daily.length && !doneToday.length) {
      return null;
    }
    return {
      done: daily.filter(q => q.status === 'done').length,
      total: daily.length,
      xp: doneToday.reduce((sum, q) => sum + q.xp, 0),
      gameMinutes: await this.gameMinutes(userId, today),
    };
  }

  /**
   * The quests done on a day of the owner's own: by when they were done, but never after their
   * window — a quiet night is judged the next morning, a daily one checked at 00:50, and both
   * still belong to their own day.
   */
  private async doneOn(userId: string, day: LocalDate) {
    const user = await this.users.findById(userId);
    const timeZone = this.users.timeZoneOf(user);
    // Two days back covers any time zone; the exact day is told apart below.
    const since = new Date(Date.parse(`${day}T00:00:00Z`) - 2 * 86_400_000);
    const rows = await this.db
      .select({
        kind: quests.kind,
        xp: quests.xp,
        endsOn: quests.endsOn,
        completedAt: quests.completedAt,
      })
      .from(quests)
      .where(
        and(
          eq(quests.userId, userId),
          eq(quests.status, 'done'),
          gte(quests.completedAt, since),
        ),
      );
    return rows.filter(row => {
      if (!row.completedAt) {
        return false;
      }
      const doneOn = zonedDateTime(row.completedAt, timeZone).date;
      return (doneOn < row.endsOn ? doneOn : row.endsOn) === day;
    });
  }

  async settings(userId: string): Promise<QuestSettings> {
    const row = await this.settingsRow(userId);
    return {
      enabled: row.enabled,
      ai: row.ai,
      offModules: row.offModules,
      modules: [...new Set(this.templates.map(t => t.module))],
    };
  }

  async updateSettings(
    userId: string,
    input: QuestSettingsInput,
  ): Promise<QuestSettings> {
    const known = new Set(this.templates.map(t => t.module));
    await this.saveSettings(userId, {
      enabled: input.enabled,
      ai: input.ai,
      offModules: input.offModules.filter(module => known.has(module)),
    });
    return this.settings(userId);
  }

  /**
   * Checks the progress of the active quests, lets the ones whose window is over expire and
   * gives new ones when due. `force` — the hourly job, not limited by CHECK_EVERY_MS.
   */
  async refresh(userId: string, force = false, early = false): Promise<void> {
    if (this.isSyncClient) {
      return;
    }
    const last = this.checkedAt.get(userId) ?? 0;
    if (!force && Date.now() - last < CHECK_EVERY_MS) {
      return;
    }
    this.checkedAt.set(userId, Date.now());
    await this.exclusive(userId, async () => {
      const settings = await this.settingsRow(userId);
      if (!settings.enabled) {
        return;
      }
      const user = await this.users.findById(userId);
      const today = this.todayOf(user);
      const hour = Number(
        zonedDateTime(new Date(), this.users.timeZoneOf(user)).time.slice(0, 2),
      );
      // `early` — the morning digest of an owner who set it before FIRST_HOUR.
      for (const kind of hour < FIRST_HOUR && !early ? [] : QUEST_KINDS) {
        // A gentle day has no quests of the day; the week's stay.
        if (kind === 'daily' && (await this.paused(userId, today))) {
          continue;
        }
        const {startsOn} = windowOf(kind, today);
        const given = await this.db.$count(
          quests,
          and(
            eq(quests.userId, userId),
            eq(quests.kind, kind),
            eq(quests.startsOn, startsOn),
          ),
        );
        if (given === 0) {
          await this.give(userId, kind, today, QUEST_COUNTS[kind], settings);
        }
      }
      // After giving: a quest given at noon may be done already (the morning's diary entry).
      await this.check(userId, today, hour, this.users.timeZoneOf(user));
    });
  }

  /** The progress of the active quests; done when reached, expired when the window is over. */
  private async check(
    userId: string,
    today: LocalDate,
    hour: number,
    timeZone: string,
  ): Promise<void> {
    const active = await this.db
      .select()
      .from(quests)
      .where(and(eq(quests.userId, userId), eq(quests.status, 'active')));
    if (!active.length) {
      return;
    }
    const from = active.reduce(
      (min, q) => (q.startsOn < min ? q.startsOn : min),
      today,
    );
    const metrics = await this.readMetrics(
      userId,
      active.flatMap(q => this.template(q.templateId)?.metric ?? []),
      from,
      today,
    );
    for (const quest of active) {
      const template = this.template(quest.templateId);
      if (!template) {
        await this.finish(quest, 'expired');
        continue;
      }
      const below = template.direction === 'below';
      // "No more than" waits till its night is over and its numbers have come.
      const over = below
        ? shift(quest.endsOn, 1) < today ||
          (shift(quest.endsOn, 1) === today && hour >= SETTLE_HOUR)
        : quest.endsOn < today;
      const {value, known} = progressOf(
        template,
        metrics.get(template.metric) ?? null,
        this.countsFrom(quest, timeZone),
        quest.endsOn,
      );
      const reached = below
        ? over && known > 0 && value <= quest.target
        : value >= quest.target;
      if (reached) {
        await this.finish(quest, 'done', value);
      } else if (over) {
        // A quest of a gentle day was not missed: it was put aside.
        const gentle =
          quest.kind === 'daily' && (await this.paused(userId, quest.endsOn));
        await this.finish(quest, gentle ? 'skipped' : 'expired', value);
      } else if (value !== quest.progress) {
        await this.db
          .update(quests)
          .set({progress: value})
          .where(and(eq(quests.userId, userId), eq(quests.id, quest.id)));
      }
    }
  }

  private async finish(
    quest: QuestRow,
    status: 'done' | 'expired' | 'skipped',
    progress = quest.progress,
  ): Promise<void> {
    await this.db
      .update(quests)
      .set({
        status,
        progress,
        completedAt: status === 'done' ? new Date() : null,
      })
      .where(
        and(
          eq(quests.userId, quest.userId),
          eq(quests.id, quest.id),
          eq(quests.status, 'active'),
        ),
      );
  }

  /**
   * The first day a quest counts: its window's, or the day it was given if later — a week given
   * on a Thursday has a target for the days left of it, so Monday to Wednesday do not count.
   */
  private countsFrom(quest: QuestRow, timeZone: string): LocalDate {
    const given = zonedDateTime(quest.createdAt, timeZone).date;
    return given > quest.startsOn && given <= quest.endsOn
      ? given
      : quest.startsOn;
  }

  /** Gives `count` quests of a kind for the window that holds `today`. */
  private async give(
    userId: string,
    kind: QuestKind,
    today: LocalDate,
    count: number,
    settings: typeof questSettings.$inferSelect,
  ): Promise<number> {
    const window = windowOf(kind, today);
    const inWindow = await this.db
      .select({templateId: quests.templateId})
      .from(quests)
      .where(
        and(
          eq(quests.userId, userId),
          eq(quests.kind, kind),
          eq(quests.startsOn, window.startsOn),
        ),
      );
    const used = new Set(inWindow.map(q => q.templateId));
    const candidates = await this.candidates(
      userId,
      kind,
      today,
      settings.offModules,
      used,
    );
    if (!candidates.length) {
      return 0;
    }
    const previous = await this.db
      .select({templateId: quests.templateId})
      .from(quests)
      .where(
        and(
          eq(quests.userId, userId),
          eq(quests.kind, kind),
          eq(
            quests.startsOn,
            shift(window.startsOn, kind === 'daily' ? -1 : -7),
          ),
        ),
      );
    const givenLastTime = new Set(previous.map(q => q.templateId));
    const overload = await this.overloaded(userId);
    const byRules = pickByRules(candidates, count, {
      overload,
      givenLastTime,
      seed: `${userId}|${today}|${kind}|${used.size}`,
    });
    const byAi = settings.ai
      ? await this.pickByAi(userId, kind, count, candidates, {
          today,
          overload,
          givenLastTime,
        })
      : [];
    // The assistant's picks first; the rules fill in what it left and keep the guards.
    let picked = completeSet([], [...byAi, ...byRules], count);
    if (overload && picked.some(c => !c.template.rest)) {
      picked = byRules;
    }
    if (
      picked.every(c => c.template.work) &&
      byRules.some(c => !c.template.work)
    ) {
      picked = byRules;
    }
    if (!picked.length) {
      return 0;
    }
    const fromAi = new Set(byAi);
    const inserted = await this.db
      .insert(quests)
      .values(
        picked.map(c => ({
          userId,
          templateId: c.template.id,
          kind,
          difficulty: c.difficulty,
          target: c.target,
          xp: c.xp,
          startsOn: window.startsOn,
          endsOn: window.endsOn,
          pickedBy: fromAi.has(c) ? ('ai' as const) : ('rules' as const),
        })),
      )
      .onConflictDoNothing()
      .returning({id: quests.id});
    return inserted.length;
  }

  /** Every template that can be given now, with its target from the owner's numbers. */
  private async candidates(
    userId: string,
    kind: QuestKind,
    today: LocalDate,
    offModules: string[],
    used: Set<string>,
  ): Promise<QuestCandidate[]> {
    const templates = this.templates.filter(
      t =>
        t.kinds.includes(kind) &&
        t.description[kind] &&
        !offModules.includes(t.module) &&
        !used.has(t.id),
    );
    const metrics = await this.readMetrics(
      userId,
      templates.map(t => t.metric),
      shift(today, -READ_DAYS),
      today,
    );
    const history = await this.db
      .select({
        templateId: quests.templateId,
        status: quests.status,
        difficulty: quests.difficulty,
      })
      .from(quests)
      .where(
        and(
          eq(quests.userId, userId),
          eq(quests.kind, kind),
          inArray(
            quests.templateId,
            templates.map(t => t.id),
          ),
        ),
      )
      .orderBy(desc(quests.startsOn))
      .limit(500);
    const window = windowOf(kind, today);
    // A week given on a Thursday is for the days left of it.
    const share =
      kind === 'weekly'
        ? (dayNumber(window.endsOn) - dayNumber(today) + 1) / 7
        : 1;

    return templates.flatMap(template => {
      const metric = metrics.get(template.metric) ?? null;
      const baseline =
        template.direction === 'below'
          ? knownDays(metric, today) >= 7
            ? {usual: 0, best: 0}
            : null
          : baselineOf(template, kind, metric, today);
      if (!baseline) {
        return [];
      }
      const difficulty = nextDifficulty(
        history.filter(h => h.templateId === template.id),
      );
      const full = targetOf(template, kind, difficulty, baseline);
      if (full === null) {
        return [];
      }
      const target =
        share < 1 && template.direction !== 'below'
          ? Math.max(
              template.count === 'days' ? 1 : template.min,
              Math.round((full * share) / template.step) * template.step,
            )
          : full;
      return [
        {
          template,
          kind,
          difficulty,
          target,
          xp: xpOf(kind, difficulty),
          usual: baseline.usual,
          best: baseline.best,
        },
      ];
    });
  }

  /**
   * The assistant's choice through the light-task connection; `[]` when it is off, fails or
   * answers nothing usable (the rules pick then). Sections hidden from a shared model are not
   * offered to it.
   */
  private async pickByAi(
    userId: string,
    kind: QuestKind,
    count: number,
    candidates: QuestCandidate[],
    context: {today: LocalDate; overload: boolean; givenLastTime: Set<string>},
  ): Promise<QuestCandidate[]> {
    try {
      const hidden = await this.ai.hiddenFromShared(userId);
      const offered = candidates.filter(
        c =>
          !hidden.includes(c.template.module) &&
          (!context.overload || c.template.rest),
      );
      if (offered.length <= count) {
        return [];
      }
      // Only the light-task connection (a local model, free): the picks are not worth the
      // active connection's money, and the rules pick well enough.
      if (!(await this.connections.light(userId))) {
        return [];
      }
      const answer = await withTimeout(
        this.ai.complete(
          userId,
          QUEST_PICK_INSTRUCTION,
          questPickContent(kind, count, offered, {
            weekday: new Date(`${context.today}T00:00:00Z`).getUTCDay(),
            givenLastTime: [...context.givenLastTime],
          }),
          undefined,
          {light: true, lightOnly: true, keepLanguage: true},
        ),
        AI_PICK_TIMEOUT_MS,
      );
      return parseQuestPicks(answer, offered);
    } catch (error) {
      this.logger.debug(`Quests picked by the rules: ${String(error)}`);
      return [];
    }
  }

  /** The daily numbers by key, each section asked once. */
  private async readMetrics(
    userId: string,
    keys: string[],
    from: LocalDate,
    to: LocalDate,
  ): Promise<Map<string, DailyMetric>> {
    const wanted = new Set(keys);
    const modules = [...new Set([...wanted].map(key => key.split('.')[0]))];
    const metrics = await this.links.dailyMetrics(userId, {from, to}, modules);
    return new Map(metrics.filter(m => wanted.has(m.key)).map(m => [m.key, m]));
  }

  private toQuest(row: QuestRow, locale: string | undefined): Quest[] {
    const template = this.template(row.templateId);
    const description = template?.description[row.kind];
    if (!template || !description) {
      return [];
    }
    const target = new Intl.NumberFormat(toLocale(locale), {
      maximumFractionDigits: 1,
    }).format(row.target);
    return [
      {
        id: row.id,
        templateId: row.templateId,
        module: template.module,
        kind: row.kind,
        icon: template.icon,
        title: localize(template.title, locale),
        description: localize(description, locale).replace('{target}', target),
        difficulty: row.difficulty,
        progress: row.progress,
        target: row.target,
        direction: template.direction ?? 'up',
        xp: row.xp,
        status: row.status,
        startsOn: row.startsOn,
        endsOn: row.endsOn,
        completedAt: row.completedAt?.toISOString() ?? null,
        rest: Boolean(template.rest),
      },
    ];
  }

  private template(id: string): QuestTemplate | undefined {
    return this.templates.find(t => t.id === id);
  }

  private async paused(userId: string, day: LocalDate): Promise<boolean> {
    for (const source of this.pauses) {
      try {
        if (await source.paused(userId, day)) {
          return true;
        }
      } catch (error) {
        this.logger.warn(
          `Pause of ${source.module} was not read: ${String(error)}`,
        );
      }
    }
    return false;
  }

  private async overloaded(userId: string): Promise<boolean> {
    try {
      const status = await this.overload.status(userId);
      return status.enabled && status.high;
    } catch {
      return false;
    }
  }

  private async settingsRow(
    userId: string,
  ): Promise<typeof questSettings.$inferSelect> {
    const [row] = await this.db
      .select()
      .from(questSettings)
      .where(eq(questSettings.userId, userId));
    return (
      row ?? {userId, enabled: true, ai: true, offModules: [], rerolledOn: null}
    );
  }

  /** Writes only the fields given: the owner's toggles and the server's day of the swap apart. */
  private async saveSettings(
    userId: string,
    values: Partial<Omit<typeof questSettings.$inferSelect, 'userId'>>,
  ): Promise<void> {
    await this.db
      .insert(questSettings)
      .values({userId, ...values})
      .onConflictDoUpdate({target: questSettings.userId, set: values});
  }

  private todayOf(user: Parameters<UsersService['timeZoneOf']>[0]): LocalDate {
    return zonedDateTime(new Date(), this.users.timeZoneOf(user)).date;
  }

  private async exclusive(userId: string, work: () => Promise<void>) {
    const previous = this.running.get(userId) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(work);
    this.running.set(userId, next);
    try {
      await next;
    } finally {
      if (this.running.get(userId) === next) {
        this.running.delete(userId);
      }
    }
  }
}

/** Days of a number known in the four weeks before today. */
function knownDays(metric: DailyMetric | null, today: LocalDate): number {
  const from = shift(today, -28);
  return (metric?.days ?? []).filter(d => d.day >= from && d.day < today)
    .length;
}

function dayNumber(day: LocalDate): number {
  return Date.parse(`${day}T00:00:00Z`) / 86_400_000;
}

/** The promise's answer, or a failure after `ms` (the work itself may still finish later). */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`no answer in ${ms} ms`)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

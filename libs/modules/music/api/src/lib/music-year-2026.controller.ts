import {Controller, Get, Inject} from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
  DB,
  Database,
  localDaysRange,
  UsersService,
} from '@pd/api-core';
import {MusicYear} from '@pd/contracts';
import {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  gte,
  lt,
  sql,
} from 'drizzle-orm';
import {scrobbles} from './music.schema';

const YEAR = 2026;
const TOP = 5;
/** A longer gap between two plays is a pause, not a long song. */
const LONGEST_TRACK_SECONDS = 600;
/** The plays have no duration: the last one before a pause counts as an average song. */
const AVERAGE_TRACK_SECONDS = 240;

/**
 * ONE-OFF, deleted on 2027-01-05 (see contracts/year-2026.ts): the music of the year for
 * the "year in review" slides, in one request.
 */
@Controller('music/year-2026')
export class MusicYear2026Controller {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly users: UsersService,
  ) {}

  @Get()
  async year(@CurrentUser() user: AuthUser): Promise<MusicYear> {
    const timeZone = this.users.timeZoneOf(await this.users.findById(user.id));
    const inYear = this.playsOf(user.id, timeZone, YEAR);
    const plays = count();

    const [[total], [previous], artists, tracks, months, hours, discovery] =
      await Promise.all([
        this.db
          .select({plays, artists: countDistinct(scrobbles.artist)})
          .from(scrobbles)
          .where(inYear),
        this.db
          .select({plays})
          .from(scrobbles)
          .where(this.playsOf(user.id, timeZone, YEAR - 1)),
        this.db
          .select({name: scrobbles.artist, plays})
          .from(scrobbles)
          .where(inYear)
          .groupBy(scrobbles.artist)
          .orderBy(desc(plays), asc(scrobbles.artist))
          .limit(TOP),
        this.db
          .select({artist: scrobbles.artist, name: scrobbles.track, plays})
          .from(scrobbles)
          .where(inYear)
          .groupBy(scrobbles.artist, scrobbles.track)
          .orderBy(desc(plays), asc(scrobbles.artist), asc(scrobbles.track))
          .limit(TOP),
        this.months(user.id, timeZone),
        this.hours(user.id, timeZone),
        this.discovery(user.id, timeZone),
      ]);
    return {
      plays: total.plays,
      previousPlays: previous.plays,
      hours,
      months,
      artistCount: total.artists,
      artists,
      tracks,
      discovery,
    };
  }

  private playsOf(userId: string, timeZone: string, year: number) {
    const {start, end} = localDaysRange(timeZone, {
      from: `${year}-01-01`,
      to: `${year}-12-31`,
    });
    return and(
      eq(scrobbles.userId, userId),
      gte(scrobbles.playedAt, start),
      lt(scrobbles.playedAt, end),
    );
  }

  private async months(userId: string, timeZone: string): Promise<number[]> {
    const month = monthOf(sql`${scrobbles.playedAt}`, timeZone);
    const rows = await this.db
      .select({month, plays: count()})
      .from(scrobbles)
      .where(this.playsOf(userId, timeZone, YEAR))
      // By its position: the time zone is a parameter, and two of them are not one expression.
      .groupBy(sql`1`);
    const byMonth = new Map(rows.map(row => [row.month, row.plays]));
    return Array.from({length: 12}, (_, index) => byMonth.get(index + 1) ?? 0);
  }

  /** From one play to the next one: skipped songs count short, pauses do not count. */
  private async hours(userId: string, timeZone: string): Promise<number> {
    const gaps = this.db
      .select({
        seconds:
          sql<number>`extract(epoch from lead(${scrobbles.playedAt}) over (order by ${scrobbles.playedAt}) - ${scrobbles.playedAt})`.as(
            'seconds',
          ),
      })
      .from(scrobbles)
      .where(this.playsOf(userId, timeZone, YEAR))
      .as('gaps');
    const [row] = await this.db
      .select({
        seconds: sql<number>`coalesce(sum(case when ${gaps.seconds} <= ${LONGEST_TRACK_SECONDS} then ${gaps.seconds} else ${AVERAGE_TRACK_SECONDS} end), 0)::float`,
      })
      .from(gaps);
    return Math.round(row.seconds / 3600);
  }

  /** The first play is looked for in the whole history, not only in this year. */
  private async discovery(
    userId: string,
    timeZone: string,
  ): Promise<MusicYear['discovery']> {
    const {start} = localDaysRange(timeZone, {
      from: `${YEAR}-01-01`,
      to: `${YEAR}-12-31`,
    });
    const [row] = await this.db
      .select({
        name: scrobbles.artist,
        plays: count(),
        month: monthOf(sql`min(${scrobbles.playedAt})`, timeZone),
      })
      .from(scrobbles)
      .where(eq(scrobbles.userId, userId))
      .groupBy(scrobbles.artist)
      .having(gte(sql`min(${scrobbles.playedAt})`, start.toISOString()))
      .orderBy(desc(count()), asc(scrobbles.artist))
      .limit(1);
    return row ?? null;
  }
}

function monthOf(at: ReturnType<typeof sql>, timeZone: string) {
  return sql<number>`extract(month from ${at} at time zone ${timeZone})::int`;
}

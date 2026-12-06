import {BadRequestException, Inject, Injectable} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {AppConfig, DB, Database} from '@pd/api-core';
import {
  MusicStats,
  MusicTopItem,
  MusicTopPeriod,
  MusicTops,
  NowPlaying,
  ScrobbleSource,
  todayIn,
} from '@pd/contracts';
import {and, count, desc, eq, gt, gte, isNotNull, or, sql} from 'drizzle-orm';
import {LastfmService} from './lastfm.service';
import {ListenbrainzService} from './listenbrainz.service';
import {musicSettings, MusicSettingsRow, scrobbles} from './music.schema';
import {fillPlaysByDay} from './plays-by-day';

const STATS_DAYS = 30;
const RECENT_LIMIT = 10;
const TOP_LIMIT = 10;
const PERIOD_DAYS: Record<MusicTopPeriod, number | null> = {
  '7day': 7,
  '1month': 30,
  '12month': 365,
  overall: null,
};

/**
 * The plays whatever their source: the source the owner chose (Last.fm or ListenBrainz) brings
 * new ones, and the statistics and tops are counted from the stored history — no source reads
 * tops for us any more (Last.fm wants Pro for them since 2026-12-01).
 */
@Injectable()
export class ScrobblesService {
  constructor(
    @Inject(DB) private readonly db: Database,
    @Inject(ConfigService) private readonly config: AppConfig,
    private readonly lastfm: LastfmService,
    private readonly listenbrainz: ListenbrainzService,
  ) {}

  /** The chosen source, if it is connected. */
  async source(userId: string): Promise<ScrobbleSource | null> {
    return activeSource(await this.lastfm.getSettings(userId));
  }

  /** Switches the source; only a connected one can be chosen. */
  async setSource(userId: string, source: ScrobbleSource): Promise<void> {
    const settings = await this.lastfm.getSettings(userId);
    if (!activeSource(settings && {...settings, scrobbleSource: source})) {
      throw new BadRequestException(`${source} is not connected`);
    }
    await this.db
      .update(musicSettings)
      .set({scrobbleSource: source, lastError: null, lastSyncedAt: null})
      .where(eq(musicSettings.userId, userId));
    await this.sync(userId);
  }

  /** Users whose chosen source is connected (for the background job). */
  async connectedUserIds(): Promise<string[]> {
    const s = musicSettings;
    const rows = await this.db
      .select({userId: s.userId})
      .from(s)
      .where(
        or(
          and(eq(s.scrobbleSource, 'lastfm'), isNotNull(s.lastfmUsername)),
          and(
            eq(s.scrobbleSource, 'listenbrainz'),
            isNotNull(s.listenbrainzUsername),
          ),
        ),
      );
    return rows.map(row => row.userId);
  }

  /** Loads new plays from the chosen source. */
  async sync(userId: string): Promise<void> {
    const source = await this.source(userId);
    if (source === 'lastfm') {
      await this.lastfm.sync(userId);
    } else if (source === 'listenbrainz') {
      await this.listenbrainz.sync(userId);
    }
  }

  /** "Now playing" from the chosen source. */
  async nowPlaying(userId: string): Promise<NowPlaying | null> {
    const source = await this.source(userId);
    if (source === 'lastfm') {
      return this.lastfm.nowPlaying(userId);
    }
    return source === 'listenbrainz'
      ? this.listenbrainz.nowPlaying(userId)
      : null;
  }

  /** All the stored plays; `null` — no source connected. */
  async total(userId: string): Promise<number | null> {
    return (await this.source(userId))
      ? this.db.$count(scrobbles, eq(scrobbles.userId, userId))
      : null;
  }

  async stats(userId: string): Promise<MusicStats> {
    const timeZone = this.config.get('APP_TIMEZONE', {infer: true});
    const today = todayIn(timeZone);
    const since = new Date(Date.now() - (STATS_DAYS + 1) * 24 * 60 * 60 * 1000);

    // The play day is computed in the user's time zone, not in UTC.
    const counts = await this.db
      .select({
        day: sql<string>`to_char(${scrobbles.playedAt} AT TIME ZONE ${timeZone}, 'YYYY-MM-DD')`,
        plays: sql<number>`count(*)::int`,
      })
      .from(scrobbles)
      .where(and(eq(scrobbles.userId, userId), gt(scrobbles.playedAt, since)))
      .groupBy(sql`1`);
    const playsByDay = fillPlaysByDay(counts, today, STATS_DAYS);

    const recent = await this.db
      .select()
      .from(scrobbles)
      .where(eq(scrobbles.userId, userId))
      .orderBy(desc(scrobbles.playedAt))
      .limit(RECENT_LIMIT);

    return {
      totalScrobbles: await this.total(userId),
      today: playsByDay.at(-1)?.plays ?? 0,
      playsByDay,
      recent: recent.map(r => ({
        track: r.track,
        artist: r.artist,
        album: r.album,
        playedAt: r.playedAt.toISOString(),
      })),
    };
  }

  /** The most played artists, tracks and albums of a period; `null` — no source connected. */
  async tops(
    userId: string,
    period: MusicTopPeriod,
  ): Promise<MusicTops | null> {
    if (!(await this.source(userId))) {
      return null;
    }
    const days = PERIOD_DAYS[period];
    const since = days && new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const s = scrobbles;
    const where = and(
      eq(s.userId, userId),
      ...(since ? [gte(s.playedAt, since)] : []),
    );
    const plays = count();

    const artists = await this.db
      .select({artist: s.artist, plays})
      .from(s)
      .where(where)
      .groupBy(s.artist)
      .orderBy(desc(plays), s.artist)
      .limit(TOP_LIMIT);
    const tracks = await this.db
      .select({artist: s.artist, track: s.track, plays})
      .from(s)
      .where(where)
      .groupBy(s.artist, s.track)
      .orderBy(desc(plays), s.artist, s.track)
      .limit(TOP_LIMIT);
    // A play without an album belongs to no album.
    const albums = await this.db
      .select({artist: s.artist, album: sql<string>`${s.album}`, plays})
      .from(s)
      .where(and(where, sql`${s.album} <> ''`))
      .groupBy(s.artist, s.album)
      .orderBy(desc(plays), s.artist, s.album)
      .limit(TOP_LIMIT);

    return {
      period,
      artists: artists.map(r => topItem(r.artist, null, r.plays)),
      tracks: tracks.map(r =>
        topItem(r.track, r.artist, r.plays, lastfmPage(r.artist, '_', r.track)),
      ),
      albums: albums.map(r =>
        topItem(r.album, r.artist, r.plays, lastfmPage(r.artist, r.album)),
      ),
    };
  }
}

/** The chosen source when it is connected. */
function activeSource(
  settings: MusicSettingsRow | undefined | null,
): ScrobbleSource | null {
  if (settings?.scrobbleSource === 'listenbrainz') {
    return settings.listenbrainzUsername ? 'listenbrainz' : null;
  }
  return settings?.lastfmUsername ? 'lastfm' : null;
}

function topItem(
  name: string,
  artist: string | null,
  playcount: number,
  url = lastfmPage(name),
): MusicTopItem {
  return {name, artist, playcount, url, imageUrl: null};
}

/** The page of an artist, album or track on the Last.fm site (no API: it needs no key). */
function lastfmPage(...parts: string[]): string {
  const path = parts
    .map(part =>
      part === '_' ? part : encodeURIComponent(part).replace(/%20/g, '+'),
    )
    .join('/');
  return `https://www.last.fm/music/${path}`;
}

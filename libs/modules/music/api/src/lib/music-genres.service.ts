import {Inject, Injectable, Logger} from '@nestjs/common';
import {DB, Database} from '@pd/api-core';
import {LocalDate, MusicGenreShare, MusicTops} from '@pd/contracts';
import {sql} from 'drizzle-orm';
import {
  MusicbrainzClient,
  MusicbrainzUnavailableError,
} from './clients/musicbrainz.client';
import {genreSpellingKey, leadArtist, topGenres} from './music-genres';
import {musicArtistGenres, scrobbles} from './music.schema';

/** Artists whose genres are read per run: two requests each, at one request a second. */
const ARTISTS_PER_RUN = 10;
/** MusicBrainz busy for this many artists in a row: the rest waits for the next run. */
const BUSY_LIMIT = 3;
/** Genres shown in a top. */
const TOP_GENRES = 10;

/**
 * The genres of the music listened to, by artist: from MusicBrainz, read once per artist, the
 * most played first, a portion at every sync. (Spotify gives new apps no genres any more;
 * Last.fm tags, the source of the artists read before December 2026, need a Pro account now.)
 * A play counts for each genre of its artist.
 */
@Injectable()
export class MusicGenresService {
  private readonly logger = new Logger(MusicGenresService.name);
  private readonly musicbrainz = new MusicbrainzClient();

  constructor(@Inject(DB) private readonly db: Database) {}

  /** Reads the genres of the next artists that have none yet. */
  async fill(userId: string): Promise<void> {
    const {rows} = await this.db.execute<{artist: string}>(sql`
      SELECT s.artist FROM ${scrobbles} s
      WHERE s.user_id = ${userId} AND NOT EXISTS (
        SELECT 1 FROM ${musicArtistGenres} g
        WHERE g.user_id = s.user_id AND g.artist = s.artist)
      GROUP BY s.artist ORDER BY count(*) DESC LIMIT ${ARTISTS_PER_RUN}
    `);
    if (!rows.length) {
      return;
    }
    const spellings = await this.spellings(userId);
    let busy = 0;
    for (const {artist} of rows) {
      let genres: string[];
      try {
        genres = await this.read(artist);
        busy = 0;
      } catch (error) {
        if (!(error instanceof MusicbrainzUnavailableError)) {
          this.logger.warn(`Genres of "${artist}" were not read: ${error}`);
          return;
        }
        if (++busy === BUSY_LIMIT) {
          return;
        }
        continue; // This artist is asked again at the next sync.
      }
      await this.db
        .insert(musicArtistGenres)
        .values({
          userId,
          artist,
          genres: genres.map(
            genre => spellings.get(genreSpellingKey(genre)) ?? genre,
          ),
        })
        .onConflictDoNothing();
    }
  }

  /** A joint credit MusicBrainz does not know ("A feat. B") gets the genres of its first artist. */
  private async read(artist: string): Promise<string[]> {
    const lead = leadArtist(artist);
    const genres =
      (await this.musicbrainz.getArtistGenres(artist)) ??
      (lead ? await this.musicbrainz.getArtistGenres(lead) : null);
    return topGenres(genres ?? []);
  }

  /**
   * How each genre is written already, the most used spelling: "hip hop" of a new artist joins
   * the "hip-hop" of the stored ones instead of starting a second genre in the tops and Links.
   */
  private async spellings(userId: string): Promise<Map<string, string>> {
    const {rows} = await this.db.execute<{genre: string}>(sql`
      SELECT g.genre FROM ${musicArtistGenres} a
      CROSS JOIN LATERAL unnest(a.genres) AS g(genre)
      WHERE a.user_id = ${userId}
      GROUP BY g.genre ORDER BY count(*) DESC, g.genre
    `);
    const spellings = new Map<string, string>();
    for (const {genre} of rows) {
      const key = genreSpellingKey(genre);
      if (!spellings.has(key)) {
        spellings.set(key, genre);
      }
    }
    return spellings;
  }

  /**
   * The genres played most since `since` (all the history without it), with their share of all
   * the plays then.
   */
  async top(userId: string, since: Date | null): Promise<MusicGenreShare[]> {
    const after = since ? sql`AND s.played_at >= ${since}` : sql``;
    const {rows} = await this.db.execute<{name: string; plays: number}>(sql`
      SELECT g.genre AS name, count(*)::int AS plays
      FROM ${scrobbles} s
      JOIN ${musicArtistGenres} a ON a.user_id = s.user_id AND a.artist = s.artist
      CROSS JOIN LATERAL unnest(a.genres) AS g(genre)
      WHERE s.user_id = ${userId} ${after}
      GROUP BY g.genre ORDER BY plays DESC, name LIMIT ${TOP_GENRES}
    `);
    const {rows: total} = await this.db.execute<{plays: number}>(sql`
      SELECT count(*)::int AS plays FROM ${scrobbles} s
      WHERE s.user_id = ${userId} ${after}
    `);
    const all = total[0]?.plays ?? 0;
    return rows.map(row => ({
      ...row,
      percent: all ? Math.round((row.plays / all) * 100) : 0,
    }));
  }

  /** Genres listened to for real: with at least `plays` plays (for the achievements). */
  async heard(userId: string, plays: number): Promise<number> {
    const {rows} = await this.db.execute<{genres: number}>(sql`
      SELECT count(*)::int AS genres FROM (
        SELECT g.genre FROM ${scrobbles} s
        JOIN ${musicArtistGenres} a ON a.user_id = s.user_id AND a.artist = s.artist
        CROSS JOIN LATERAL unnest(a.genres) AS g(genre)
        WHERE s.user_id = ${userId}
        GROUP BY g.genre HAVING count(*) >= ${plays}
      ) heard
    `);
    return rows[0]?.genres ?? 0;
  }

  /** The genres of these artists (any case), by the name as given. */
  async of(userId: string, artists: string[]): Promise<Map<string, string[]>> {
    const names = [...new Set(artists.map(name => name.toLowerCase()))];
    if (!names.length) {
      return new Map();
    }
    const {rows} = await this.db.execute<{
      artist: string;
      genres: string[];
    }>(sql`
      SELECT lower(artist) AS artist, genres FROM ${musicArtistGenres}
      WHERE user_id = ${userId} AND lower(artist) = ANY(${`{${names.map(name => JSON.stringify(name)).join(',')}}`}::text[])
    `);
    const byName = new Map(rows.map(row => [row.artist, row.genres]));
    return new Map(
      artists.map(name => [name, byName.get(name.toLowerCase()) ?? []]),
    );
  }

  /** A top with the genres of its artists and of the period. */
  async withGenres(userId: string, tops: MusicTops): Promise<MusicTops> {
    const of = await this.of(userId, [
      ...tops.artists.map(item => item.name),
      ...[...tops.tracks, ...tops.albums].map(item => item.artist ?? ''),
    ]);
    const tag = <T extends {name: string; artist: string | null}>(
      item: T,
      artist: string,
    ) => ({...item, genres: of.get(artist) ?? []});
    return {
      ...tops,
      artists: tops.artists.map(item => tag(item, item.name)),
      tracks: tops.tracks.map(item => tag(item, item.artist ?? '')),
      albums: tops.albums.map(item => tag(item, item.artist ?? '')),
      genres: await this.top(userId, periodStart(tops.period)),
    };
  }

  /**
   * Plays of the period's main genres day by day, in the user's time zone: what goes with a
   * good day may be a genre (Links).
   */
  async daily(
    userId: string,
    from: Date,
    to: Date,
    timeZone: string,
    genres: number,
  ): Promise<{genre: string; days: {day: LocalDate; value: number}[]}[]> {
    const {rows} = await this.db.execute<{
      genre: string;
      day: LocalDate;
      plays: number;
    }>(sql`
      WITH plays AS (
        SELECT g.genre, to_char(s.played_at AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS day
        FROM ${scrobbles} s
        JOIN ${musicArtistGenres} a ON a.user_id = s.user_id AND a.artist = s.artist
        CROSS JOIN LATERAL unnest(a.genres) AS g(genre)
        WHERE s.user_id = ${userId} AND s.played_at >= ${from} AND s.played_at < ${to}
      ), main AS (
        SELECT genre FROM plays GROUP BY genre ORDER BY count(*) DESC LIMIT ${genres}
      )
      SELECT genre, day, count(*)::int AS plays FROM plays
      WHERE genre IN (SELECT genre FROM main)
      GROUP BY genre, day
    `);
    const byGenre = new Map<string, {day: LocalDate; value: number}[]>();
    for (const row of rows) {
      byGenre.set(row.genre, [
        ...(byGenre.get(row.genre) ?? []),
        {day: row.day, value: row.plays},
      ]);
    }
    return [...byGenre].map(([genre, days]) => ({genre, days}));
  }
}

/** Where a Last.fm period starts; `null` — all the history. */
function periodStart(period: MusicTops['period']): Date | null {
  const days = {'7day': 7, '1month': 30, '12month': 365, overall: null}[period];
  return days === null ? null : new Date(Date.now() - days * 86_400_000);
}

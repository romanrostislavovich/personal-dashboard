import {users} from '@pd/api-core/schema';
import {
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

/**
 * Local copy of the plays (from Last.fm or ListenBrainz, see `musicSettings.scrobbleSource`). Stored to quickly compute
 * daily statistics (and, in the future, achievements) without hitting Last.fm on every request.
 */
export const scrobbles = pgTable(
  'music_scrobbles',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, {onDelete: 'cascade'}),
    playedAt: timestamp({withTimezone: true}).notNull(),
    artist: text().notNull(),
    track: text().notNull(),
    album: text(),
  },
  table => [
    // A repeated sync does not create duplicates.
    unique().on(table.userId, table.playedAt, table.track),
    index().on(table.userId, table.playedAt),
  ],
);

/**
 * Where the plays come from. The Last.fm API key is stored separately in SecretsService
 * (`music.lastfm.api-key`); a ListenBrainz profile is public and needs only its name.
 */
export const musicSettings = pgTable('music_settings', {
  userId: uuid()
    .primaryKey()
    .references(() => users.id, {onDelete: 'cascade'}),
  /** `ScrobbleSource`: the one the plays are read from; the other stays connected but idle. */
  scrobbleSource: text().notNull().default('lastfm'),
  lastfmUsername: text(),
  listenbrainzUsername: text(),
  /** The last sync of the chosen source and its error. */
  lastSyncedAt: timestamp({withTimezone: true}),
  lastError: text(),
  /** The whole Last.fm history is imported (see LastfmHistoryImport); null — still going. */
  historyImportedAt: timestamp({withTimezone: true}),
});

/**
 * The genres of an artist the user listens to, from MusicBrainz (Last.fm tags before December
 * 2026), read once (see MusicGenresService). `genres` empty — none known, or not the artist.
 */
export const musicArtistGenres = pgTable(
  'music_artist_genres',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, {onDelete: 'cascade'}),
    artist: text().notNull(),
    genres: text().array().notNull(),
    readAt: timestamp({withTimezone: true}).notNull().defaultNow(),
  },
  table => [unique().on(table.userId, table.artist)],
);

export type MusicSettingsRow = typeof musicSettings.$inferSelect;

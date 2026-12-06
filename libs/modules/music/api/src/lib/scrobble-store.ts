import {Database} from '@pd/api-core';
import {eq, max} from 'drizzle-orm';
import {musicSettings, scrobbles} from './music.schema';
import {scrobbleId} from './scrobble-id';

/** A play as any source gives it; `playedAt` null — playing now, not finished yet. */
export interface SourcePlay {
  track: string;
  artist: string;
  album: string | null;
  playedAt: Date | null;
}

/**
 * Stores finished plays; already stored ones are skipped. Returns how many finished plays there
 * were. The id is the same for the same play whichever source brought it (see scrobble-id.ts).
 */
export async function saveScrobbles(
  db: Database,
  userId: string,
  plays: SourcePlay[],
): Promise<number> {
  const played = plays.filter(
    (p): p is SourcePlay & {playedAt: Date} => p.playedAt !== null,
  );
  if (played.length > 0) {
    await db
      .insert(scrobbles)
      .values(
        played.map(p => ({
          id: scrobbleId(userId, p.playedAt, p.track),
          userId,
          playedAt: p.playedAt,
          artist: p.artist,
          track: p.track,
          album: p.album,
        })),
      )
      .onConflictDoNothing();
  }
  return played.length;
}

/** The newest stored play: a sync loads what came after it. */
export async function latestPlay(
  db: Database,
  userId: string,
): Promise<Date | null> {
  const [{latest}] = await db
    .select({latest: max(scrobbles.playedAt)})
    .from(scrobbles)
    .where(eq(scrobbles.userId, userId));
  return latest;
}

/** The outcome of the last sync of the chosen source, for the settings and Integrations. */
export async function setSyncResult(
  db: Database,
  userId: string,
  lastError: string | null,
): Promise<void> {
  await db
    .update(musicSettings)
    .set({lastSyncedAt: new Date(), lastError})
    .where(eq(musicSettings.userId, userId));
}

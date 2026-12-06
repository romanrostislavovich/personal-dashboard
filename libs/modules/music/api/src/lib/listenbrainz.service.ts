import {BadRequestException, Inject, Injectable, Logger} from '@nestjs/common';
import {DB, Database} from '@pd/api-core';
import {ListenbrainzSettingsInput, NowPlaying} from '@pd/contracts';
import {eq} from 'drizzle-orm';
import {
  LISTENBRAINZ_PAGE_SIZE,
  ListenbrainzClient,
  ListenbrainzUnavailableError,
  ListenbrainzUserNotFoundError,
} from './clients/listenbrainz.client';
import {musicSettings} from './music.schema';
import {latestPlay, saveScrobbles, setSyncResult} from './scrobble-store';

/** With nothing stored yet, the first sync takes the last 30 days. */
const INITIAL_HISTORY_DAYS = 30;
/** Limit per sync: 10 pages × 1000 = 10 000 plays. */
const MAX_PAGES_PER_SYNC = 10;
/** ListenBrainz asks for at most one call a second. */
const PAUSE_MS = 1100;

/** ListenBrainz as the source of the plays: a public profile, read by its name. */
@Injectable()
export class ListenbrainzService {
  private readonly logger = new Logger(ListenbrainzService.name);

  constructor(@Inject(DB) private readonly db: Database) {}

  /** Checks that the user exists and makes ListenBrainz the source of the plays. */
  async connect(
    userId: string,
    {username}: ListenbrainzSettingsInput,
  ): Promise<void> {
    try {
      await new ListenbrainzClient(username).getListenCount();
    } catch (error) {
      if (error instanceof ListenbrainzUserNotFoundError) {
        throw new BadRequestException('No such ListenBrainz user');
      }
      throw error;
    }
    await this.db
      .insert(musicSettings)
      .values({
        userId,
        listenbrainzUsername: username,
        scrobbleSource: 'listenbrainz',
      })
      .onConflictDoUpdate({
        target: musicSettings.userId,
        set: {
          listenbrainzUsername: username,
          scrobbleSource: 'listenbrainz',
          lastError: null,
        },
      });
  }

  /** Forgets the profile; the stored plays stay. */
  async disconnect(userId: string): Promise<void> {
    await this.db
      .update(musicSettings)
      .set({listenbrainzUsername: null, lastError: null})
      .where(eq(musicSettings.userId, userId));
  }

  /**
   * Loads the plays newer than the newest stored one, going back from now page by page (the
   * API gives the newest first and takes only an upper bound with them).
   */
  async sync(userId: string): Promise<void> {
    const client = await this.clientFor(userId);
    if (!client) {
      return;
    }
    try {
      const since =
        (await latestPlay(this.db, userId)) ??
        new Date(Date.now() - INITIAL_HISTORY_DAYS * 24 * 60 * 60 * 1000);
      let maxTs: number | undefined;
      for (let page = 0; page < MAX_PAGES_PER_SYNC; page++) {
        const listens = await client.getListens(maxTs);
        const fresh = listens.filter(l => l.playedAt && l.playedAt > since);
        await saveScrobbles(this.db, userId, fresh);
        const oldest = listens.at(-1)?.playedAt;
        // The page reached the stored plays, or the history ended.
        if (
          fresh.length < listens.length ||
          listens.length < LISTENBRAINZ_PAGE_SIZE ||
          !oldest
        ) {
          break;
        }
        // Listens at the very second of the page's oldest may be cut: the next page takes it again.
        maxTs = Math.floor(oldest.getTime() / 1000) + 1;
        await new Promise(resolve => setTimeout(resolve, PAUSE_MS));
      }
      await setSyncResult(this.db, userId, null);
    } catch (error) {
      this.logger.warn(`ListenBrainz sync failed for ${userId}: ${error}`);
      await setSyncResult(
        this.db,
        userId,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  /** "Now playing" according to ListenBrainz (if the player reports it). */
  async nowPlaying(userId: string): Promise<NowPlaying | null> {
    const client = await this.clientFor(userId);
    if (!client) {
      return null;
    }
    // Asked every half a minute while the page is open: ListenBrainz stumbling is "nothing plays".
    const current = await client.getPlayingNow().catch(error => {
      if (error instanceof ListenbrainzUnavailableError) {
        return null;
      }
      throw error;
    });
    return current
      ? {
          source: 'listenbrainz',
          track: current.track,
          artist: current.artist,
          album: current.album,
          imageUrl: current.imageUrl,
          url: null,
          isPlaying: true,
          progressMs: null,
          durationMs: null,
        }
      : null;
  }

  private async clientFor(userId: string): Promise<ListenbrainzClient | null> {
    const [settings] = await this.db
      .select({username: musicSettings.listenbrainzUsername})
      .from(musicSettings)
      .where(eq(musicSettings.userId, userId));
    return settings?.username
      ? new ListenbrainzClient(settings.username)
      : null;
  }
}

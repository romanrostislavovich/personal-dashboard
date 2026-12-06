import {Inject, Injectable, OnModuleInit} from '@nestjs/common';
import {DB, Database, IntegrationsService} from '@pd/api-core';
import {eq} from 'drizzle-orm';
import {musicSettings} from './music.schema';
import {soundcloudAccounts} from './soundcloud/soundcloud.schema';
import {SpotifyService} from './spotify.service';

/** The source of the plays is asked every quarter of an hour, SoundCloud every hour. */
const STALE_HOURS = 12;

/**
 * The connections of Music in the list of integrations: Last.fm or ListenBrainz — only the one
 * chosen as the source, the other is idle and not refreshed — Spotify, SoundCloud.
 */
@Injectable()
export class MusicIntegrations implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly integrations: IntegrationsService,
    private readonly spotify: SpotifyService,
  ) {}

  onModuleInit(): void {
    this.integrations.register({
      id: 'music.lastfm',
      name: 'Last.fm',
      module: 'music',
      staleHours: STALE_HOURS,
      reports: async userId => {
        const [settings] = await this.db
          .select()
          .from(musicSettings)
          .where(eq(musicSettings.userId, userId));
        return settings?.lastfmUsername && settings.scrobbleSource === 'lastfm'
          ? [
              {
                name: 'Last.fm',
                detail: settings.lastfmUsername,
                lastSyncedAt: settings.lastSyncedAt,
                error: settings.lastError,
              },
            ]
          : [];
      },
    });

    this.integrations.register({
      id: 'music.listenbrainz',
      name: 'ListenBrainz',
      module: 'music',
      staleHours: STALE_HOURS,
      reports: async userId => {
        const [settings] = await this.db
          .select()
          .from(musicSettings)
          .where(eq(musicSettings.userId, userId));
        return settings?.listenbrainzUsername &&
          settings.scrobbleSource === 'listenbrainz'
          ? [
              {
                name: 'ListenBrainz',
                detail: settings.listenbrainzUsername,
                lastSyncedAt: settings.lastSyncedAt,
                error: settings.lastError,
              },
            ]
          : [];
      },
    });

    this.integrations.register({
      id: 'music.spotify',
      name: 'Spotify',
      module: 'music',
      // "Now playing" is asked when the page is open: there is no refresh to be late.
      reports: async userId =>
        (await this.spotify.isConnected(userId)) ? [{name: 'Spotify'}] : [],
    });

    this.integrations.register({
      id: 'music.soundcloud',
      name: 'SoundCloud',
      module: 'music',
      staleHours: STALE_HOURS,
      reports: async userId => {
        const [account] = await this.db
          .select()
          .from(soundcloudAccounts)
          .where(eq(soundcloudAccounts.userId, userId));
        return account
          ? [
              {
                name: 'SoundCloud',
                detail: account.username,
                lastSyncedAt: account.lastSyncedAt,
                error: account.lastError,
              },
            ]
          : [];
      },
    });
  }
}

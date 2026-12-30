import {Injectable, Logger, OnModuleInit} from '@nestjs/common';
import {AchievementsService, forEachUser, SchedulerService} from '@pd/api-core';
import {LastfmHistoryImport} from './lastfm-history.import';
import {LastfmService} from './lastfm.service';
import {ScrobblesService} from './scrobbles.service';
import {MusicGenresService} from './music-genres.service';

/**
 * Every 15 minutes: new plays from the chosen source (Last.fm or ListenBrainz), then, for
 * Last.fm, a portion of the old history until all of it is imported, and the genres of a few
 * more artists (MusicBrainz). When plays were added, achievements are checked right away — music
 * goes on all day, the hourly check would lag behind.
 */
@Injectable()
export class LastfmSyncJob implements OnModuleInit {
  private readonly logger = new Logger(LastfmSyncJob.name);

  constructor(
    private readonly scheduler: SchedulerService,
    private readonly lastfm: LastfmService,
    private readonly scrobbles: ScrobblesService,
    private readonly history: LastfmHistoryImport,
    private readonly achievements: AchievementsService,
    private readonly genres: MusicGenresService,
  ) {}

  onModuleInit(): void {
    this.scheduler.register({
      name: 'music.lastfm-sync',
      cron: '*/15 * * * *',
      handler: async () =>
        forEachUser(
          'music.lastfm-sync',
          await this.scrobbles.connectedUserIds(),
          userId => this.syncUser(userId),
        ),
    });
  }

  private async syncUser(userId: string): Promise<void> {
    const before = await this.lastfm.storedCount(userId);
    await this.scrobbles.sync(userId);
    if ((await this.scrobbles.source(userId)) === 'lastfm') {
      await this.history.continue(userId);
    }
    await this.genres.fill(userId);
    if ((await this.lastfm.storedCount(userId)) > before) {
      await this.achievements
        .evaluate(userId)
        .catch(error =>
          this.logger.warn(`Achievements check for ${userId} failed: ${error}`),
        );
    }
  }
}

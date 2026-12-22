import {MusicIntegrations} from './music.integrations';
import {MusicDemo} from './music.demo';
import {Module} from '@nestjs/common';
import {SongLinksService} from './song-links.service';
import {MusicLife} from './music.life';
import {MusicLinks} from './music.links';
import {MusicSearch} from './music.search';
import {MusicAiTools} from './music.ai-tools';
import {MusicDigest} from './music.digest';
import {MusicAchievements} from './music.achievements';
import {LastfmHistoryImport} from './lastfm-history.import';
import {LastfmSyncJob} from './lastfm-sync.job';
import {LastfmService} from './lastfm.service';
import {ListenbrainzService} from './listenbrainz.service';
import {ScrobblesService} from './scrobbles.service';
import {MusicGenresService} from './music-genres.service';
import {MusicController} from './music.controller';
import {MusicYear2026Controller} from './music-year-2026.controller';
import {MusicServerActions} from './music.server-actions';
import {MusicHistoryQueryService} from './music-history.query';
import {MusicHistoryStatsService} from './music-history.stats';
import {SoundcloudAchievements} from './soundcloud/soundcloud.achievements';
import {SoundcloudAiTools} from './soundcloud/soundcloud.ai-tools';
import {SoundcloudController} from './soundcloud/soundcloud.controller';
import {SoundcloudDigest} from './soundcloud/soundcloud.digest';
import {SoundcloudJob} from './soundcloud/soundcloud.job';
import {SoundcloudServerActions} from './soundcloud/soundcloud.server-actions';
import {SoundcloudService} from './soundcloud/soundcloud.service';
import {SpotifyService} from './spotify.service';

/**
 * Music: the whole play history stored locally and kept up to date from Last.fm or
 * ListenBrainz (the owner chooses), tops counted from it,
 * "now playing" from Spotify, and the user's own tracks on SoundCloud (`soundcloud/`).
 * API: `/api/music/*`.
 */
@Module({
  controllers: [MusicController, MusicYear2026Controller, SoundcloudController],
  providers: [
    SongLinksService,
    MusicDemo,
    MusicIntegrations,
    MusicLife,
    MusicLinks,
    MusicSearch,
    LastfmService,
    ListenbrainzService,
    ScrobblesService,
    MusicGenresService,
    LastfmHistoryImport,
    SpotifyService,
    LastfmSyncJob,
    MusicHistoryStatsService,
    MusicHistoryQueryService,
    MusicAchievements,
    MusicAiTools,
    MusicDigest,
    MusicServerActions,
    SoundcloudService,
    SoundcloudJob,
    SoundcloudAchievements,
    SoundcloudAiTools,
    SoundcloudDigest,
    SoundcloudServerActions,
  ],
})
export class MusicModule {}

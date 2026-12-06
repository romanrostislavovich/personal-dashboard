import {Injectable, OnModuleInit} from '@nestjs/common';
import {ServerActions} from '@pd/api-core';
import {
  lastfmSettingsInputSchema,
  listenbrainzSettingsInputSchema,
  scrobbleSourceInputSchema,
} from '@pd/contracts';
import {LastfmHistoryImport} from './lastfm-history.import';
import {LastfmService} from './lastfm.service';
import {ListenbrainzService} from './listenbrainz.service';
import {ScrobblesService} from './scrobbles.service';

/** Requests to Last.fm and ListenBrainz run on the server (see ServerActions). */
export const MUSIC_ACTIONS = {
  connectLastfm: 'music.connect-lastfm',
  importHistory: 'music.import-history',
  /** Syncs the chosen source, whichever it is (the name stays from when it was Last.fm only). */
  sync: 'music.sync-lastfm',
  connectListenbrainz: 'music.connect-listenbrainz',
  setSource: 'music.set-source',
} as const;

@Injectable()
export class MusicServerActions implements OnModuleInit {
  constructor(
    private readonly actions: ServerActions,
    private readonly lastfm: LastfmService,
    private readonly history: LastfmHistoryImport,
    private readonly listenbrainz: ListenbrainzService,
    private readonly scrobbles: ScrobblesService,
  ) {}

  onModuleInit(): void {
    // Connects and starts importing the whole history in the background.
    this.actions.register(MUSIC_ACTIONS.connectLastfm, async (userId, args) => {
      await this.lastfm.connect(userId, lastfmSettingsInputSchema.parse(args));
      this.history.start(userId);
    });
    // Starts in the background on the server; the plays arrive with the regular sync.
    this.actions.register(MUSIC_ACTIONS.importHistory, async userId => {
      this.history.start(userId);
    });
    this.actions.register(MUSIC_ACTIONS.sync, userId =>
      this.scrobbles.sync(userId),
    );
    this.actions.register(
      MUSIC_ACTIONS.connectListenbrainz,
      async (userId, args) => {
        await this.listenbrainz.connect(
          userId,
          listenbrainzSettingsInputSchema.parse(args),
        );
        await this.scrobbles.sync(userId);
      },
    );
    this.actions.register(MUSIC_ACTIONS.setSource, (userId, args) =>
      this.scrobbles.setSource(
        userId,
        scrobbleSourceInputSchema.parse(args).source,
      ),
    );
  }
}

import {httpResource} from '@angular/common/http';
import {inject, Injectable} from '@angular/core';
import {MUSIC_READS, musicApi} from '@pd/client-core';
import {
  LastfmSettingsInput,
  ListenbrainzSettingsInput,
  MusicSettings,
  MusicStats,
  MusicTopPeriod,
  MusicTops,
  NowPlaying,
  ScrobbleSource,
  SoundcloudConnectInput,
  SoundcloudStats,
  SoundcloudTrackUpdate,
  SpotifyAppInput,
} from '@pd/contracts';
import {DASHBOARD_CLIENT, fromCore} from '@pd/web-core';

/** The music requests of the client core (`@pd/client-core`) for Angular. */
@Injectable({providedIn: 'root'})
export class MusicApi {
  private readonly music = musicApi(inject(DASHBOARD_CLIENT).api);

  settings() {
    return httpResource<MusicSettings>(() => MUSIC_READS.settings());
  }

  stats() {
    return httpResource<MusicStats>(() => MUSIC_READS.stats());
  }

  tops(period: () => MusicTopPeriod) {
    return httpResource<MusicTops | null>(() => MUSIC_READS.tops(period()));
  }

  nowPlaying() {
    return httpResource<NowPlaying | null>(() => MUSIC_READS.nowPlaying());
  }

  connectLastfm(input: LastfmSettingsInput) {
    return fromCore(() => this.music.connectLastfm(input));
  }

  disconnectLastfm() {
    return fromCore(() => this.music.disconnectLastfm());
  }

  /** Where the plays come from; the source must be connected. */
  setSource(source: ScrobbleSource) {
    return fromCore(() => this.music.setSource(source));
  }

  /** Loads new plays from the chosen source now. */
  sync() {
    return fromCore(() => this.music.sync());
  }

  connectListenbrainz(input: ListenbrainzSettingsInput) {
    return fromCore(() => this.music.connectListenbrainz(input));
  }

  disconnectListenbrainz() {
    return fromCore(() => this.music.disconnectListenbrainz());
  }

  /** Starts importing the rest of the history; progress comes with `settings()`. */
  importLastfmHistory() {
    return fromCore(() => this.music.importLastfmHistory());
  }

  /** Spotify sign-in page URL — the browser has to navigate to it. */
  spotifyConnectUrl() {
    return fromCore(() => this.music.spotifyConnectUrl());
  }

  disconnectSpotify() {
    return fromCore(() => this.music.disconnectSpotify());
  }

  /** The owner sets the keys of the server's Spotify app. */
  setSpotifyApp(input: SpotifyAppInput) {
    return fromCore(() => this.music.setSpotifyApp(input));
  }

  removeSpotifyApp() {
    return fromCore(() => this.music.removeSpotifyApp());
  }

  /** The user's own tracks on SoundCloud; `null` — not connected. */
  soundcloud() {
    return httpResource<SoundcloudStats | null>(() => MUSIC_READS.soundcloud());
  }

  connectSoundcloud(input: SoundcloudConnectInput) {
    return fromCore(() => this.music.connectSoundcloud(input));
  }

  disconnectSoundcloud() {
    return fromCore(() => this.music.disconnectSoundcloud());
  }

  syncSoundcloud() {
    return fromCore(() => this.music.syncSoundcloud());
  }

  updateSoundcloudTrack(id: string, update: SoundcloudTrackUpdate) {
    return fromCore(() => this.music.updateSoundcloudTrack(id, update));
  }
}

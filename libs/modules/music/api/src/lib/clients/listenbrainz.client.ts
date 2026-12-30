import {fetchWithTimeout} from '@pd/api-core';

/** https://listenbrainz.readthedocs.io/en/latest/users/api/core.html */
const API = 'https://api.listenbrainz.org/1';
const TIMEOUT_MS = 20_000;
/** ListenBrainz asks for at most one call a second. */
const RETRY_AFTER_MS = 1500;
/** The most listens one request returns. */
export const LISTENBRAINZ_PAGE_SIZE = 1000;

/** There is no such ListenBrainz user. */
export class ListenbrainzUserNotFoundError extends Error {}
/** ListenBrainz is having trouble of its own; the same request works a little later. */
export class ListenbrainzUnavailableError extends Error {}

export interface ListenbrainzListen {
  track: string;
  artist: string;
  album: string | null;
  imageUrl: string | null;
  /** `null` for the track playing now. */
  playedAt: Date | null;
}

/**
 * Minimal ListenBrainz API client: a user's listens are public, so a username is enough — no
 * token, no Pro (unlike Last.fm since 2026-12-01).
 */
export class ListenbrainzClient {
  constructor(private readonly username: string) {}

  /** All the listens of the user; throws `ListenbrainzUserNotFoundError` for an unknown name. */
  async getListenCount(): Promise<number> {
    const data = await this.call<{payload: {count: number}}>('listen-count');
    return data.payload.count;
  }

  /** Listens before `maxTs` (unix seconds; now without it), newest first. */
  async getListens(maxTs?: number): Promise<ListenbrainzListen[]> {
    const data = await this.call<RawListens>('listens', {
      count: String(LISTENBRAINZ_PAGE_SIZE),
      ...(maxTs !== undefined ? {max_ts: String(maxTs)} : {}),
    });
    return (data.payload.listens ?? []).map(toListen);
  }

  /** The track playing now, if the player reports it. */
  async getPlayingNow(): Promise<ListenbrainzListen | null> {
    const data = await this.call<RawListens>('playing-now');
    const [listen] = data.payload.listens ?? [];
    return listen ? {...toListen(listen), playedAt: null} : null;
  }

  /** One request; a failure on ListenBrainz's side is tried once more before giving up. */
  private async call<T>(
    path: string,
    params: Record<string, string> = {},
  ): Promise<T> {
    try {
      return await this.request<T>(path, params);
    } catch (error) {
      if (!(error instanceof ListenbrainzUnavailableError)) {
        throw error;
      }
      await new Promise(resolve => setTimeout(resolve, RETRY_AFTER_MS));
      return this.request<T>(path, params);
    }
  }

  private async request<T>(
    path: string,
    params: Record<string, string>,
  ): Promise<T> {
    const query = new URLSearchParams(params);
    const url = `${API}/user/${encodeURIComponent(this.username)}/${path}?${query}`;
    let response: Response;
    try {
      response = await fetchWithTimeout(url, {
        headers: {'User-Agent': 'personal-dashboard/1.0'},
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new ListenbrainzUnavailableError(`ListenBrainz ${path}: no answer`);
    }
    if (response.status === 404) {
      throw new ListenbrainzUserNotFoundError(
        `ListenBrainz user ${this.username} not found`,
      );
    }
    if (response.status === 429 || response.status >= 500) {
      throw new ListenbrainzUnavailableError(
        `ListenBrainz ${path}: ${response.status}`,
      );
    }
    if (!response.ok) {
      throw new Error(`ListenBrainz ${path}: ${response.status}`);
    }
    try {
      return (await response.json()) as T;
    } catch {
      // At busy hours an HTML page comes with the status 200.
      throw new ListenbrainzUnavailableError(
        `ListenBrainz ${path}: a page instead of data`,
      );
    }
  }
}

// --- Raw ListenBrainz answers (only the fields we use) ---

interface RawListen {
  listened_at?: number;
  track_metadata: {
    artist_name: string;
    track_name: string;
    release_name?: string;
    mbid_mapping?: {caa_id?: number; caa_release_mbid?: string};
  };
}

interface RawListens {
  payload: {listens?: RawListen[]};
}

function toListen(raw: RawListen): ListenbrainzListen {
  const meta = raw.track_metadata;
  const cover = meta.mbid_mapping;
  return {
    track: meta.track_name,
    artist: meta.artist_name,
    album: meta.release_name || null,
    // The cover from the Cover Art Archive, when ListenBrainz matched the release.
    imageUrl:
      cover?.caa_id && cover.caa_release_mbid
        ? `https://coverartarchive.org/release/${cover.caa_release_mbid}/${cover.caa_id}-250.jpg`
        : null,
    playedAt: raw.listened_at ? new Date(raw.listened_at * 1000) : null,
  };
}

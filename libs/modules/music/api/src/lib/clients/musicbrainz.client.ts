import {fetchWithTimeout} from '@pd/api-core';

/** https://musicbrainz.org/doc/MusicBrainz_API */
const API = 'https://musicbrainz.org/ws/2';
const TIMEOUT_MS = 10_000;
/** MusicBrainz takes at most one call a second. */
const PAUSE_MS = 1100;
/** Its servers answer "busy" now and then even to one call a second: a few tries get through. */
const TRIES = 3;

/** MusicBrainz is busy or down; the same request works a little later. */
export class MusicbrainzUnavailableError extends Error {}

/** A genre of an artist; `count` — how many people voted for it. */
export interface MusicbrainzGenre {
  name: string;
  count: number;
}

/** Minimal client of MusicBrainz, the open music encyclopedia: no key, no account. */
export class MusicbrainzClient {
  /** The artist's genres; `null` — MusicBrainz has no artist of this name. */
  async getArtistGenres(artist: string): Promise<MusicbrainzGenre[] | null> {
    const id = await this.findArtist(artist);
    if (!id) {
      return null;
    }
    const data = await this.call<{genres?: MusicbrainzGenre[]}>(
      `artist/${id}`,
      {inc: 'genres'},
    );
    return data.genres ?? [];
  }

  /** Only an artist of exactly this name (or alias): the search also returns similar ones. */
  private async findArtist(artist: string): Promise<string | null> {
    const phrase = `"${artist.replace(/["\\]/g, '\\$&')}"`;
    const data = await this.call<{artists?: RawArtist[]}>('artist', {
      query: `artist:${phrase} OR alias:${phrase}`,
      limit: '5',
    });
    const wanted = foldName(artist);
    // The best match comes first, so of two artists of one name it is the better known.
    const found = data.artists?.find(({name, aliases}) =>
      [name, ...(aliases ?? []).map(alias => alias.name)].some(
        known => foldName(known) === wanted,
      ),
    );
    return found?.id ?? null;
  }

  private async call<T>(
    path: string,
    params: Record<string, string>,
  ): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      await new Promise(resolve => setTimeout(resolve, PAUSE_MS * attempt));
      try {
        return await this.request<T>(path, params);
      } catch (error) {
        if (
          !(error instanceof MusicbrainzUnavailableError) ||
          attempt === TRIES
        ) {
          throw error;
        }
      }
    }
  }

  private async request<T>(
    path: string,
    params: Record<string, string>,
  ): Promise<T> {
    const query = new URLSearchParams({...params, fmt: 'json'});
    let response: Response;
    let data: T;
    try {
      response = await fetchWithTimeout(
        `${API}/${path}?${query}`,
        {headers: {'User-Agent': 'personal-dashboard/1.0'}},
        TIMEOUT_MS,
      );
      data = (await response.json()) as T;
    } catch {
      // No connection, a timeout, or an error page instead of JSON.
      throw new MusicbrainzUnavailableError('MusicBrainz: no answer');
    }
    if (response.status === 429 || response.status >= 500) {
      throw new MusicbrainzUnavailableError(`MusicBrainz: ${response.status}`);
    }
    if (!response.ok) {
      throw new Error(`MusicBrainz ${path}: ${response.status}`);
    }
    return data;
  }
}

interface RawArtist {
  id: string;
  name: string;
  aliases?: {name: string}[];
}

/** "Blink-182" and "blink‐182" (another hyphen) are one name. */
function foldName(name: string): string {
  const folded = name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
  // A name of signs alone ("!!!") is compared as it is.
  return folded || name.trim();
}

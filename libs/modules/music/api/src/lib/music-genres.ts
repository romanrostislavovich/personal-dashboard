import {MusicbrainzGenre} from './clients/musicbrainz.client';

/** At most this many genres an artist gets. */
const MAX_GENRES = 3;
/** A genre with fewer votes than this share of the top one's is one listener's opinion. */
const MIN_SHARE = 0.1;

/** The genres of an artist, lower case, the most voted for first. */
export function topGenres(genres: MusicbrainzGenre[]): string[] {
  const voted = genres
    .filter(genre => genre.count > 0)
    .sort((a, b) => b.count - a.count);
  return voted
    .filter(genre => genre.count >= voted[0].count * MIN_SHARE)
    .slice(0, MAX_GENRES)
    .map(genre => genre.name.toLowerCase());
}

/** One key for the spellings of a genre: "hip-hop", "hip hop" and "hiphop". */
export function genreSpellingKey(genre: string): string {
  return genre
    .toLowerCase()
    .replace(/&/g, 'n')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

/** The first artist of a joint credit ("A feat. B", "A & B"); `null` — there is only one. */
export function leadArtist(credit: string): string | null {
  const [lead] = credit.split(
    /\s+(?:feat\.?|ft\.?|featuring|&|x|vs\.?)\s+|,\s+/i,
  );
  return lead && lead !== credit ? lead : null;
}

/** A Links key for a genre: `music.genre.hip-hop`. */
export function genreKey(genre: string): string {
  return `music.genre.${genre.replace(/[^a-z0-9а-яё]+/gi, '-')}`;
}

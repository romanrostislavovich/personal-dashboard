/**
 * ONE-OFF: the "year in review" of 2026, made to be shared and deleted on 2027-01-05.
 * How to remove all of it: libs/modules/life/web/src/lib/year-2026/README.md.
 */

/** The music of the year, counted from the stored plays. */
export interface MusicYear {
  plays: number;
  /** Plays of the whole year before; `0` — none stored. */
  previousPlays: number;
  /** About: the time between plays, see MusicYearController. */
  hours: number;
  /** Plays of January … December. */
  months: number[];
  artistCount: number;
  /** The five most played, the first one on top. */
  artists: {name: string; plays: number}[];
  tracks: {artist: string; name: string; plays: number}[];
  /** The most played artist never heard before this year; `month` 1–12 of the first play. */
  discovery: {name: string; plays: number; month: number} | null;
}

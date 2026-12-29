/** The last tenth of a film is its credits: a player that got there showed the film's end. */
const END_SHARE = 0.9;
/**
 * And this much of it was watched, so a jump to the end does not count. Not more: the time is by
 * the clock (a film at double speed takes half of it), and a part may be seen elsewhere.
 */
const MIN_WATCHED_SHARE = 0.4;
/** Without a position to trust, only the time tells: this much of the film's length. */
const WATCHED_SHARE_ALONE = 0.8;
/** A video shorter than this share of the film is a part of it: its end is not the film's. */
const WHOLE_FILM_SHARE = 0.6;

export interface FilmView {
  watchedSeconds: number;
  positionSeconds: number;
  /** `null` — a stream that does not tell its length. */
  durationSeconds: number | null;
}

/**
 * Whether a film was watched to its end, by all its views (it may take several evenings).
 * `runtimeMinutes` is TMDB's length, `null` when it does not say.
 */
export function isFinished(
  views: FilmView[],
  runtimeMinutes: number | null,
): boolean {
  const runtime = (runtimeMinutes ?? 0) * 60;
  const longest = Math.max(0, ...views.map(view => view.durationSeconds ?? 0));
  const length = runtime || longest;
  if (!length) {
    return false;
  }
  const watched = views.reduce((sum, view) => sum + view.watchedSeconds, 0);
  const whole = views.filter(
    view => (view.durationSeconds ?? 0) >= length * WHOLE_FILM_SHARE,
  );
  if (!whole.length) {
    return watched >= length * WATCHED_SHARE_ALONE;
  }
  return (
    watched >= length * MIN_WATCHED_SHARE &&
    whole.some(
      view => view.positionSeconds >= (view.durationSeconds ?? 0) * END_SHARE,
    )
  );
}

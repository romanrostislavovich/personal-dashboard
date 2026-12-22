import {drawSummary} from './slide-summary';
import {drawCode, drawComputer, drawDota, drawSleep} from './slides-life';
import {
  drawDiscovery,
  drawIntro,
  drawMusicTotal,
  drawTopArtists,
  drawTopTracks,
} from './slides-music';
export {H as SLIDE_HEIGHT, W as SLIDE_WIDTH, SLIDE_SECONDS} from './canvas-kit';
import {Ctx} from './canvas-kit';
import {YearData} from './year-data';

/** ONE-OFF (README.md here): the slides in their order. */

export interface Slide {
  id: string;
  has: (data: YearData) => boolean;
  /** Draws the moment `t` (seconds since the slide began); from 3 s on everything is in place. */
  draw: (ctx: Ctx, data: YearData, t: number) => void;
}

/** A slide is drawn only when `has` found its section: hence the casts. */
const SLIDES: Slide[] = [
  {
    id: 'intro',
    has: () => true,
    draw: drawIntro,
  },
  {
    id: 'musicTotal',
    has: d => Boolean(d.music),
    draw: drawMusicTotal as Slide['draw'],
  },
  {
    id: 'topArtists',
    has: d => Boolean(d.music?.artists.length),
    draw: drawTopArtists as Slide['draw'],
  },
  {
    id: 'topTracks',
    has: d => Boolean(d.music?.tracks.length),
    draw: drawTopTracks as Slide['draw'],
  },
  {
    id: 'discovery',
    has: d => Boolean(d.music?.discovery),
    draw: drawDiscovery as Slide['draw'],
  },
  {
    id: 'dota',
    has: d => Boolean(d.dota),
    draw: drawDota as Slide['draw'],
  },
  {
    id: 'code',
    has: d => Boolean(d.code),
    draw: drawCode as Slide['draw'],
  },
  {
    id: 'computer',
    has: d => Boolean(d.computer),
    draw: drawComputer as Slide['draw'],
  },
  {
    id: 'sleep',
    has: d => Boolean(d.sleep),
    draw: drawSleep as Slide['draw'],
  },
  {
    id: 'summary',
    has: () => true,
    draw: drawSummary,
  },
];
export const slidesFor = (data: YearData): Slide[] =>
  SLIDES.filter(slide => slide.has(data));

/**
 * A canvas does not wait for fonts, and a font's files are split by alphabet: they are asked for
 * with every letter the slides will show.
 */
export async function loadSlideFonts(data: YearData): Promise<void> {
  const names = [
    ...(data.music?.artists ?? []),
    ...(data.music?.tracks ?? []),
    ...(data.music?.tracks ?? []).map(track => ({name: track.artist})),
    {name: data.music?.discovery?.name ?? ''},
  ].map(item => item.name);
  const letters = `Мой 2026 — Play ×≈…${names.join('')}`;
  await Promise.all(
    [
      '900 100px "Sofia Sans Extra Condensed"',
      '700 40px Unbounded',
      '900 100px Unbounded',
    ].map(font => document.fonts.load(font, letters)),
  );
}

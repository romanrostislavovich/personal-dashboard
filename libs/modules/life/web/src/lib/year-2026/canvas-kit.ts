import {YearData} from './year-data';

/** ONE-OFF (README.md here): what the slides are drawn with — time, words, text, shapes. */

export type Ctx = CanvasRenderingContext2D;
/**
 * The context of a slide. The language is told outright: the font draws Bulgarian letters
 * («т» like «m») unless it is Russian, and the app itself may be in English.
 */
export function slideContext(canvas: HTMLCanvasElement): Ctx {
  canvas.lang = 'ru';
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('No canvas');
  }
  if ('lang' in context) {
    context.lang = 'ru';
  }
  return context;
}

export interface TextStyle {
  family?: string;
  weight?: number;
  size?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  maxWidth?: number;
  min?: number;
  p?: number;
  fit?: string;
}
export interface BlockStyle {
  x: number;
  y: number;
  width: number;
  height: number;
  lines?: number;
  max?: number;
  min?: number;
  family?: string;
  weight?: number;
  color?: string;
  align?: 'left' | 'center';
  valign?: 'top' | 'middle' | 'bottom';
  leading?: number;
  t?: number;
  start?: number;
}

export const W = 1080,
  H = 1920;
export const LEFT = 80,
  RIGHT = 1000,
  WIDTH = RIGHT - LEFT;
export const SAFE_TOP = 250,
  SAFE_BOTTOM = 1580;
export const SLIDE_SECONDS = 5;
export const TAU = Math.PI * 2;

export const C = {
  ink: '#140b2e',
  milk: '#fff7e6',
  orange: '#ff5a1f',
  pink: '#ff6ac8',
  lime: '#d4ff1f',
  ultra: '#2a1bff',
  mint: '#1fe5b0',
  plum: '#470a5e',
  night: '#150f5c',
};
/** POSTER — tall and tight: digits, names, sentences. WIDE — the year and small labels. */
export const POSTER =
  '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';
export const WIDE = 'Unbounded, sans-serif';

// --- time ---------------------------------------------------------------
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const outExpo = (v: number) => (v >= 1 ? 1 : 1 - 2 ** (-10 * v));
export const outBack = (v: number) =>
  1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2;
export const inOut = (v: number) =>
  v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2;
/** Progress 0..1 of an entrance that begins at `start` and lasts `duration` seconds. */
export const at = (t: number, start: number, duration = 0.7, ease = outExpo) =>
  ease(clamp01((t - start) / duration));

// --- words --------------------------------------------------------------
export const NB = '\u00a0';
export const num = (n: number) =>
  String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, NB);
export const decimal = (n: number) =>
  (Math.round(n * 10) / 10).toString().replace('.', ',');
export function plural(n: number, one: string, few: string, many: string) {
  const d = Math.abs(n) % 100,
    u = d % 10;
  if (d > 10 && d < 20) return many;
  return u === 1 ? one : u > 1 && u < 5 ? few : many;
}
export const MONTHS = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
];
export const MONTHS_OF = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];
export const MONTHS_IN = [
  'январе',
  'феврале',
  'марте',
  'апреле',
  'мае',
  'июне',
  'июле',
  'августе',
  'сентябре',
  'октябре',
  'ноябре',
  'декабре',
];
export const dayText = (day: string) =>
  `${+day.slice(8)}${NB}${MONTHS_OF[+day.slice(5, 7) - 1]}`;
export function sinceText(day: string) {
  const d = +day.slice(8);
  return `с${NB}${d <= 7 ? '' : d < 20 ? 'середины' + NB : 'конца' + NB}${MONTHS_OF[+day.slice(5, 7) - 1]}`;
}

// --- text ---------------------------------------------------------------
export const setFont = (
  ctx: Ctx,
  family: string,
  weight: number,
  size: number,
) => {
  ctx.font = `${weight} ${size}px ${family}`;
};

/** The biggest size, up to `size`, at which the text is not wider than `maxWidth`. */
export function fitSize(
  ctx: Ctx,
  str: string,
  family: string,
  weight: number,
  size: number,
  maxWidth: number,
  min = 40,
) {
  setFont(ctx, family, weight, 100);
  const width = ctx.measureText(str).width;
  return Math.max(min, Math.min(size, Math.floor((maxWidth / width) * 100)));
}

export function ellipsize(ctx: Ctx, str: string, maxWidth: number) {
  if (ctx.measureText(str).width <= maxWidth) return str;
  let cut = str;
  while (cut.length > 1 && ctx.measureText(cut + '…').width > maxWidth)
    cut = cut.slice(0, -1);
  return cut.trimEnd() + '…';
}

/**
 * One line of text on the baseline `y`. Shrinks to `maxWidth`, then gets «…».
 * `p` < 1 — the entrance: the line slides up from behind its own baseline.
 */
export function text(
  ctx: Ctx,
  str: string,
  x: number,
  y: number,
  o: TextStyle = {},
) {
  const {
    family = POSTER,
    weight = 900,
    size = 68,
    color = C.ink,
    align = 'left',
    maxWidth = WIDTH,
    min = 40,
    p = 1,
    fit = str,
  } = o;
  if (p <= 0) return size;
  const real = fitSize(ctx, fit, family, weight, size, maxWidth, min);
  setFont(ctx, family, weight, real);
  const shown = fit === str ? ellipsize(ctx, str, maxWidth) : str;
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  if (p < 1) {
    ctx.beginPath();
    ctx.rect(-W, y - real * 1.02, W * 3, real * 1.27);
    ctx.clip();
  }
  ctx.fillText(shown, x, y + (1 - p) * real * 1.2);
  ctx.restore();
  return real;
}

/** A number counting up; its size is that of the final number, so it does not jump. */
export function countUp(
  ctx: Ctx,
  value: number,
  x: number,
  y: number,
  o: TextStyle & {format?: (n: number) => string} = {},
) {
  const {p = 1, format = num} = o;
  if (p <= 0) return 0;
  return text(ctx, format(value * p), x, y, {
    ...o,
    fit: format(value),
    p: Math.min(1, p * 1.6),
  });
}

export function wrapLines(ctx: Ctx, str: string, width: number) {
  const lines: string[] = [];
  // A dash stays with the word before it.
  for (const word of str.replace(/ ([—–-]) /g, `${NB}$1 `).split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= width)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/**
 * Wrapped text, as big as the box allows. `valign` puts it at the top, middle
 * or bottom of the box. Returns where the text really begins and ends.
 */
export function block(ctx: Ctx, str: string, o: BlockStyle) {
  const {
    x,
    y,
    width,
    height,
    lines: maxLines = 3,
    max = 200,
    min = 44,
    family = POSTER,
    weight = 900,
    color = C.ink,
    align = 'left',
    valign = 'top',
    leading = 0.86,
    t = 99,
    start = 0,
  } = o;
  let size = max,
    lines: string[];
  for (; ; size -= 4) {
    setFont(ctx, family, weight, size);
    lines = wrapLines(ctx, str, width);
    const fits =
      lines.length <= maxLines &&
      lines.length * size * leading <= height &&
      lines.every(line => ctx.measureText(line).width <= width);
    if (fits || size <= min) break;
  }
  if (lines.length > maxLines)
    lines = [
      ...lines.slice(0, maxLines - 1),
      lines.slice(maxLines - 1).join(' '),
    ];
  const total = (lines.length - 1) * size * leading + size * 0.72;
  const top =
    valign === 'bottom'
      ? y + height - total
      : valign === 'middle'
        ? y + (height - total) / 2
        : y;
  const tx = align === 'center' ? x + width / 2 : x;
  lines.forEach((line, i) =>
    text(ctx, line, tx, top + size * 0.72 + i * size * leading, {
      family,
      weight,
      size,
      color,
      align,
      maxWidth: width,
      min,
      p: at(t, start + i * 0.09),
    }),
  );
  return {top, bottom: top + total, size};
}

/** The small wide label at the top of a slide. */
export const label = (
  ctx: Ctx,
  str: string,
  color: string,
  t: number,
  x = LEFT,
  y = 300,
  maxWidth = WIDTH,
) =>
  text(ctx, str, x, y, {
    family: WIDE,
    weight: 700,
    size: 40,
    min: 32,
    color,
    maxWidth,
    p: at(t, 0.1),
  });

// --- shapes -------------------------------------------------------------
export function fill(ctx: Ctx, color: string, x = 0, y = 0, w = W, h = H) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
export function disc(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  color: string,
  from = 0,
  to = TAU,
) {
  if (r <= 0) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  if (to - from < TAU) ctx.moveTo(x, y);
  ctx.arc(x, y, r, from, to);
  ctx.closePath();
  ctx.fill();
}
export function ring(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  width: number,
  color: string,
  from = 0,
  to = TAU,
) {
  if (r <= 0 || to <= from) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, from, to);
  ctx.stroke();
}
export function star(
  ctx: Ctx,
  x: number,
  y: number,
  outer: number,
  inner: number,
  points: number,
  turn: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = turn + (i * Math.PI) / points,
      r = i % 2 ? inner : outer;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}
/** Text in a solid strip; returns the strip's right edge. */
export function strip(
  ctx: Ctx,
  str: string,
  x: number,
  y: number,
  {
    bg,
    color,
    size = 72,
    maxWidth = WIDTH,
    p = 1,
  }: {bg: string; color: string; size?: number; maxWidth?: number; p?: number},
) {
  const real = fitSize(ctx, str, POSTER, 900, size, maxWidth - 48);
  setFont(ctx, POSTER, 900, real);
  const w = ctx.measureText(str).width + 48;
  fill(ctx, bg, x, y - real * 0.72 - 20, w * p, real * 0.72 + 40);
  text(ctx, str, x + 24, y, {
    size: real,
    color,
    maxWidth: maxWidth - 48,
    p: at(p, 0.4, 0.6),
  });
  return x + w;
}
export function vinyl(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  t: number,
  colors: {body: string; groove: string; label: string},
) {
  disc(ctx, x, y, r, colors.body);
  for (let i = 0; i < 5; i++)
    ring(ctx, x, y, r * (0.5 + i * 0.1), 3, colors.groove);
  // Two light sectors show that the record turns.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 1.4);
  ctx.globalAlpha = 0.28;
  disc(ctx, 0, 0, r * 0.96, colors.groove, 0, 0.34);
  disc(ctx, 0, 0, r * 0.96, colors.groove, Math.PI, Math.PI + 0.34);
  ctx.restore();
  disc(ctx, x, y, r * 0.42, colors.label);
}
/** The moon that became an owl; it blinks every 3.2 s. */
export function owl(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  t: number,
  {
    body = C.milk,
    eye = C.lime,
    open = 1,
  }: {body?: string; eye?: string; open?: number} = {},
) {
  for (const side of [-1, 1]) {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x + side * r * 0.98, y - r * 1.12);
    ctx.lineTo(x + side * r * 0.2, y - r * 0.88);
    ctx.lineTo(x + side * r * 0.97, y - r * 0.1);
    ctx.fill();
  }
  disc(ctx, x, y, r, body);
  const blink = t % 3.2 < 0.16 ? 0.08 : 1;
  const look = Math.sin(t * 0.9) * r * 0.07;
  for (const side of [-1, 1]) {
    const ex = x + side * r * 0.42,
      ey = y - r * 0.12;
    disc(ctx, ex, ey, r * 0.4, C.ink);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(1, Math.max(0.04, open * blink));
    disc(ctx, 0, 0, r * 0.33, eye);
    disc(ctx, look, 0, r * 0.17, C.ink);
    ctx.restore();
  }
  ctx.fillStyle = C.orange;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.13, y + r * 0.2);
  ctx.lineTo(x + r * 0.13, y + r * 0.2);
  ctx.lineTo(x, y + r * 0.5);
  ctx.fill();
}
export function clock(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  t: number,
  face: string,
  hand: string,
) {
  disc(ctx, x, y, r, face);
  ctx.strokeStyle = hand;
  ctx.lineCap = 'butt';
  for (const [length, width, angle] of [
    [0.5, 0.13, t * 0.12 - 2.4],
    [0.78, 0.08, t * 1.44 - 0.6],
  ]) {
    ctx.lineWidth = r * width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(
      x + Math.cos(angle) * r * length,
      y + Math.sin(angle) * r * length,
    );
    ctx.stroke();
  }
  disc(ctx, x, y, r * 0.1, hand);
}

// --- facts --------------------------------------------------------------
export const isOwl = (bedtime: string) =>
  +bedtime.slice(0, 2) >= 1 && +bedtime.slice(0, 2) < 9;
export const winRate = (dota: NonNullable<YearData['dota']>) =>
  Math.round((dota.wins / Math.max(1, dota.matches)) * 100);
export const timesMore = (code: NonNullable<YearData['code']>) =>
  code.previous > 0 ? code.contributions / code.previous : 0;

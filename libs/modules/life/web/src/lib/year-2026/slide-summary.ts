import {MusicYear} from '@pd/contracts';
import {
  C,
  H,
  LEFT,
  POSTER,
  SAFE_BOTTOM,
  W,
  WIDE,
  WIDTH,
  at,
  block,
  clock,
  decimal,
  disc,
  fill,
  fitSize,
  isOwl,
  num,
  outBack,
  owl,
  plural,
  sinceText,
  text,
  timesMore,
  winRate,
  Ctx,
} from './canvas-kit';
import {YearData} from './year-data';

/** ONE-OFF (README.md here): the poster with everything, the one shared most. */

interface Tile {
  bg: string;
  color: string;
  strong: string;
  label: string;
  value: string;
  note: string;
  foot?: (ctx: Ctx, x: number, y: number, r: number, t: number) => void;
  /** The wide tile with the artist of the year beside the plays. */
  music?: MusicYear;
}

// --- 10. summary --------------------------------------------------------
/** One coloured block of the poster: a label, a big value, a note. */
function drawTile(
  ctx: Ctx,
  tile: Tile,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  start: number,
) {
  const pad = x === 0 ? LEFT : 40,
    inner = w - pad - (x + w >= W ? LEFT : 40);
  const small = {size: 58, color: tile.color, maxWidth: inner, min: 44};
  const size = fitSize(
    ctx,
    tile.value,
    POSTER,
    900,
    Math.min(420, (h - 170) / 0.72),
    inner,
  );
  const labelY = y + h - 84 - size * 0.72 - 24;
  text(ctx, tile.label, x + pad, labelY, {...small, p: at(t, start)});
  text(ctx, tile.value, x + pad - 4, y + h - 84, {
    size,
    color: tile.strong,
    maxWidth: inner,
    p: at(t, start + 0.1),
  });
  text(ctx, tile.note, x + pad, y + h - 28, {
    ...small,
    p: at(t, start + 0.2),
  });
  return labelY;
}
function summaryRows({music, code, dota, computer, sleep}: YearData): Tile[][] {
  const tiles: Record<string, Tile | undefined> = {
    music: music && {
      bg: C.pink,
      color: C.ink,
      strong: C.ink,
      label: 'Музыка',
      value: num(music.plays),
      note: '',
      music,
    },
    code: code && {
      bg: C.ink,
      color: C.milk,
      strong: C.lime,
      label: 'Код',
      value: num(code.contributions),
      note:
        plural(
          code.contributions,
          'контрибуция',
          'контрибуции',
          'контрибуций',
        ) +
        (timesMore(code) >= 1.15
          ? `, ×${decimal(timesMore(code))} `
          : ' на GitHub'),
    },
    dota: dota && {
      bg: C.ultra,
      color: C.milk,
      strong: C.milk,
      label: 'Dota 2',
      value: num(dota.matches),
      note: `${plural(dota.matches, 'матч', 'матча', 'матчей')}, ${winRate(dota)}% побед`,
    },
    computer: computer && {
      bg: C.mint,
      color: C.ink,
      strong: C.ink,
      label: 'За компьютером',
      value: `${num(computer.hours)} ч`,
      note: sinceText(computer.from),
      foot: (c: Ctx, x: number, y: number, r: number, t: number) =>
        clock(c, x, y, r, t, C.ink, C.lime),
    },
    sleep: sleep && {
      bg: C.night,
      color: C.milk,
      strong: C.lime,
      label: 'Засыпаю в',
      value: sleep.bedtime,
      note: isOwl(sleep.bedtime)
        ? 'сова как она есть'
        : `и сплю ${decimal(sleep.averageHours)} ч`,
      foot: (c: Ctx, x: number, y: number, r: number, t: number) =>
        isOwl(sleep.bedtime) ? owl(c, x, y, r, t) : disc(c, x, y, r, C.milk),
    },
  };
  return [
    [tiles['music']],
    [tiles['code'], tiles['dota']],
    [tiles['computer'], tiles['sleep']],
  ]
    .map(row => row.filter(tile => tile !== undefined))
    .filter(row => row.length);
}
export function drawSummary(ctx: Ctx, data: YearData, t: number) {
  const rows = summaryRows(data);
  fill(ctx, C.orange);
  const headBottom = rows.length > 1 ? 644 : 1000;
  disc(
    ctx,
    790 + Math.sin(t * 0.7) * 14,
    headBottom - 40,
    430 * at(t, 0, 1, outBack),
    C.lime,
  );
  text(ctx, 'Мой', LEFT - 4, headBottom - 270, {
    size: 170,
    p: at(t, 0.15),
  });
  text(ctx, String(data.year), LEFT - 10, headBottom - 40, {
    family: WIDE,
    size: 400,
    maxWidth: WIDTH + 14,
    p: at(t, 0.3, 0.9),
  });

  const rowH = (SAFE_BOTTOM - headBottom) / rows.length;
  rows.forEach((row, r) => {
    const last = r === rows.length - 1,
      w = W / row.length,
      y = headBottom + r * rowH;
    row.forEach((tile, i) => {
      const start = 0.55 + r * 0.22 + i * 0.1,
        p = at(t, start, 0.8),
        x = i * w;
      if (p <= 0) return;
      const h = last ? H - y : rowH;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w + 1, h + 1);
      ctx.clip();
      // Rows come from the left and from the right in turn.
      ctx.translate((r % 2 ? 1 : -1) * (1 - p) * W, 0);
      fill(ctx, tile.bg, x, y, w + 1, h + 1);
      if (last && tile.foot) tile.foot(ctx, x + w / 2, H + 10, 225, t);
      if (tile.music) drawMusicTile(ctx, tile.music, y, rowH, t, start + 0.3);
      else drawTile(ctx, tile, x, y, w, rowH, t, start + 0.3);
      ctx.restore();
    });
  });
}
function drawMusicTile(
  ctx: Ctx,
  music: MusicYear,
  y: number,
  h: number,
  t: number,
  start: number,
) {
  const words = plural(
    music.plays,
    'прослушивание',
    'прослушивания',
    'прослушиваний',
  );
  const labelY = drawTile(
    ctx,
    {
      bg: C.pink,
      label: 'Музыка',
      value: num(music.plays),
      note: words,
      color: C.ink,
      strong: C.ink,
    },
    0,
    y,
    560,
    h,
    t,
    start,
  );
  if (!music.artists.length) return;
  text(ctx, 'Артист года', 600, labelY, {
    size: 58,
    p: at(t, start + 0.1),
  });
  block(ctx, music.artists[0].name, {
    x: 600,
    y: labelY + 26,
    width: 400,
    height: y + h - 28 - labelY - 26,
    lines: 3,
    max: 170,
    valign: 'bottom',
    t,
    start: start + 0.2,
  });
}

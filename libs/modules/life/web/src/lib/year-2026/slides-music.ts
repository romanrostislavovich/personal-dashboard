import {
  C,
  H,
  LEFT,
  MONTHS,
  MONTHS_IN,
  RIGHT,
  W,
  WIDE,
  WIDTH,
  at,
  block,
  countUp,
  disc,
  fill,
  label,
  num,
  outBack,
  plural,
  ring,
  star,
  strip,
  text,
  vinyl,
  Ctx,
} from './canvas-kit';
import {YearData, With} from './year-data';

/** ONE-OFF (README.md here): the cover and the slides about music. */

// --- 1. intro -----------------------------------------------------------
export function drawIntro(ctx: Ctx, data: YearData, t: number) {
  fill(ctx, C.orange);
  const grow = at(t, 0, 1.1);
  disc(
    ctx,
    700 + Math.sin(t * 0.7) * 24,
    800 + Math.cos(t * 0.7) * 24,
    560 * grow,
    C.lime,
  );
  ctx.save();
  ctx.translate(300, 1620);
  ctx.rotate(-0.12 + Math.sin(t * 0.6) * 0.05);
  disc(ctx, 0, 0, 520 * at(t, 0.25, 1.1), C.pink, 0, Math.PI);
  ctx.restore();

  const year = String(data.year);
  text(ctx, 'Мой', LEFT - 6, 480, {size: 300, p: at(t, 0.35)});
  text(ctx, year.slice(0, 2), LEFT - 14, 960, {
    family: WIDE,
    size: 640,
    maxWidth: WIDTH + 20,
    p: at(t, 0.5, 0.9),
  });
  text(ctx, year.slice(2), LEFT - 14, 1410, {
    family: WIDE,
    size: 640,
    maxWidth: WIDTH + 20,
    p: at(t, 0.65, 0.9),
  });
  text(ctx, 'Год в цифрах. В некоторые верится с трудом.', LEFT, 1530, {
    size: 76,
    p: at(t, 1.2),
  });
}

// --- 2. plays of the year -----------------------------------------------
export function drawMusicTotal(
  ctx: Ctx,
  {music, year}: With<'music'>,
  t: number,
) {
  fill(ctx, C.pink);
  label(ctx, 'Музыка', C.ink, t);
  text(ctx, 'Кнопка play сработала', LEFT, 420, {size: 110, p: at(t, 0.2)});
  countUp(ctx, music.plays, LEFT - 8, 750, {
    size: 440,
    maxWidth: WIDTH + 12,
    p: at(t, 0.35, 1.8),
  });
  text(ctx, plural(music.plays, 'раз', 'раза', 'раз'), LEFT, 860, {
    size: 110,
    p: at(t, 0.6),
  });

  let x = LEFT;
  if (music.previousPlays > 0) {
    const change = Math.round((music.plays / music.previousPlays - 1) * 100);
    const words =
      change === 0
        ? `как и в ${year - 1}-м`
        : `${change > 0 ? '+' : '−'}${num(Math.abs(change))}% к ${year - 1}-му`;
    x =
      strip(ctx, words, LEFT, 976, {
        bg: C.ink,
        color: C.lime,
        maxWidth: 440,
        p: at(t, 1, 0.8),
      }) + 28;
  }
  text(
    ctx,
    `≈ ${num(music.hours)} ${plural(music.hours, 'час', 'часа', 'часов')} звука`,
    x,
    976,
    {size: 72, maxWidth: RIGHT - x, p: at(t, 1.2)},
  );

  // Plays by month: hills that grow one after another.
  const base = 1500,
    top = 1190,
    max = Math.max(1, ...music.months);
  const step = W / 12;
  const points = music.months.map((plays, i) => ({
    x: step * (i + 0.5),
    y:
      base -
      (base - top) *
        (plays / max) ** 1.6 *
        at(t, 0.9 + i * 0.06, 0.9, outBack) *
        (1 + 0.012 * Math.sin(t * 2 + i)),
  }));
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, points[0].y);
  ctx.lineTo(points[0].x, points[0].y);
  for (let i = 1; i < 12; i++) {
    const a = points[i - 1],
      b = points[i],
      mid = (a.x + b.x) / 2;
    ctx.bezierCurveTo(mid, a.y, mid, b.y, b.x, b.y);
  }
  ctx.lineTo(W, points[11].y);
  ctx.lineTo(W, H);
  ctx.fill();

  const peak = music.months.indexOf(max);
  if (peak >= 0) {
    const p = at(t, 1.7, 0.7, outBack),
      {x: px, y: py} = points[peak];
    disc(ctx, px, py, 34 * p * (1 + 0.08 * Math.sin(t * 4)), C.lime);
    disc(ctx, px, py, 13 * p, C.ink);
    const side = peak > 7 ? 'right' : peak < 4 ? 'left' : 'center';
    text(
      ctx,
      `громче всего — ${MONTHS[peak]}`,
      side === 'right' ? px + 34 : side === 'left' ? px - 34 : px,
      py - 56,
      {size: 64, align: side, p: at(t, 1.9)},
    );
  }
  MONTHS.forEach((name, i) =>
    text(ctx, name[0].toUpperCase(), step * (i + 0.5), 1562, {
      size: 52,
      align: 'center',
      color: i === peak ? C.lime : C.milk,
      p: at(t, 1 + i * 0.05),
    }),
  );
}

// --- 3. artists ---------------------------------------------------------
export function drawTopArtists(ctx: Ctx, {music}: With<'music'>, t: number) {
  const [first, ...rest] = music.artists;
  fill(ctx, C.lime);
  const come = at(t, 0, 1.1);
  vinyl(ctx, 760 + (1 - come) * 800, 470, 350, t, {
    body: C.ink,
    groove: C.lime,
    label: C.pink,
  });
  text(ctx, '1', 760 + (1 - come) * 800, 560, {
    size: 250,
    align: 'center',
  });
  label(ctx, 'Артист', C.ink, t);
  text(ctx, 'года', LEFT, 356, {
    family: WIDE,
    weight: 700,
    size: 40,
    p: at(t, 0.15),
  });

  block(ctx, first.name, {
    x: LEFT - 4,
    y: 850,
    width: WIDTH + 4,
    height: 270,
    lines: 2,
    max: 300,
    valign: 'bottom',
    leading: 0.84,
    t,
    start: 0.4,
  });
  const words = `${num(first.plays)} ${plural(first.plays, 'прослушивание', 'прослушивания', 'прослушиваний')}`;
  strip(ctx, words, LEFT, 1218, {
    bg: C.ultra,
    color: C.milk,
    p: at(t, 0.8, 0.8),
  });

  // An equaliser along the bottom edge.
  for (let i = 0; i < 12; i++) {
    const beat = 0.5 + 0.5 * Math.sin(t * (2.2 + (i % 4) * 0.5) + i * 1.9);
    const h = (70 + 190 * beat) * at(t, 0.6 + i * 0.05);
    fill(ctx, i === 3 || i === 8 ? C.pink : C.ink, i * 90 + 8, H - h, 74, h);
  }
  rest.forEach((artist, i) => {
    const y = 1332 + i * 80,
      p = at(t, 1.1 + i * 0.14);
    text(ctx, String(i + 2), LEFT, y, {size: 76, p});
    text(ctx, artist.name, LEFT + 64, y, {
      size: 76,
      maxWidth: 680,
      min: 60,
      p,
    });
    text(ctx, num(artist.plays), RIGHT, y, {
      size: 76,
      align: 'right',
      maxWidth: 160,
      p,
    });
  });
}

// --- 4. tracks ----------------------------------------------------------
export function drawTopTracks(ctx: Ctx, {music}: With<'music'>, t: number) {
  const [first, ...rest] = music.tracks;
  const x = 540,
    y = 760,
    r = 450 * at(t, 0, 1.1, outBack);
  fill(ctx, C.milk);
  // The rim turns like the edge of a cog, the name stays still.
  star(ctx, x, y, r, r * 0.94, 48, t * 0.25, C.orange);
  label(ctx, 'Трек года', C.ink, t);
  const name = block(ctx, first.name, {
    x: 180,
    y: 470,
    width: 720,
    height: 380,
    lines: 4,
    max: 280,
    align: 'center',
    valign: 'middle',
    leading: 0.84,
    t,
    start: 0.4,
  });
  text(ctx, first.artist, x, name.bottom + 96, {
    size: 76,
    align: 'center',
    maxWidth: 580,
    p: at(t, 0.7),
  });

  const pop = at(t, 1, 0.7, outBack);
  if (pop > 0) {
    ctx.save();
    ctx.translate(868, 1120);
    ctx.rotate(0.14 + Math.sin(t * 1.6) * 0.04);
    ctx.scale(pop, pop);
    disc(ctx, 0, 0, 132, C.ultra);
    text(ctx, num(first.plays), 0, 26, {
      size: 150,
      align: 'center',
      color: C.lime,
      maxWidth: 210,
    });
    text(ctx, plural(first.plays, 'раз', 'раза', 'раз'), 0, 84, {
      size: 60,
      align: 'center',
      color: C.milk,
    });
    ctx.restore();
  }

  star(ctx, x, 2110, 450, 423, 48, -t * 0.25, C.orange);
  rest.forEach((track, i) => {
    const ty = 1334 + i * 80,
      p = at(t, 1.2 + i * 0.14);
    text(ctx, String(i + 2), LEFT, ty, {size: 72, p});
    text(ctx, `${track.name} — ${track.artist}`, LEFT + 64, ty, {
      size: 72,
      maxWidth: WIDTH - 64,
      min: 58,
      p,
    });
  });
}

// --- 5. discovery -------------------------------------------------------
export function drawDiscovery(ctx: Ctx, {music}: With<'music'>, t: number) {
  const {name, plays, month} = music.discovery!;
  fill(ctx, C.ultra);
  label(ctx, 'Знакомство года', C.milk, t);
  const grow = at(t, 0.1, 1.1, outBack);
  star(ctx, 540, 810, 455 * grow, 350 * grow, 14, t * 0.16, C.pink);
  star(ctx, 540, 810, 395 * grow, 330 * grow, 28, -t * 0.12, C.lime);
  // The same burst rises from below, where Instagram puts its own controls.
  star(ctx, 540, 2060, 460 * grow, 330 * grow, 14, -t * 0.16, C.pink);
  ctx.save();
  ctx.translate(540, 810);
  ctx.rotate(-0.09);
  block(ctx, name, {
    x: -310,
    y: -190,
    width: 620,
    height: 380,
    lines: 3,
    max: 290,
    align: 'center',
    valign: 'middle',
    leading: 0.84,
    t,
    start: 0.4,
  });
  ctx.restore();
  label(ctx, 'Знакомство года', C.milk, t);

  // Twelve months: empty before the meeting, full after it.
  for (let i = 0; i < 12; i++) {
    const cx = LEFT + 30 + i * ((WIDTH - 60) / 11),
      p = at(t, 0.9 + i * 0.07, 0.5, outBack);
    if (i + 1 < month) ring(ctx, cx, 1300, 19 * p, 6, C.milk);
    else
      disc(
        ctx,
        cx,
        1300,
        (i + 1 === month ? 40 + Math.sin(t * 4) * 3 : 24) * p,
        i + 1 === month ? C.lime : C.milk,
      );
  }
  text(ctx, `Впервые — в ${MONTHS_IN[month - 1]}.`, LEFT, 1446, {
    size: 104,
    color: C.milk,
    p: at(t, 1.3),
  });
  text(
    ctx,
    `С тех пор — ${num(plays)} ${plural(plays, 'раз', 'раза', 'раз')}.`,
    LEFT,
    1552,
    {size: 104, color: C.lime, p: at(t, 1.5)},
  );
}

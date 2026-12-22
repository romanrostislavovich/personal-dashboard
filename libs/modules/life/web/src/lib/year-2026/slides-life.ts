import {
  C,
  H,
  LEFT,
  MONTHS,
  RIGHT,
  TAU,
  W,
  WIDTH,
  at,
  clock,
  countUp,
  dayText,
  decimal,
  disc,
  fill,
  inOut,
  isOwl,
  label,
  num,
  outBack,
  owl,
  plural,
  ring,
  sinceText,
  star,
  strip,
  text,
  timesMore,
  winRate,
  Ctx,
} from './canvas-kit';
import {With} from './year-data';

/** ONE-OFF (README.md here): Dota, code, the computer and sleep. */

// --- 6. dota ------------------------------------------------------------
export function drawDota(ctx: Ctx, {dota, until}: With<'dota'>, t: number) {
  const horizon = 1240,
    x = 540,
    r = 400;
  fill(ctx, C.plum);
  // The sun goes down behind the horizon; its ring is the share of wins.
  const y =
    horizon + 40 - 110 * (1 - at(t, 0.2, 1.8, inOut)) + Math.sin(t * 0.8) * 5;
  const show = at(t, 0, 0.8);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, horizon);
  ctx.clip();
  disc(ctx, x, y, r * show, C.orange);
  const rate = winRate(dota);
  ring(
    ctx,
    x,
    horizon + 40,
    r + 34,
    28,
    C.night,
    Math.PI,
    Math.PI + Math.PI * at(t, 0.8, 1),
  );
  ring(
    ctx,
    x,
    horizon + 40,
    r + 34,
    28,
    C.lime,
    Math.PI,
    Math.PI + Math.PI * (rate / 100) * at(t, 1, 1.4),
  );
  ctx.restore();

  label(ctx, 'Dota 2', C.milk, t);
  countUp(ctx, dota.matches, LEFT - 8, 640, {
    size: 440,
    color: C.milk,
    maxWidth: 620,
    p: at(t, 0.3, 1.6),
  });
  text(ctx, plural(dota.matches, 'матч', 'матча', 'матчей'), LEFT, 750, {
    size: 110,
    color: C.milk,
    p: at(t, 0.5),
  });
  text(ctx, `${rate}%`, x, 1120, {
    size: 300,
    align: 'center',
    maxWidth: 560,
    p: at(t, 1.2),
  });
  text(ctx, 'побед', x, 1206, {
    size: 90,
    align: 'center',
    p: at(t, 1.35),
  });

  fill(ctx, C.ink, 0, horizon, W, H - horizon);
  for (let i = 0; i < 6; i++) {
    const w = (620 - i * 90) * show * (1 + 0.06 * Math.sin(t * 2.2 + i * 1.7));
    fill(ctx, C.orange, x - w / 2, 1640 + i * 46, w, 20 - i * 2);
  }
  text(
    ctx,
    `${dota.hero} — ${num(dota.heroMatches)} ${plural(dota.heroMatches, 'матч', 'матча', 'матчей')}, люблю`,
    LEFT,
    1344,
    {size: 84, color: C.milk, p: at(t, 1.5)},
  );
  text(
    ctx,
    `Смертей — ${num(dota.deaths)}. Чувствую себя нормально.`,
    LEFT,
    1442,
    {size: 84, color: C.milk, p: at(t, 1.7)},
  );
  const quiet = (Date.parse(until) - Date.parse(dota.lastDay)) / 864e5 > 21;
  text(
    ctx,
    `${dayText(dota.lastDay)} — последний матч.${quiet ? ' Закат.' : ''}`,
    LEFT,
    1550,
    {size: 96, color: C.lime, p: at(t, 1.9)},
  );
}

// --- 7. code ------------------------------------------------------------
export function drawCode(ctx: Ctx, {code, year}: With<'code'>, t: number) {
  fill(ctx, C.ink);
  label(ctx, 'Код', C.milk, t);
  const times = timesMore(code),
    grew = times >= 1.15;
  countUp(ctx, code.contributions, LEFT - 8, 620, {
    size: 440,
    color: C.lime,
    maxWidth: grew ? 590 : WIDTH,
    p: at(t, 0.2, 1.8),
  });
  text(
    ctx,
    `${plural(code.contributions, 'контрибуция', 'контрибуции', 'контрибуций')} на GitHub`,
    LEFT,
    724,
    {size: 92, color: C.milk, p: at(t, 0.5)},
  );
  const pop = at(t, 1.8, 0.7, outBack);
  if (grew && pop > 0) {
    ctx.save();
    ctx.translate(864, 450);
    ctx.rotate(0.12);
    ctx.scale(pop, pop);
    star(ctx, 0, 0, 176, 150, 20, t * 0.3, C.orange);
    text(ctx, `×${decimal(times)}`, 0, 34, {
      size: 170,
      align: 'center',
      maxWidth: 240,
    });
    text(ctx, `к ${year - 1}-му`, 0, 90, {size: 54, align: 'center'});
    ctx.restore();
  }

  // A row is a month, a dot is a day: the more was done, the bigger the dot.
  const counts = new Map(code.days.map(d => [d.day, d.count]));
  const max = Math.max(1, ...code.days.map(d => d.count));
  const left = 180,
    dx = (RIGHT - left) / 30,
    top = 806,
    dy = 52;
  const dots: {
    x: number;
    y: number;
    level: number;
    day: string;
    start: number;
  }[] = [];
  for (let m = 0; m < 12; m++) {
    text(ctx, MONTHS[m].slice(0, 3), LEFT, top + m * dy + 14, {
      size: 46,
      color: C.milk,
      p: at(t, 0.5 + m * 0.05),
    });
    const length = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    for (let d = 1; d <= length; d++) {
      const day = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      dots.push({
        x: left + (d - 1) * dx,
        y: top + m * dy,
        level: (counts.get(day) || 0) / max,
        day,
        start: 0.5 + ((m * 31 + d) / 372) * 1.6,
      });
    }
  }
  for (const dot of dots)
    disc(ctx, dot.x, dot.y, 4 * at(t, dot.start, 0.3), '#6d5fa8');
  // The big ones last, so that autumn covers its neighbours and not the other way round.
  for (const dot of dots
    .filter(d => d.level > 0)
    .sort((a, b) => a.level - b.level)) {
    const color =
      dot.level > 0.5 ? C.pink : dot.level > 0.24 ? C.orange : C.lime;
    const breathe = 1 + 0.05 * Math.sin(t * 3 + dot.x * 0.02 + dot.y * 0.01);
    disc(
      ctx,
      dot.x,
      dot.y,
      (7 + 40 * dot.level ** 0.8) * at(t, dot.start, 0.6, outBack) * breathe,
      color,
    );
  }
  const best = dots.find(d => d.day === code.bestDay.day);
  if (best)
    ring(
      ctx,
      best.x,
      best.y,
      56 + 5 * Math.sin(t * 4),
      7,
      C.milk,
      0,
      TAU * at(t, 2.1, 0.6),
    );

  // Sparks of the autumn fly out below the calendar.
  for (let i = 0; i < 9; i++) {
    const p = at(t, 1.8 + i * 0.06, 0.8, outBack);
    disc(
      ctx,
      60 + i * 120,
      1780 + ((i * 97) % 5) * 34 + Math.sin(t * 1.5 + i) * 14,
      (26 + ((i * 53) % 7) * 12) * p,
      [C.lime, C.orange, C.pink][i % 3],
    );
  }
  const autumn = code.days
    .filter(d => +d.day.slice(5, 7) >= 9)
    .reduce((sum, d) => sum + d.count, 0);
  const line =
    autumn > code.contributions / 2
      ? 'Осенью что-то щёлкнуло.'
      : 'Каждая точка — день.';
  text(ctx, line, LEFT, 1490, {size: 84, color: C.milk, p: at(t, 1.9)});
  text(
    ctx,
    `Лучший день — ${dayText(code.bestDay.day)}: ${num(code.bestDay.count)}`,
    LEFT,
    1572,
    {size: 76, color: C.lime, p: at(t, 2.1)},
  );
}

// --- 8. computer --------------------------------------------------------
export function drawComputer(
  ctx: Ctx,
  {computer}: With<'computer'>,
  t: number,
) {
  fill(ctx, C.mint);
  const days = computer.hours / 24,
    whole = Math.round(days);
  label(ctx, `Компьютер, ${sinceText(computer.from)}`, C.ink, t);
  countUp(ctx, computer.hours, LEFT - 8, 690, {
    size: 500,
    maxWidth: WIDTH,
    p: at(t, 0.2, 1.7),
  });
  text(
    ctx,
    `${plural(computer.hours, 'час', 'часа', 'часов')} за экраном`,
    LEFT,
    800,
    {size: 110, p: at(t, 0.5)},
  );

  // Every disc is a full day and night; the last one is not full yet.
  const count = Math.max(1, Math.ceil(days)),
    box = {y: 870, h: 370};
  let columns = 7;
  while (Math.ceil(count / columns) * (WIDTH / columns) > box.h) columns++;
  const cell = WIDTH / columns,
    r = cell * 0.43;
  for (let i = 0; i < count; i++) {
    const cx = LEFT + cell * ((i % columns) + 0.5),
      cy = box.y + cell * (Math.floor(i / columns) + 0.5);
    const p = at(t, 0.7 + (i / count) * 1.2, 0.5, outBack),
      part = Math.min(1, days - i);
    if (part < 1) ring(ctx, cx, cy, (r - 3) * p, 6, C.ink);
    disc(ctx, cx, cy, r * p, C.ink, -Math.PI / 2, -Math.PI / 2 + TAU * part);
    // The hand of each clock, a little later than the one before.
    ctx.strokeStyle = C.lime;
    ctx.lineWidth = r * 0.16;
    const a = t * 0.9 + i * 0.35;
    if (part === 1 && p > 0) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(
        cx + Math.cos(a) * r * 0.68 * p,
        cy + Math.sin(a) * r * 0.68 * p,
      );
      ctx.stroke();
    }
  }
  text(
    ctx,
    `Это ${num(whole)} ${plural(whole, 'сутки', 'суток', 'суток')} без перерыва`,
    LEFT,
    1356,
    {size: 116, p: at(t, 1.6)},
  );
  const record = Math.round(computer.record.hours);
  strip(
    ctx,
    `Рекорд — ${record} ${plural(record, 'час', 'часа', 'часов')}, ${dayText(computer.record.day)}`,
    LEFT,
    1462,
    {bg: C.ink, color: C.lime, size: 80, p: at(t, 1.8, 0.8)},
  );
  clock(ctx, 540, 2070, 430 * at(t, 0.4, 1.1), t, C.ink, C.lime);
  text(ctx, 'Глаза просили передать привет.', LEFT, 1564, {
    size: 72,
    p: at(t, 2.1),
  });
}

// --- 9. sleep -----------------------------------------------------------
export function drawSleep(ctx: Ctx, {sleep}: With<'sleep'>, t: number) {
  const night = isOwl(sleep.bedtime);
  fill(ctx, C.night);
  for (let i = 0; i < 26; i++) {
    const x = (i * 397 + 90) % W,
      y = (i * 613 + 60) % 1150;
    disc(
      ctx,
      x,
      y,
      (3 + (i % 3) * 2) *
        at(t, 0.2 + i * 0.03) *
        (1 + 0.35 * Math.sin(t * 2 + i)),
      i % 4 ? C.milk : C.pink,
    );
  }
  const y = 700 + (1 - at(t, 0, 1.2)) * 900 + Math.sin(t * 0.9) * 8;
  if (night) owl(ctx, 540, y, 290, t, {open: at(t, 0.9, 0.4)});
  else disc(ctx, 540, y, 290, C.milk);
  label(ctx, `Сон, ${sinceText(sleep.from)}`, C.milk, t);

  text(ctx, sleep.bedtime, 540, 1290, {
    size: 400,
    align: 'center',
    color: C.lime,
    maxWidth: WIDTH,
    p: at(t, 0.8, 0.9),
  });
  text(
    ctx,
    night ? 'Обычно засыпаю. Да, я сова.' : 'Обычно засыпаю. Почти по режиму.',
    540,
    1386,
    {size: 96, align: 'center', color: C.milk, p: at(t, 1.1)},
  );

  const average = `${decimal(sleep.averageHours)} ч`;
  const cells: {value: string; note: string; bg: string}[] = [
    {value: average, note: 'сплю в среднем', bg: C.pink},
  ];
  if (sleep.bestSteps) {
    const {steps, day} = sleep.bestSteps;
    cells.push({
      value: num(steps),
      note: `${plural(steps, 'шаг', 'шага', 'шагов')} за ${dayText(day)}`,
      bg: C.orange,
    });
  }
  const w = W / cells.length;
  cells.forEach((cell, i) => {
    const p = at(t, 1.3 + i * 0.15, 0.9),
      top = 1430 + (1 - p) * 500,
      x = i * w + (i ? 40 : LEFT);
    fill(ctx, cell.bg, i * w, top, w, H - top);
    text(ctx, cell.value, x, top + 98, {size: 100, maxWidth: w - 120});
    text(ctx, cell.note, x, top + 146, {size: 54, maxWidth: w - 120});
  });
}

import {pickMessages} from '@pd/api-core';
import {DaySummary, TomorrowForecast} from './evening-summary';

/** The Russian form of a count: 1 число, 2 числа, 5 чисел. */
function plural(count: number, one: string, few: string, many: string) {
  const [tens, units] = [count % 100, count % 10];
  if (tens >= 11 && tens <= 14) {
    return many;
  }
  return units === 1 ? one : units >= 2 && units <= 4 ? few : many;
}

/** "Deep work 2 h 10 min · draining 40 min" — what is known of the two; empty when neither. */
function indexLine(
  indices: DaySummary['indices'],
  deep: string,
  draining: string,
  h: string,
  min: string,
): string {
  return [
    indices.deepWork !== null
      ? `${deep} ${hours(indices.deepWork * 3600, h, min)}`
      : '',
    indices.draining !== null
      ? `${draining} ${hours(indices.draining * 3600, h, min)}`
      : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

/** "00:40" of hours of the evening (24.67 — twenty to one at night). */
function clock(value: number): string {
  const minutes = Math.round(value * 60) % (24 * 60);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** "Tomorrow, likely: bedtime ~00:40 · deep work ~2 h" — the trusted forecasts; empty — none. */
function tomorrowLine(
  tomorrow: TomorrowForecast | null,
  words: {
    lead: string;
    bedtime: string;
    deep: string;
    tasks: string;
    mood: string;
    h: string;
    min: string;
  },
): string {
  if (!tomorrow) {
    return '';
  }
  const parts = [
    tomorrow.bedtime !== undefined
      ? `${words.bedtime} ~${clock(tomorrow.bedtime)}`
      : '',
    tomorrow.deepWork !== undefined
      ? `${words.deep} ~${hours(tomorrow.deepWork * 3600, words.h, words.min)}`
      : '',
    tomorrow.tasks !== undefined
      ? `${words.tasks} ~${Math.round(tomorrow.tasks)}`
      : '',
    tomorrow.mood !== undefined
      ? `${words.mood} ~${tomorrow.mood.toFixed(1)}`
      : '',
  ].filter(Boolean);
  return parts.length ? `${words.lead}: ${parts.join(' · ')}` : '';
}

/** "Tomorrow the gym may slip (7 in 10)" — a nudge, not a scolding; empty — none likely. */
function lapseLine(
  lapses: DaySummary['lapses'],
  words: {lead: string; kinds: Record<string, string>; step: string},
): string {
  if (!lapses.length) {
    return '';
  }
  const named = lapses
    .map(
      lapse =>
        `${lapse.name ?? words.kinds[lapse.kind ?? ''] ?? words.kinds['custom']} (${Math.round(lapse.chance * 10)}/10)`,
    )
    .join(', ');
  return `${words.lead}: ${named}. ${words.step}`;
}

/** "3 h 20 min" / "3 ч 20 мин". */
function hours(seconds: number, h: string, min: string): string {
  const minutes = Math.round(seconds / 60);
  const whole = Math.floor(minutes / 60);
  return whole > 0
    ? `${whole} ${h} ${minutes % 60} ${min}`
    : `${minutes} ${min}`;
}

const CATEGORY_EN: Record<string, string> = {
  development: 'Development',
  browsing: 'Browser',
  communication: 'Communication',
  office: 'Documents',
  design: 'Design',
  games: 'Games',
  media: 'Music and video',
  meetings: 'Meetings',
  system: 'System',
  other: 'Other',
};
const CATEGORY_RU: Record<string, string> = {
  development: 'Разработка',
  browsing: 'Браузер',
  communication: 'Общение',
  office: 'Документы',
  design: 'Дизайн',
  games: 'Игры',
  media: 'Музыка и видео',
  meetings: 'Встречи',
  system: 'Система',
  other: 'Прочее',
};

/** Texts of the notifications of the Activity section; the language follows `user.locale`. */
const messages = {
  en: {
    phoneQuietTitle: '📱 The phone has gone quiet',
    phoneQuiet: {
      collection: (since: string) =>
        `Nothing from the phone's background collection since ${since}, and waking it did not help. Open the dashboard's app on the phone.`,
      band: (since: string) =>
        `No new band data in Health Connect since ${since}. Check that the band is on and charged, and open its app.`,
      places: (since: string) =>
        `No places since ${since}. Check that the location is on and the "Recording the places" notification is there.`,
    },
    limitTitle: '⏳ Daily limit reached',
    limitGames: (used: number, limit: number) =>
      `${hours(used, 'h', 'min')} in games today — the limit is ${hours(limit, 'h', 'min')}.`,
    limitTotal: (used: number, limit: number) =>
      `${hours(used, 'h', 'min')} at the computer today — the limit is ${hours(limit, 'h', 'min')}.`,
    limitApp: (app: string, used: number, limit: number) =>
      `${hours(used, 'h', 'min')} in ${app} today — the limit is ${hours(limit, 'h', 'min')}.`,
    diskTitle: (computer: string) =>
      `💽 ${computer}: running out of disk space`,
    diskBody: (disks: string) => `Less than a tenth free: ${disks}.`,
    gigabytes: 'GB free',
    diskHealthTitle: (computer: string) => `⚠️ ${computer}: a disk is failing`,
    diskHealthBody: (disks: string) =>
      `Windows marks it as not healthy: ${disks}. Back up what matters from it now.`,
    heatTitle: (computer: string) => `🔥 ${computer} is overheating`,
    heatBody:
      'For a quarter of an hour Windows has been slowing the processor down to cool it. ' +
      'Check the vents and the fan, or give it a break.',
    rebootTitle: (computer: string) =>
      `🔄 ${computer} has not been restarted for long`,
    rebootBody: (days: number) =>
      `It has been running for ${days} days without a restart: Windows updates wait for one.`,
    batteryFullTitle: (computer: string) =>
      `🔋 ${computer}: the battery sits at 100%`,
    batteryFullBody:
      'The laptop has been on mains power at a full charge most of the week, and that wears a ' +
      'battery out fastest. Most laptops can stop charging at about 80%: Lenovo Vantage — ' +
      'Conservation mode; MyASUS — Battery Health Charging; Dell Power Manager — Primarily AC use; ' +
      'HP — Adaptive Battery Optimizer; Huawei PC Manager — Smart charge.',
    batteryHealthTitle: (computer: string) =>
      `🔋 ${computer}: the battery is wearing out`,
    batteryHealthBody: (percent: number) =>
      `It holds ${percent}% of the charge it held when new. Under 60% a replacement is worth thinking about.`,
    summaryTitle: (seconds: number) =>
      `🌙 The day: ${hours(seconds, 'h', 'min')} at the computer`,
    summaryBody: (summary: DaySummary) =>
      [
        summary.categories
          .map(
            c =>
              `${CATEGORY_EN[c.category] ?? c.category} ${hours(c.seconds, 'h', 'min')}`,
          )
          .join(' · '),
        summary.focus.completed
          ? `Focus: ${summary.focus.completed} sessions, ${hours(summary.focus.seconds, 'h', 'min')}`
          : '',
        indexLine(summary.indices, 'Deep work', 'draining', 'h', 'min'),
        summary.unusual
          ? `Above usual today: ${summary.unusual} ${summary.unusual === 1 ? 'number' : 'numbers'} — see Links`
          : '',
        tomorrowLine(summary.tomorrow, {
          lead: 'Tomorrow, likely',
          bedtime: 'bedtime',
          deep: 'deep work',
          tasks: 'tasks done',
          mood: 'mood',
          h: 'h',
          min: 'min',
        }),
        lapseLine(summary.lapses, {
          lead: 'Tomorrow may slip',
          kinds: {
            alcohol: 'no alcohol',
            smoking: 'no smoking',
            gym: 'the gym',
            custom: 'a habit',
          },
          step: 'A small step: decide tonight when and how.',
        }),
        summary.quests
          ? [
              summary.quests.total
                ? `Quests: ${summary.quests.done} of ${summary.quests.total}`
                : 'Quests',
              summary.quests.xp ? `+${summary.quests.xp} XP` : '',
              summary.quests.gameMinutes
                ? `+${summary.quests.gameMinutes} min of games`
                : '',
            ]
              .filter(Boolean)
              .join(' · ')
          : '',
        ...summary.limits.map(
          l =>
            `Limit reached: ${l.label} (${hours(l.minutes * 60, 'h', 'min')})`,
        ),
      ]
        .filter(Boolean)
        .join('\n'),
    limitLabel: (kind: string, app: string | null) =>
      kind === 'games'
        ? 'games'
        : kind === 'total'
          ? 'the whole day'
          : (app ?? ''),
  },
  ru: {
    phoneQuietTitle: '📱 Телефон замолчал',
    phoneQuiet: {
      collection: (since: string) =>
        `Фоновый сбор телефона молчит с ${since}, разбудить его не вышло. Открой приложение дашборда на телефоне.`,
      band: (since: string) =>
        `Новых данных браслета в Health Connect нет с ${since}. Проверь, что браслет надет и заряжен, и открой его приложение.`,
      places: (since: string) =>
        `Точек мест нет с ${since}. Проверь, что геолокация включена и уведомление «Записываю места дня» на месте.`,
    },
    limitTitle: '⏳ Дневной лимит',
    limitGames: (used: number, limit: number) =>
      `Сегодня уже ${hours(used, 'ч', 'мин')} в играх — лимит ${hours(limit, 'ч', 'мин')}.`,
    limitTotal: (used: number, limit: number) =>
      `Сегодня уже ${hours(used, 'ч', 'мин')} за компьютером — лимит ${hours(limit, 'ч', 'мин')}.`,
    limitApp: (app: string, used: number, limit: number) =>
      `Сегодня уже ${hours(used, 'ч', 'мин')} в ${app} — лимит ${hours(limit, 'ч', 'мин')}.`,
    diskTitle: (computer: string) =>
      `💽 ${computer}: заканчивается место на диске`,
    diskBody: (disks: string) => `Свободно меньше десятой части: ${disks}.`,
    gigabytes: 'ГБ свободно',
    diskHealthTitle: (computer: string) => `⚠️ ${computer}: диск неисправен`,
    diskHealthBody: (disks: string) =>
      `Windows помечает его как нездоровый: ${disks}. Сохраните с него важное прямо сейчас.`,
    heatTitle: (computer: string) => `🔥 ${computer} перегревается`,
    heatBody:
      'Уже четверть часа Windows замедляет процессор, чтобы охладить его. ' +
      'Проверьте вентиляционные отверстия и кулер или дайте ему отдохнуть.',
    rebootTitle: (computer: string) => `🔄 ${computer} давно не перезагружался`,
    rebootBody: (days: number) =>
      `Работает без перезагрузки уже ${days} дн.: обновления Windows ждут её.`,
    batteryFullTitle: (computer: string) =>
      `🔋 ${computer}: батарея всё время на 100%`,
    batteryFullBody:
      'Ноутбук почти всю неделю от сети на полном заряде — так батарея изнашивается быстрее ' +
      'всего. Большинство ноутбуков умеют останавливать зарядку на ~80%: Lenovo Vantage — ' +
      'режим сохранения батареи; MyASUS — Battery Health Charging; Dell Power Manager — ' +
      'Primarily AC use; HP — Adaptive Battery Optimizer; Huawei PC Manager — умная зарядка.',
    batteryHealthTitle: (computer: string) =>
      `🔋 ${computer}: батарея изнашивается`,
    batteryHealthBody: (percent: number) =>
      `Она держит ${percent}% от заряда, который держала новой. Ниже 60% стоит задуматься о замене.`,
    summaryTitle: (seconds: number) =>
      `🌙 Итог дня: ${hours(seconds, 'ч', 'мин')} за компьютером`,
    summaryBody: (summary: DaySummary) =>
      [
        summary.categories
          .map(
            c =>
              `${CATEGORY_RU[c.category] ?? c.category} ${hours(c.seconds, 'ч', 'мин')}`,
          )
          .join(' · '),
        summary.focus.completed
          ? `Фокус: ${summary.focus.completed} сес., ${hours(summary.focus.seconds, 'ч', 'мин')}`
          : '',
        indexLine(summary.indices, 'Глубокая работа', 'истощающее', 'ч', 'мин'),
        summary.unusual
          ? `Выше обычного сегодня: ${summary.unusual} ${plural(summary.unusual, 'число', 'числа', 'чисел')} — смотри в Links`
          : '',
        tomorrowLine(summary.tomorrow, {
          lead: 'Завтра, похоже',
          bedtime: 'отбой',
          deep: 'глубокая работа',
          tasks: 'сделано задач',
          mood: 'настроение',
          h: 'ч',
          min: 'мин',
        }),
        lapseLine(summary.lapses, {
          lead: 'Завтра легко пропустить',
          kinds: {
            alcohol: 'без алкоголя',
            smoking: 'без курения',
            gym: 'спортзал',
            custom: 'привычку',
          },
          step: 'Маленький шаг: решить с вечера, когда и как.',
        }),
        summary.quests
          ? [
              summary.quests.total
                ? `Квесты: ${summary.quests.done} из ${summary.quests.total}`
                : 'Квесты',
              summary.quests.xp ? `+${summary.quests.xp} XP` : '',
              summary.quests.gameMinutes
                ? `+${summary.quests.gameMinutes} мин к играм`
                : '',
            ]
              .filter(Boolean)
              .join(' · ')
          : '',
        ...summary.limits.map(
          l =>
            `Лимит превышен: ${l.label} (${hours(l.minutes * 60, 'ч', 'мин')})`,
        ),
      ]
        .filter(Boolean)
        .join('\n'),
    limitLabel: (kind: string, app: string | null) =>
      kind === 'games' ? 'игры' : kind === 'total' ? 'весь день' : (app ?? ''),
  },
};

export function activityMessages(locale: string | null | undefined) {
  return pickMessages(messages, locale ?? 'en');
}

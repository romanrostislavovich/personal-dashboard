import {
  DailyMetric,
  LocalDate,
  QUEST_DIFFICULTIES,
  QUEST_XP,
  QuestDifficulty,
  QuestKind,
  QuestStatus,
} from '@pd/contracts';
import {shift} from '../links/daily-series';
import {QuestTemplate} from './quest-template';

/*
 * The arithmetic of quests, without the database: the owner's usual, the target, the progress,
 * how hard the next one is and which templates the rules pick. See the `quest-design` skill.
 */

/** How far back the usual is read: four weeks. */
export const BASELINE_DAYS = 28;

/** Easy — the usual, normal — a bit more, hard — noticeably more. */
const FACTOR: Record<QuestDifficulty, number> = {
  easy: 1,
  normal: 1.15,
  hard: 1.4,
};

/** A quest that could be given now: a template with its target worked out. */
export interface QuestCandidate {
  template: QuestTemplate;
  kind: QuestKind;
  difficulty: QuestDifficulty;
  target: number;
  xp: number;
  /** The owner's usual and best for this window, for the assistant. */
  usual: number;
  best: number;
}

/** The window of a kind that holds `today`: the day itself, or Monday to Sunday. */
export function windowOf(
  kind: QuestKind,
  today: LocalDate,
): {startsOn: LocalDate; endsOn: LocalDate} {
  if (kind === 'daily') {
    return {startsOn: today, endsOn: today};
  }
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const monday = shift(today, -((weekday + 6) % 7));
  return {startsOn: monday, endsOn: shift(monday, 6)};
}

/** The progress of a window: the numbers added up, or the days with a number above zero. */
export function progressOf(
  template: Pick<QuestTemplate, 'count'>,
  metric: DailyMetric | null,
  from: LocalDate,
  to: LocalDate,
): {value: number; known: number} {
  const days = (metric?.days ?? []).filter(d => d.day >= from && d.day <= to);
  const value =
    template.count === 'days'
      ? days.filter(d => d.value > 0).length
      : days.reduce((sum, d) => sum + d.value, 0);
  return {value: round(value), known: days.length};
}

/**
 * The owner's usual and best for a window of the kind, over the four weeks before today: for a
 * day — the days with something (an empty day is not the usual of a day one does it); for a
 * week — the four whole weeks before this one. `null` — nothing to read the usual from.
 */
export function baselineOf(
  template: QuestTemplate,
  kind: QuestKind,
  metric: DailyMetric | null,
  today: LocalDate,
): {usual: number; best: number} | null {
  if (!metric) {
    return null;
  }
  const values: number[] = [];
  if (kind === 'daily') {
    for (const day of metric.days) {
      if (day.day < today && day.day >= shift(today, -BASELINE_DAYS)) {
        if (day.value > 0) {
          values.push(template.count === 'days' ? 1 : day.value);
        }
      }
    }
  } else {
    const monday = windowOf('weekly', today).startsOn;
    for (let week = 1; week <= BASELINE_DAYS / 7; week++) {
      const from = shift(monday, -7 * week);
      const {value, known} = progressOf(template, metric, from, shift(from, 6));
      if (known > 0 && value > 0) {
        values.push(value);
      }
    }
  }
  if (!values.length) {
    return null;
  }
  return {usual: median(values), best: Math.max(...values)};
}

/** The target of a difficulty: from the usual, rounded, never under the least or above the best. */
export function targetOf(
  template: QuestTemplate,
  kind: QuestKind,
  difficulty: QuestDifficulty,
  baseline: {usual: number; best: number},
): number | null {
  const fixed = template.fixed?.[kind];
  if (fixed !== undefined) {
    return fixed;
  }
  if (template.count === 'days' && kind === 'daily') {
    return 1;
  }
  const most = template.count === 'days' ? 7 : baseline.best;
  if (most < template.min) {
    return null;
  }
  const wanted = Math.max(
    template.min,
    Math.round((baseline.usual * FACTOR[difficulty]) / template.step) *
      template.step,
  );
  return round(Math.min(wanted, most));
}

/**
 * How hard the next quest of a template is, from how the last ones went (newest first): two
 * missed in a row — easier, three done — harder; the first one is easy. Aims at 70–80% done.
 */
export function nextDifficulty(
  last: {status: QuestStatus; difficulty: QuestDifficulty}[],
): QuestDifficulty {
  const finished = last.filter(
    q => q.status === 'done' || q.status === 'expired',
  );
  if (!finished.length) {
    return 'easy';
  }
  const index = QUEST_DIFFICULTIES.indexOf(finished[0].difficulty);
  const run = (status: QuestStatus, length: number) =>
    finished.length >= length &&
    finished.slice(0, length).every(q => q.status === status);
  if (run('expired', 2)) {
    return QUEST_DIFFICULTIES[Math.max(0, index - 1)];
  }
  if (run('done', 3)) {
    return QUEST_DIFFICULTIES[
      Math.min(QUEST_DIFFICULTIES.length - 1, index + 1)
    ];
  }
  return finished[0].difficulty;
}

export function xpOf(kind: QuestKind, difficulty: QuestDifficulty): number {
  return QUEST_XP[kind][difficulty];
}

/**
 * The rules' choice: `count` quests on different sections and numbers, at least one not about
 * work, the ones given last time put last; overloaded — rest quests only. `seed` makes the order
 * of a day stable (two checks at once pick the same).
 */
export function pickByRules(
  candidates: QuestCandidate[],
  count: number,
  options: {overload: boolean; givenLastTime: Set<string>; seed: string},
): QuestCandidate[] {
  const random = seeded(options.seed);
  const pool = candidates
    .filter(c => !options.overload || c.template.rest)
    .map(c => ({c, order: random()}))
    .sort(
      (a, b) =>
        Number(options.givenLastTime.has(a.c.template.id)) -
          Number(options.givenLastTime.has(b.c.template.id)) ||
        a.order - b.order,
    )
    .map(one => one.c);
  // Something not about work first, so a set is never only work.
  const notWork = pool.find(c => !c.template.work);
  const ordered = notWork
    ? [notWork, ...pool.filter(c => c !== notWork)]
    : pool;
  return completeSet([], ordered, count);
}

/** Adds candidates to `picked` up to `count`, one per section and per number. */
export function completeSet(
  picked: QuestCandidate[],
  pool: QuestCandidate[],
  count: number,
): QuestCandidate[] {
  const result = [...picked];
  for (const candidate of pool) {
    if (result.length >= count) {
      break;
    }
    const taken = result.some(
      c =>
        c.template.module === candidate.template.module ||
        c.template.metric === candidate.template.metric,
    );
    if (!taken) {
      result.push(candidate);
    }
  }
  return result;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** A small seeded random (mulberry32) from a string. */
function seeded(text: string): () => number {
  let state = 0;
  for (const char of text) {
    state = (Math.imul(state, 31) + char.charCodeAt(0)) | 0;
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

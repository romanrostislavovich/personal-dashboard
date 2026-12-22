import {
  ActivityDevice,
  ActivityStats,
  CodeAccountsSummary,
  DotaListedMatch,
  DotaMatchesPage,
  GithubContributionDay,
  LocalDate,
  MusicYear,
  WearableDay,
} from '@pd/contracts';
import {
  ACTIVITY_READS,
  ApiClient,
  DEVELOPMENT_READS,
  GAMES_READS,
  HEALTH_READS,
  YEAR_2026_READS,
} from '@pd/client-core';

export const YEAR = 2026;
const FROM: LocalDate = `${YEAR}-01-01`;
const TO: LocalDate = `${YEAR}-12-31`;

/**
 * What the slides draw. Shared publicly, so only what the owner agreed to show: no mood, habits,
 * money, project names or window titles. A section without data is absent, and so is its slide.
 */
export interface YearData {
  year: number;
  /** The day the numbers are counted to. */
  until: LocalDate;
  music?: MusicYear;
  dota?: {
    matches: number;
    wins: number;
    deaths: number;
    hero: string;
    heroMatches: number;
    lastDay: LocalDate;
  };
  code?: {
    contributions: number;
    /** The year before. */
    previous: number;
    bestDay: GithubContributionDay;
    days: GithubContributionDay[];
  };
  /** Recorded only from October: the slide says so (`from`). */
  computer?: {
    hours: number;
    from: LocalDate;
    record: {day: LocalDate; hours: number};
  };
  /** The band, from the end of October. */
  sleep?: {
    from: LocalDate;
    /** The median, HH:MM. */
    bedtime: string;
    averageHours: number;
    bestSteps: {day: LocalDate; steps: number} | null;
  };
}

/** The data of a slide whose section is there. */
export type With<K extends keyof YearData> = YearData &
  Required<Pick<YearData, K>>;

/** Everything at once; a module that is off or fails only loses its own slides. */
export async function loadYear(api: ApiClient): Promise<YearData> {
  const [music, dota, code, computer, sleep] = await Promise.all(
    [loadMusic, loadDota, loadCode, loadComputer, loadSleep].map(load =>
      load(api).catch(() => undefined),
    ),
  );
  const today = new Date().toLocaleDateString('sv-SE');
  return {
    year: YEAR,
    until: today < TO ? today : TO,
    music,
    dota,
    code,
    computer,
    sleep,
  } as YearData;
}

async function loadMusic(api: ApiClient): Promise<YearData['music']> {
  const music = await api.read<MusicYear>(YEAR_2026_READS.music());
  return music.plays ? music : undefined;
}

async function loadDota(api: ApiClient): Promise<YearData['dota']> {
  const page = (index: number) =>
    api.read<DotaMatchesPage>(
      GAMES_READS.dotaMatches({
        from: FROM,
        to: TO,
        page: index,
        pageSize: 100,
      }),
    );
  const first = await page(0);
  const rest = await Promise.all(
    Array.from({length: Math.ceil(first.total / 100) - 1}, (_, i) =>
      page(i + 1),
    ),
  );
  return dotaYear([first, ...rest].flatMap(part => part.items));
}

function dotaYear(matches: DotaListedMatch[]): YearData['dota'] {
  if (!matches.length) {
    return undefined;
  }
  const heroes = new Map<string, number>();
  for (const {hero} of matches) {
    heroes.set(hero.name, (heroes.get(hero.name) ?? 0) + 1);
  }
  const [hero, heroMatches] = [...heroes].sort((a, b) => b[1] - a[1])[0];
  const last = matches.map(match => match.startedAt).sort()[matches.length - 1];
  return {
    matches: matches.length,
    wins: matches.filter(match => match.won).length,
    deaths: matches.reduce((sum, match) => sum + (match.deaths ?? 0), 0),
    hero,
    heroMatches,
    lastDay: new Date(last).toLocaleDateString('sv-SE'),
  };
}

async function loadCode(api: ApiClient): Promise<YearData['code']> {
  const [summary, days] = await Promise.all([
    api.read<CodeAccountsSummary | null>(DEVELOPMENT_READS.accountsSummary()),
    api.read<GithubContributionDay[]>(
      DEVELOPMENT_READS.summaryContributions(YEAR),
    ),
  ]);
  const active = days.filter(day => day.count > 0);
  if (!active.length) {
    return undefined;
  }
  const ofYear = (year: number) =>
    summary?.years.find(row => row.year === year)?.contributions ?? 0;
  return {
    contributions:
      ofYear(YEAR) || active.reduce((sum, day) => sum + day.count, 0),
    previous: ofYear(YEAR - 1),
    bestDay: active.reduce((best, day) =>
      day.count > best.count ? day : best,
    ),
    days: active,
  };
}

/** Only computers: the common total counts the phone too, even while both are in use. */
async function loadComputer(api: ApiClient): Promise<YearData['computer']> {
  const devices = await api.read<ActivityDevice[]>(ACTIVITY_READS.devices());
  const stats = await Promise.all(
    devices
      .filter(device => device.platform !== 'android')
      .map(device =>
        api.read<ActivityStats>(
          // The tracker's first days (the end of September) are its trial runs of minutes.
          ACTIVITY_READS.stats({
            from: `${YEAR}-10-01`,
            to: TO,
            deviceId: device.id,
          }),
        ),
      ),
  );
  const seconds = new Map<LocalDate, number>();
  for (const day of stats.flatMap(({days}) => days)) {
    seconds.set(day.day, (seconds.get(day.day) ?? 0) + day.seconds);
  }
  const active = [...seconds]
    .map(([day, total]) => ({day, hours: total / 3600}))
    .filter(day => day.hours > 0)
    .sort((a, b) => a.day.localeCompare(b.day));
  if (!active.length) {
    return undefined;
  }
  const record = active.reduce((best, day) =>
    day.hours > best.hours ? day : best,
  );
  return {
    hours: Math.round(active.reduce((sum, day) => sum + day.hours, 0)),
    from: active[0].day,
    record,
  };
}

async function loadSleep(api: ApiClient): Promise<YearData['sleep']> {
  const days = await api.read<WearableDay[]>(
    HEALTH_READS.wearableDays({from: FROM, to: TO}),
  );
  const nights = days.filter(day => day.sleepMinutes && day.sleepStart);
  if (!nights.length) {
    return undefined;
  }
  const minutes = nights.reduce((sum, day) => sum + (day.sleepMinutes ?? 0), 0);
  const walked = days.filter(day => day.steps);
  const best = walked.reduce<WearableDay | null>(
    (top, day) => ((day.steps ?? 0) > (top?.steps ?? 0) ? day : top),
    null,
  );
  return {
    from: nights[0].day,
    bedtime: medianBedtime(nights.map(day => day.sleepStart as string)),
    averageHours: Math.round((minutes / nights.length / 60) * 10) / 10,
    bestSteps: best && {day: best.day, steps: best.steps as number},
  };
}

/** 23:30 and 00:30 are an hour apart: the clock of a night starts at noon. */
function medianBedtime(times: string[]): string {
  const NOON = 12 * 60;
  const DAY = 24 * 60;
  const sinceNoon = times
    .map(time => {
      const [hours, minutes] = time.split(':').map(Number);
      return (hours * 60 + minutes - NOON + DAY) % DAY;
    })
    .sort((a, b) => a - b);
  const middle = (sinceNoon[Math.floor(sinceNoon.length / 2)] + NOON) % DAY;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(middle / 60))}:${pad(middle % 60)}`;
}

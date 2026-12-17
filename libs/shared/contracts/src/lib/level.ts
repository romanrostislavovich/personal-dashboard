import {LevelProgress} from './achievements';
import {ThemePreset} from './theme';

/*
 * What a level gives (docs/proposals/quests-and-achievements.md, stage 4): a title every few
 * levels, accent colours and the badge at the avatar. The level is counted on the server from
 * every unlocked achievement (the archived ones too) and every done quest.
 */

/** Titles about the way, not about winning; each holds from its level to the next one's. */
export const LEVEL_TITLES = [
  {level: 1, id: 'newcomer'},
  {level: 3, id: 'explorer'},
  {level: 5, id: 'practitioner'},
  {level: 8, id: 'in-rhythm'},
  {level: 12, id: 'keeper'},
  {level: 16, id: 'own-day'},
  {level: 20, id: 'self-mentor'},
  {level: 25, id: 'self-knower'},
  {level: 30, id: 'architect'},
  {level: 40, id: 'legend'},
] as const;
export type LevelTitle = (typeof LEVEL_TITLES)[number]['id'];

/** Accent colours (themes) that open with a level; the others are there from the start. */
export const LEVEL_ACCENTS: Partial<Record<ThemePreset, number>> = {
  teal: 5,
  gold: 10,
  crimson: 15,
  aurora: 20,
};

export interface PlayerLevel extends LevelProgress {
  /** All the XP: achievements (archived ones too) and done quests. */
  xp: number;
  achievementXp: number;
  questXp: number;
  title: LevelTitle;
  /** The next title and the level it comes at; `null` — the last one is reached. */
  nextTitle: {level: number; id: LevelTitle} | null;
}

/** The title of a level. */
export function titleAt(level: number): LevelTitle {
  return (
    [...LEVEL_TITLES].reverse().find(t => level >= t.level)?.id ?? 'newcomer'
  );
}

export function nextTitleAfter(
  level: number,
): {level: number; id: LevelTitle} | null {
  const next = LEVEL_TITLES.find(t => t.level > level);
  return next ? {level: next.level, id: next.id} : null;
}

/** Whether an accent colour is open at a level. */
export function accentOpen(preset: ThemePreset, level: number): boolean {
  return level >= (LEVEL_ACCENTS[preset] ?? 0);
}

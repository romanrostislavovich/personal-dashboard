export const ACHIEVEMENT_RARITIES = [
  'common',
  'rare',
  'epic',
  'legendary',
] as const;
export type AchievementRarity = (typeof ACHIEVEMENT_RARITIES)[number];

/** Experience for an unlocked achievement: the rarer, the more. */
export const RARITY_XP: Record<AchievementRarity, number> = {
  common: 10,
  rare: 25,
  epic: 50,
  legendary: 100,
};

export interface Achievement {
  /** `<metric>.<threshold>`, for example `diary.longest-streak.30`. */
  id: string;
  /** Source module (for grouping and the section title). */
  module: string;
  icon: string;
  title: string;
  description: string;
  rarity: AchievementRarity;
  xp: number;
  goal: number;
  /** Current metric value, no more than `goal`. */
  progress: number;
  /** `null` — not unlocked yet. */
  unlockedAt: string | null;
  /**
   * A surprise: until unlocked the server sends "???" as the title, the hint as the description
   * and no progress, so nothing (the page, the AI) can see what it is.
   */
  hidden: boolean;
  /**
   * Can no longer be earned (removed or its goal changed) but was unlocked: it stays, with its
   * XP, in the archive block of the page.
   */
  archived: boolean;
}

export interface LevelProgress {
  level: number;
  /** Experience earned within the current level. */
  xpInLevel: number;
  /** Experience needed to go from the current level to the next one. */
  xpForNext: number;
}

/**
 * Level from total experience. Going from level L to L+1 takes `100 × L` XP,
 * so early levels come quickly and later ones take real effort.
 */
export function levelFromXp(xp: number): LevelProgress {
  let level = 1;
  let rest = Math.max(0, Math.floor(xp));
  while (rest >= 100 * level) {
    rest -= 100 * level;
    level++;
  }
  return {level, xpInLevel: rest, xpForNext: 100 * level};
}

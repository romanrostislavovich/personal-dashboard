import {z} from 'zod';
import {LocalDate} from './local-date';

/*
 * Quests (docs/proposals/quests-and-achievements.md): small goals with a window — today, this
 * week — made by the server from templates and the owner's own numbers. A quest that is not done
 * quietly expires: it costs nothing and is never shown as a failure.
 */

export const QUEST_KINDS = ['daily', 'weekly'] as const;
export type QuestKind = (typeof QUEST_KINDS)[number];

export const QUEST_STATUSES = ['active', 'done', 'expired', 'skipped'] as const;
export type QuestStatus = (typeof QUEST_STATUSES)[number];

/** Easy — the owner's usual, normal — a bit more, hard — noticeably more (never above the best). */
export const QUEST_DIFFICULTIES = ['easy', 'normal', 'hard'] as const;
export type QuestDifficulty = (typeof QUEST_DIFFICULTIES)[number];

/** How many quests of a kind are given at once. */
export const QUEST_COUNTS: Record<QuestKind, number> = {daily: 3, weekly: 2};

/** XP of a done quest: less than an achievement of the same effort (RARITY_XP). */
export const QUEST_XP: Record<QuestKind, Record<QuestDifficulty, number>> = {
  daily: {easy: 4, normal: 6, hard: 8},
  weekly: {easy: 12, normal: 16, hard: 24},
};

/**
 * Minutes a done quest adds to the limit of games on the day it is done (Activity), at most
 * QUEST_GAME_MINUTES_CAP a day — on top of the minutes for tasks, which are counted apart.
 */
export const QUEST_GAME_MINUTES: Record<QuestKind, number> = {
  daily: 10,
  weekly: 20,
};
export const QUEST_GAME_MINUTES_CAP = 30;

/** Today in quests, for the evening summary: done of given, their XP and game minutes. */
export interface QuestDay {
  done: number;
  total: number;
  xp: number;
  gameMinutes: number;
}

export interface Quest {
  id: string;
  templateId: string;
  /** The section it is about (grouping, the switch in the settings). */
  module: string;
  kind: QuestKind;
  icon: string;
  title: string;
  description: string;
  difficulty: QuestDifficulty;
  /** Counted from the section's daily number over the window. */
  progress: number;
  target: number;
  /** `below`: done when the number stays at or under the target to the end of the window. */
  direction: 'up' | 'below';
  xp: number;
  status: QuestStatus;
  startsOn: LocalDate;
  endsOn: LocalDate;
  completedAt: string | null;
  /** A rest quest, offered instead of the others when the owner is overloaded. */
  rest: boolean;
}

export interface QuestsOverview {
  enabled: boolean;
  /** The active quests and the ones finished in the current windows. */
  quests: Quest[];
  /** All the XP of done quests (it goes into the level). */
  xp: number;
  /** Today's quests can be swapped once a day. */
  rerollAvailable: boolean;
  /** A gentle day: today's quests wait. */
  paused: boolean;
  /** The overload signal is high: only rest quests are given. */
  overload: boolean;
}

/** `POST /api/quests/reroll`: how many new quests came (0 — nothing to swap to, nothing changed). */
export interface QuestReroll {
  swapped: number;
}

export interface QuestSettings {
  enabled: boolean;
  /** The assistant picks the quests (the light-task connection); off — the rules do. */
  ai: boolean;
  /** Sections whose quests are not given. */
  offModules: string[];
  /** Every section that has quests, for the switches. */
  modules: string[];
}

export const questSettingsInputSchema = z.object({
  enabled: z.boolean(),
  ai: z.boolean(),
  offModules: z.array(z.string().min(1).max(40)).max(50),
});
export type QuestSettingsInput = z.infer<typeof questSettingsInputSchema>;

import {QuestKind} from '@pd/contracts';
import {LocalizedText} from '../i18n/locale';

/**
 * What a quest can be: a section registers its templates in `onModuleInit`, next to its
 * achievements (see the `quest-design` skill). The server picks templates and fills in the target
 * from the owner's own numbers; a template never invents an objective the data cannot check.
 *
 * ```ts
 * quests.register({
 *   id: 'diary.write',
 *   module: 'diary',
 *   metric: 'diary.words',
 *   count: 'days',
 *   ...
 * });
 * ```
 */
export interface QuestTemplate {
  /** Unique, prefixed with the module id. */
  id: string;
  /** Web module id: grouping and the switch in the settings. */
  module: string;
  kinds: QuestKind[];
  /** A Links daily number (`LinksService.dailyMetric`), the section's id first. */
  metric: string;
  /**
   * How the days of the window make the progress: `sum` — the numbers added up; `days` — the
   * days with a number above zero. A daily quest of `days` is "do it today" (target 1).
   */
  count: 'sum' | 'days';
  /**
   * `below` — keep the number at or under the target (a quiet evening): judged once the window
   * is over, and only on days the number is known.
   */
  direction?: 'up' | 'below';
  /** A fixed target instead of one from the owner's usual (for `below` and for "do it once"). */
  fixed?: Partial<Record<QuestKind, number>>;
  /** The target is rounded to it (500 steps, a quarter of an hour). */
  step: number;
  /** The smallest target worth giving. */
  min: number;
  /** About work or productivity: at least one quest of a set is not. */
  work?: boolean;
  /** A rest or recovery quest: the only kind given when the owner is overloaded. */
  rest?: boolean;
  icon: string;
  title: LocalizedText;
  /** `{target}` is replaced with the target, formatted for the owner's language. */
  description: Partial<Record<QuestKind, LocalizedText>>;
}

/** A section that can tell the day is one without quests: a gentle day (Psychology). */
export interface QuestPauseSource {
  module: string;
  paused(userId: string, day: string): Promise<boolean>;
}

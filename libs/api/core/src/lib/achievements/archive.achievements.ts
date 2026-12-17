import {RetiredAchievement} from './achievement-metric';
import retired from './retired-achievements.json';

/**
 * Achievements that were removed or whose goal changed. An unlock is stored by id
 * (`<metric>.<goal>`), so without this list a removed achievement would vanish from the page
 * and take its XP from the level. When you remove a tier or change its goal, move the old one
 * to `retired-achievements.json` with its texts and the rarity it had (the `quest-design` skill).
 *
 * An unlock found neither among the metrics nor here still shows in the archive, with a general
 * title and common rarity.
 */
export const RETIRED_ACHIEVEMENTS = retired as RetiredAchievement[];

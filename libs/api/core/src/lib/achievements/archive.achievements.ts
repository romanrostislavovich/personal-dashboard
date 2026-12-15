import {RetiredAchievement} from './achievement-metric';

/**
 * Achievements that were removed or whose goal changed. An unlock is stored by id
 * (`<metric>.<goal>`), so without this list a removed achievement would vanish from the page
 * and take its XP from the level. When you remove a tier or change its goal, move the old one
 * here with its texts and rarity (the `quest-design` skill).
 *
 * An unlock found neither among the metrics nor here still shows in the archive, with a general
 * title and common rarity.
 */
export const RETIRED_ACHIEVEMENTS: RetiredAchievement[] = [];

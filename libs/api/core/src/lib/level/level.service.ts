import {Injectable, OnModuleInit} from '@nestjs/common';
import {levelFromXp, nextTitleAfter, PlayerLevel, titleAt} from '@pd/contracts';
import {AchievementsService} from '../achievements/achievements.service';
import {MorningDigestService} from '../ai/morning-digest.service';
import {coreMessages} from '../i18n/core.messages';
import {QuestsService} from '../quests/quests.service';

/**
 * The player level, counted on the server (stage 4 of docs/proposals/quests-and-achievements.md):
 * the XP of every unlocked achievement (archived ones too) and of every done quest, the title
 * it gives. A new level is told only in the morning digest (the owner's choice): its facts change
 * when the level does, and the digest tells only what changed. Today's quests go there too.
 */
@Injectable()
export class LevelService implements OnModuleInit {
  constructor(
    private readonly achievements: AchievementsService,
    private readonly quests: QuestsService,
    private readonly digest: MorningDigestService,
  ) {}

  onModuleInit(): void {
    this.digest.register({
      id: 'achievements.level',
      module: 'achievements',
      description:
        "The user's player level (from achievements and quests) and its title in both " +
        'languages (use the one of the digest). It is here only when it changed: congratulate on ' +
        'the new level in one warm line, with the title — but only when `previous` has a lower ' +
        'level; with `previous` null it is the first digest that knows the level: say nothing ' +
        'of it.',
      collect: async userId => {
        // Both languages: a change of the language is not a new level.
        const {level, title} = await this.level(userId);
        return {
          level,
          title: {
            en: coreMessages('en').levelTitles[title],
            ru: coreMessages('ru').levelTitles[title],
          },
        };
      },
    });
    this.digest.register({
      id: 'achievements.quests',
      module: 'achievements',
      description:
        "Today's quests (small goals from the user's own usual numbers): title, what to do. " +
        'Name them in one short line as an invitation, never as a duty; a quest may be skipped.',
      collect: async userId => {
        // Early: an owner whose digest comes before the quests' first hour gets them in it.
        const overview = await this.quests.overview(userId, {early: true});
        const today = overview.quests.filter(
          q => q.kind === 'daily' && q.status === 'active',
        );
        return overview.enabled && !overview.paused && today.length
          ? today.map(({title, description}) => ({title, description}))
          : null;
      },
    });
  }

  async level(userId: string): Promise<PlayerLevel> {
    const [achievementXp, questXp] = await Promise.all([
      this.achievements.unlockedXp(userId),
      this.quests.doneXp(userId),
    ]);
    const xp = achievementXp + questXp;
    const progress = levelFromXp(xp);
    return {
      ...progress,
      xp,
      achievementXp,
      questXp,
      title: titleAt(progress.level),
      nextTitle: nextTitleAfter(progress.level),
    };
  }
}

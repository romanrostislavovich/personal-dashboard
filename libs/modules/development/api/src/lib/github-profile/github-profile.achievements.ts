import {Injectable, OnModuleInit} from '@nestjs/common';
import {
  AchievementsService,
  achievementTiers,
  AchievementTierTuple,
} from '@pd/api-core';
import {GithubProfileService} from './github-profile.service';

type Totals = Awaited<ReturnType<GithubProfileService['totals']>>;

/** GitHub account achievements: commits, pull requests and reviews — what one does, not who follows. */
@Injectable()
export class GithubProfileAchievements implements OnModuleInit {
  constructor(
    private readonly achievements: AchievementsService,
    private readonly profiles: GithubProfileService,
  ) {}

  onModuleInit(): void {
    this.registerContributions();
    this.registerStreaks();
    this.registerCollaboration();
  }

  /** How much was done in total and in the best day. */
  private registerContributions(): void {
    this.total('development.commits', 'commits', [
      [
        100,
        '💾',
        {en: 'Committed', ru: 'Закоммитил'},
        {en: '100 commits', ru: '100 коммитов'},
      ],
      [
        1000,
        '📚',
        {en: 'Long history', ru: 'Длинная история'},
        {en: '1,000 commits', ru: '1 000 коммитов'},
      ],
      [
        5000,
        '🏛️',
        {en: 'git log --all', ru: 'git log --all'},
        {en: '5,000 commits', ru: '5 000 коммитов'},
      ],
    ]);
  }

  /** Days in a row with a contribution. */
  private registerStreaks(): void {}

  /** Working with other people's code and being noticed. */
  private registerCollaboration(): void {
    this.total('development.pull-requests', 'pullRequests', [
      [
        10,
        '🔀',
        {en: 'Pull request, please', ru: 'Примите PR'},
        {en: '10 pull requests', ru: '10 пулл-реквестов'},
      ],
      [
        50,
        '🧩',
        {en: 'Contributor', ru: 'Контрибьютор'},
        {en: '50 pull requests', ru: '50 пулл-реквестов'},
      ],
      [
        200,
        '🏗️',
        {en: 'Pull request machine', ru: 'Машина пулл-реквестов'},
        {en: '200 pull requests', ru: '200 пулл-реквестов'},
      ],
    ]);
    this.total('development.reviews', 'reviews', [
      [
        10,
        '👀',
        {en: 'Second pair of eyes', ru: 'Вторая пара глаз'},
        {en: '10 code reviews', ru: '10 код-ревью'},
      ],
      [
        50,
        '🔍',
        {en: 'Reviewer', ru: 'Ревьюер'},
        {en: '50 code reviews', ru: '50 код-ревью'},
      ],
      [
        200,
        '🧐',
        {en: 'LGTM', ru: 'LGTM'},
        {en: '200 code reviews', ru: '200 код-ревью'},
      ],
    ]);
  }

  /** A metric that is a sum over all years. */
  private total(
    id: string,
    field: keyof Totals,
    tiers: AchievementTierTuple[],
  ): void {
    this.achievements.register({
      id,
      module: 'development',
      measure: async userId => (await this.profiles.totals(userId))[field],
      tiers: achievementTiers(...tiers),
    });
  }
}

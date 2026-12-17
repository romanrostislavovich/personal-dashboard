import {Injectable, OnModuleInit} from '@nestjs/common';
import {
  AchievementsService,
  achievementTiers,
  AchievementTierTuple,
} from '@pd/api-core';
import {SoundcloudStats} from '@pd/contracts';
import {SoundcloudService} from './soundcloud.service';

/** Achievements of an author on SoundCloud: the tracks published (listeners are other people's doing). */
@Injectable()
export class SoundcloudAchievements implements OnModuleInit {
  constructor(
    private readonly achievements: AchievementsService,
    private readonly soundcloud: SoundcloudService,
  ) {}

  onModuleInit(): void {
    this.metric('music.soundcloud-tracks', stats => stats.tracks.length, [
      [
        1,
        '🎙️',
        {en: 'Debut', ru: 'Дебют'},
        {
          en: 'A track published on SoundCloud',
          ru: 'Опубликован трек на SoundCloud',
        },
      ],
      [
        10,
        '💽',
        {en: 'Discography', ru: 'Дискография'},
        {en: '10 tracks on SoundCloud', ru: '10 треков на SoundCloud'},
      ],
      [
        50,
        '🗄️',
        {en: 'An archive of mixes', ru: 'Архив миксов'},
        {en: '50 tracks on SoundCloud', ru: '50 треков на SoundCloud'},
      ],
    ]);
  }

  private metric(
    id: string,
    value: (stats: SoundcloudStats) => number,
    tiers: AchievementTierTuple[],
  ): void {
    this.achievements.register({
      id,
      module: 'music',
      measure: async userId => {
        const stats = await this.soundcloud.stats(userId);
        return stats ? value(stats) : 0;
      },
      tiers: achievementTiers(...tiers),
    });
  }
}

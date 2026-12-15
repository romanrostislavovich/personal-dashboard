import {Injectable, OnModuleInit} from '@nestjs/common';
import {QuestsService} from '@pd/api-core';

/** Diary quests: only the fact of an entry (its words count), never what is written. */
@Injectable()
export class DiaryQuests implements OnModuleInit {
  constructor(private readonly quests: QuestsService) {}

  onModuleInit(): void {
    this.quests.register({
      id: 'diary.write',
      module: 'diary',
      kinds: ['daily', 'weekly'],
      metric: 'diary.words',
      count: 'days',
      step: 1,
      min: 1,
      icon: '📔',
      title: {en: 'A few lines', ru: 'Пара строк'},
      description: {
        daily: {
          en: 'Write in the diary today, even one line',
          ru: 'Напиши в дневник сегодня — хоть одну строку',
        },
        weekly: {
          en: 'Days with a diary entry this week: {target}',
          ru: 'Дней с записью в дневнике на этой неделе: {target}',
        },
      },
    });
  }
}

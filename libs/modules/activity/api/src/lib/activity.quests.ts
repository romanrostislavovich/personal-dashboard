import {Injectable, OnModuleInit} from '@nestjs/common';
import {QuestsService} from '@pd/api-core';

/**
 * Activity quests: focus, never hours at the computer (more of those is not better), and a quiet
 * evening without the phone as a rest quest.
 */
@Injectable()
export class ActivityQuests implements OnModuleInit {
  constructor(private readonly quests: QuestsService) {}

  onModuleInit(): void {
    this.quests.register({
      id: 'activity.focus',
      module: 'activity',
      kinds: ['daily', 'weekly'],
      metric: 'activity.focus',
      count: 'sum',
      step: 0.25,
      min: 0.5,
      work: true,
      icon: '🎯',
      title: {en: 'Deep work', ru: 'Глубокая работа'},
      description: {
        daily: {
          en: 'Hours in focus sessions today: {target}',
          ru: 'Часов в фокус-сессиях сегодня: {target}',
        },
        weekly: {
          en: 'Hours in focus sessions this week: {target}',
          ru: 'Часов в фокус-сессиях за неделю: {target}',
        },
      },
    });
    this.quests.register({
      id: 'activity.quiet-night',
      module: 'activity',
      kinds: ['daily'],
      metric: 'activity.phone.night',
      count: 'sum',
      direction: 'below',
      fixed: {daily: 0.25},
      step: 0.25,
      min: 0,
      rest: true,
      icon: '🌙',
      title: {en: 'A quiet night', ru: 'Тихая ночь'},
      description: {
        daily: {
          en: 'At most {target} h on the phone at night',
          ru: 'Не больше {target} ч в телефоне ночью',
        },
      },
    });
  }
}

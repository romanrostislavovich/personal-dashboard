import {Injectable, OnModuleInit} from '@nestjs/common';
import {QuestsService} from '@pd/api-core';

/**
 * Health quests from the band: steps, sleep and a minute to breathe — all of them rest and care.
 * Nothing about medications, illnesses or the body's own numbers (a pulse, stress) as goals.
 */
@Injectable()
export class HealthQuests implements OnModuleInit {
  constructor(private readonly quests: QuestsService) {}

  onModuleInit(): void {
    this.quests.register({
      id: 'health.steps',
      module: 'health',
      kinds: ['daily', 'weekly'],
      metric: 'health.band.steps',
      count: 'sum',
      step: 500,
      min: 2000,
      rest: true,
      icon: '🚶',
      title: {en: 'A walk', ru: 'Прогулка'},
      description: {
        daily: {en: 'Steps today: {target}', ru: 'Шагов за сегодня: {target}'},
        weekly: {
          en: 'Steps this week: {target}',
          ru: 'Шагов за неделю: {target}',
        },
      },
    });
    this.quests.register({
      id: 'health.sleep',
      module: 'health',
      kinds: ['daily'],
      metric: 'health.band.sleep',
      count: 'sum',
      step: 0.25,
      min: 6,
      rest: true,
      icon: '😴',
      title: {en: 'A good night', ru: 'Хорошая ночь'},
      description: {
        daily: {
          en: 'Sleep at least {target} h (the night before today counts)',
          ru: 'Поспать не меньше {target} ч (считается ночь перед сегодняшним днём)',
        },
      },
    });
    this.quests.register({
      id: 'health.breathe',
      module: 'health',
      kinds: ['daily', 'weekly'],
      metric: 'health.band.mindfulness',
      count: 'days',
      step: 1,
      min: 1,
      rest: true,
      icon: '🫁',
      title: {en: 'Breathe', ru: 'Выдохнуть'},
      description: {
        daily: {
          en: 'A breathing or mindfulness session on the band today',
          ru: 'Дыхательная или медитативная сессия на браслете сегодня',
        },
        weekly: {
          en: 'Days with a breathing session this week: {target}',
          ru: 'Дней с дыхательной сессией на этой неделе: {target}',
        },
      },
    });
  }
}

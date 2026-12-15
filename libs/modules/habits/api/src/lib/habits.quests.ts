import {Injectable, OnModuleInit} from '@nestjs/common';
import {QuestsService} from '@pd/api-core';

/**
 * Habits quests: only the habits to build (`habits.kept`, see habits.links.ts). A habit to quit
 * or cut down is never a quest: a slip must not read as a failed one.
 */
@Injectable()
export class HabitsQuests implements OnModuleInit {
  constructor(private readonly quests: QuestsService) {}

  onModuleInit(): void {
    this.quests.register({
      id: 'habits.kept',
      module: 'habits',
      kinds: ['daily', 'weekly'],
      metric: 'habits.kept',
      count: 'sum',
      step: 1,
      min: 1,
      icon: '🌱',
      title: {en: 'Small steps', ru: 'Маленькие шаги'},
      description: {
        daily: {
          en: 'Habits kept today: {target}',
          ru: 'Привычек отмечено сегодня: {target}',
        },
        weekly: {
          en: 'Habit marks this week: {target}',
          ru: 'Отметок привычек за неделю: {target}',
        },
      },
    });
  }
}

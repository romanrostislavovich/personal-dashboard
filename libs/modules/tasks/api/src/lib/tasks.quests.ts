import {Injectable, OnModuleInit} from '@nestjs/common';
import {QuestsService} from '@pd/api-core';

/** Tasks quests: tasks done, a little over the owner's own usual. */
@Injectable()
export class TasksQuests implements OnModuleInit {
  constructor(private readonly quests: QuestsService) {}

  onModuleInit(): void {
    this.quests.register({
      id: 'tasks.done',
      module: 'tasks',
      kinds: ['daily', 'weekly'],
      metric: 'tasks.done',
      count: 'sum',
      step: 1,
      min: 1,
      work: true,
      icon: '✅',
      title: {en: 'Off the list', ru: 'Вычеркнуть из списка'},
      description: {
        daily: {
          en: 'Tasks done today: {target}',
          ru: 'Задач сделано сегодня: {target}',
        },
        weekly: {
          en: 'Tasks done this week: {target}',
          ru: 'Задач сделано за неделю: {target}',
        },
      },
    });
  }
}

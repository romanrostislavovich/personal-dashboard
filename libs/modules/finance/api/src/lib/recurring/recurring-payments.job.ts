import {Injectable, OnModuleInit} from '@nestjs/common';
import {
  forEachUser,
  NotificationsService,
  SchedulerService,
  UsersService,
} from '@pd/api-core';
import {financeMessages} from '../finance.messages';
import {RecurringPaymentsService} from './recurring-payments.service';
import {SubscriptionsService} from './subscriptions.service';

/** At 08:00 on each user's own clock makes the recurring payments whose charge day has come and warns of trials. */
@Injectable()
export class RecurringPaymentsJob implements OnModuleInit {
  constructor(
    private readonly scheduler: SchedulerService,
    private readonly users: UsersService,
    private readonly payments: RecurringPaymentsService,
    private readonly notifications: NotificationsService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  onModuleInit(): void {
    this.scheduler.register({
      name: 'finance.recurring-payments',
      // Every hour: each user is reached at 08:00 on their own clock.
      cron: '0 * * * *',
      handler: () => this.run(),
    });
  }

  async run(): Promise<void> {
    await forEachUser(
      'finance.recurring-payments',
      await this.users.atLocalHour(8),
      async user => {
        await this.subscriptions.remindTrials(user.id);
        await this.subscriptions.remindDates(user.id);
        const charged = await this.payments.chargeDue(user.id);
        if (charged.length === 0) {
          return;
        }
        const text = financeMessages(user.locale);
        await this.notifications.send(user.id, {
          title: text.chargedTitle,
          body: text.chargedBody(charged),
          source: 'finance',
        });
      },
    );
  }
}

import {Inject, Injectable, OnModuleInit} from '@nestjs/common';
import {
  achievementTiers,
  AchievementsService,
  DB,
  Database,
} from '@pd/api-core';
import {count, eq} from 'drizzle-orm';
import {monitors} from './monitoring.schema';

/** Monitoring achievements: how many addresses are watched (uptime is the sites' doing, not yours). */
@Injectable()
export class MonitoringAchievements implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly achievements: AchievementsService,
  ) {}

  onModuleInit(): void {
    this.achievements.register({
      id: 'monitoring.monitors',
      module: 'monitoring',
      measure: userId => this.monitorCount(userId),
      tiers: achievementTiers(
        [
          3,
          '🛰️',
          {en: 'Watchtower', ru: 'Дозорный'},
          {en: '3 monitored addresses', ru: '3 адреса под мониторингом'},
        ],
        [
          10,
          '📡',
          {en: 'Lighthouse keeper', ru: 'Смотритель маяка'},
          {en: '10 monitored addresses', ru: '10 адресов под мониторингом'},
        ],
      ),
    });
  }

  /**
   * For each monitor — days since the last failed check (or since it was added),
   * and the result is the worst of the monitors. No monitors — 0.
   */

  private async monitorCount(userId: string): Promise<number> {
    const [row] = await this.db
      .select({value: count()})
      .from(monitors)
      .where(eq(monitors.userId, userId));
    return row?.value ?? 0;
  }
}

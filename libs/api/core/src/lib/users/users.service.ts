import {Inject, Injectable} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {zonedDateTime} from '@pd/contracts';
import {asc, eq} from 'drizzle-orm';
import {AppConfig} from '../config/env';
import {DB, Database} from '../database/database.module';
import {UserRow, users} from './users.schema';

@Injectable()
export class UsersService {
  constructor(
    @Inject(DB) private readonly db: Database,
    @Inject(ConfigService) private readonly config: AppConfig,
  ) {}

  async findById(id: string): Promise<UserRow | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async findByEmail(email: string): Promise<UserRow | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()));
    return user;
  }

  async findByTelegramChatId(chatId: string): Promise<UserRow | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.telegramChatId, chatId));
    return user;
  }

  /** Used by background jobs that iterate over all users. */
  findAll(): Promise<UserRow[]> {
    return this.db.select().from(users);
  }

  /**
   * The first user — the one who runs the instance. Hears about the instance itself (backups,
   * sync) and sees sync conflicts of rows that belong to no user.
   */
  async owner(): Promise<UserRow | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .orderBy(asc(users.createdAt))
      .limit(1);
    return user;
  }

  /**
   * The sections the user hid (Settings → Appearance): out of the menu, the digest and the
   * notifications. The account's layout — a device may hide more for itself only.
   */
  hiddenSections(user: Pick<UserRow, 'layout'> | undefined): string[] {
    return user?.layout?.layout.hiddenSections ?? [];
  }

  /**
   * The zone the user lives in, as they chose it in Settings → Profile; until they have, the
   * server's own zone (APP_TIMEZONE). Everything about "today" and "at 9:00" for a user goes
   * through this — the server may stand anywhere.
   */
  timeZoneOf(user: Pick<UserRow, 'timeZone'> | undefined): string {
    return user?.timeZone ?? this.config.get('APP_TIMEZONE', {infer: true});
  }

  /**
   * The users whose own clock now shows this hour (and this weekday, 0 — Sunday): a job run at
   * the start of every hour reaches each user at their hour, wherever they live.
   */
  async atLocalHour(
    hour: number,
    weekday?: number,
    at: Date = new Date(),
  ): Promise<UserRow[]> {
    return (await this.findAll()).filter(user => {
      const local = zonedDateTime(at, this.timeZoneOf(user));
      return (
        Number(local.time.slice(0, 2)) === hour &&
        (weekday === undefined ||
          new Date(`${local.date}T00:00:00Z`).getUTCDay() === weekday)
      );
    });
  }

  async count(): Promise<number> {
    return this.db.$count(users);
  }

  async create(data: {
    email: string;
    passwordHash: string;
    displayName: string;
    locale: string;
  }): Promise<UserRow> {
    const [user] = await this.db
      .insert(users)
      .values({...data, email: data.email.toLowerCase()})
      .returning();
    return user;
  }

  async update(
    userId: string,
    changes: Partial<
      Pick<
        UserRow,
        | 'displayName'
        | 'locale'
        | 'passwordHash'
        | 'timeZone'
        | 'theme'
        | 'layout'
      >
    >,
  ): Promise<UserRow> {
    const [user] = await this.db
      .update(users)
      .set(changes)
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async setTelegramChatId(
    userId: string,
    chatId: string | null,
  ): Promise<void> {
    await this.db
      .update(users)
      .set({telegramChatId: chatId})
      .where(eq(users.id, userId));
  }
}

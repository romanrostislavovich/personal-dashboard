import {QuestDifficulty, QuestKind, QuestStatus} from '@pd/contracts';
import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import {users} from '../users/users.schema';

/**
 * Quests given to the owner. The texts are not stored: they come from the template
 * (`templateId`) in the owner's language, filled in with the target.
 */
export const quests = pgTable(
  'quests',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, {onDelete: 'cascade'}),
    templateId: text().notNull(),
    kind: text().$type<QuestKind>().notNull(),
    difficulty: text().$type<QuestDifficulty>().notNull(),
    target: real().notNull(),
    progress: real().notNull().default(0),
    xp: integer().notNull(),
    status: text().$type<QuestStatus>().notNull().default('active'),
    /** The window, in the owner's time zone, both days included. */
    startsOn: date({mode: 'string'}).notNull(),
    endsOn: date({mode: 'string'}).notNull(),
    /** Who picked it: the assistant or the rules. */
    pickedBy: text().$type<'ai' | 'rules'>().notNull(),
    createdAt: timestamp({withTimezone: true}).notNull().defaultNow(),
    completedAt: timestamp({withTimezone: true}),
  },
  table => [
    // One quest of a template per window: two checks at once cannot give it twice.
    // The kind too: a Monday has a daily and a weekly quest of one template starting on it.
    uniqueIndex().on(
      table.userId,
      table.kind,
      table.templateId,
      table.startsOn,
    ),
    index().on(table.userId, table.status),
  ],
);

/** The owner's quest settings; no row — the defaults (on, picked by the assistant). */
export const questSettings = pgTable('quest_settings', {
  userId: uuid()
    .primaryKey()
    .references(() => users.id, {onDelete: 'cascade'}),
  enabled: boolean().notNull().default(true),
  ai: boolean().notNull().default(true),
  offModules: text().array().notNull().default([]),
  /** The day today's quests were last swapped: once a day. */
  rerolledOn: date({mode: 'string'}),
});

import {Injectable, OnModuleInit} from '@nestjs/common';
import {AiService, NO_PARAMETERS, PERIOD_PARAMETERS} from '@pd/api-core';
import {diarySearchQuerySchema, diarySettingsSchema} from '@pd/contracts';
import {z} from 'zod';
import {DiaryService} from './diary.service';
import {diaryEntries, diarySettings} from './diary.schema';

/** Optional day; the model gets today's date from the system prompt. */
const DAY = {type: 'string', description: 'YYYY-MM-DD, today if omitted'};
const noteArgs = z.object({
  text: z.string().trim().min(1).max(10_000),
  day: z.iso.date().optional(),
});
const moodArgs = z.object({
  mood: z.number().int().min(1).max(5),
  day: z.iso.date().optional(),
});
const feelingArgs = z.object({
  feeling: z.enum(['energy', 'anxiety']),
  value: z.number().int().min(1).max(5),
  day: z.iso.date().optional(),
});
const replaceArgs = z.object({
  day: z.iso.date(),
  find: z.string().min(1),
  replaceWith: z.string().max(10_000),
});
const dayArgs = z.object({day: z.iso.date()});

/**
 * AI access to the diary: entries, search, statistics and settings;
 * notes, mood, corrections and deleting a day (assistant).
 */
@Injectable()
export class DiaryAiTools implements OnModuleInit {
  constructor(
    private readonly ai: AiService,
    private readonly diary: DiaryService,
  ) {}

  onModuleInit(): void {
    this.registerEntryTools();
    this.registerEditTools();
    this.registerSettingsTools();
  }

  /** Reading entries and statistics, adding notes and mood. */
  private registerEntryTools(): void {
    this.ai.registerTool({
      name: 'diary_entries',
      module: 'diary',
      description:
        'Diary entries for a period: date, mood 1–5, tags and text (markdown). ' +
        'For questions about past days, events, mood.',
      parameters: PERIOD_PARAMETERS,
      handler: (userId, args) =>
        this.diary.list(userId, {
          from: String(args['from']),
          to: String(args['to']),
        }),
    });

    this.ai.registerTool({
      name: 'diary_stats',
      module: 'diary',
      description:
        'Diary statistics: current and longest day streak, number of entries, whether there is an entry today, ' +
        'mood over 30 days, frequent tags.',
      parameters: NO_PARAMETERS,
      handler: userId => this.diary.stats(userId),
    });

    this.ai.registerTool({
      name: 'diary_add_note',
      module: 'diary',
      writes: true,
      undoTables: [diaryEntries],
      description:
        'Appends a note to the diary entry of a day (does not replace the text). ' +
        'Write it in the first person, as the user would; keep #hashtags if the user used them.',
      parameters: {
        type: 'object',
        properties: {
          text: {type: 'string', description: 'The note, markdown'},
          day: DAY,
        },
        required: ['text'],
      },
      handler: async (userId, args) => {
        const {text, day} = noteArgs.parse(args);
        const entry = await this.diary.appendNote(
          userId,
          day ?? (await this.diary.todayDate(userId)),
          text,
        );
        return {saved: true, day: entry?.day, content: entry?.content};
      },
    });

    this.ai.registerTool({
      name: 'diary_set_mood',
      module: 'diary',
      writes: true,
      undoTables: [diaryEntries],
      description:
        'Sets the mood of a day: 1 — awful, 2 — meh, 3 — okay, 4 — good, 5 — great.',
      parameters: {
        type: 'object',
        properties: {mood: {type: 'number', description: '1–5'}, day: DAY},
        required: ['mood'],
      },
      handler: async (userId, args) => {
        const {mood, day} = moodArgs.parse(args);
        const entry = await this.diary.setMood(
          userId,
          day ?? (await this.diary.todayDate(userId)),
          mood,
        );
        return {saved: true, day: entry?.day, mood: entry?.mood};
      },
    });
    this.ai.registerTool({
      name: 'diary_set_feeling',
      module: 'diary',
      writes: true,
      undoTables: [diaryEntries],
      description:
        'Records the evening check-in of a day next to the mood: energy (1 — none … 5 — ' +
        'plenty) or anxiety (1 — calm … 5 — very anxious). Only what the user said; never ' +
        'guessed from the text.',
      parameters: {
        type: 'object',
        properties: {
          feeling: {type: 'string', enum: ['energy', 'anxiety']},
          value: {type: 'number', description: '1–5'},
          day: DAY,
        },
        required: ['feeling', 'value'],
      },
      handler: async (userId, args) => {
        const {feeling, value, day} = feelingArgs.parse(args);
        const entry = await this.diary.setFeeling(
          userId,
          day ?? (await this.diary.todayDate(userId)),
          feeling,
          value,
        );
        return {
          saved: true,
          day: entry?.day,
          energy: entry?.energy,
          anxiety: entry?.anxiety,
        };
      },
    });
  }

  /** Finding text and correcting or deleting it. */
  private registerEditTools(): void {
    this.ai.registerTool({
      name: 'diary_search',
      module: 'diary',
      description:
        'Finds diary entries containing the text (case-insensitive): day, mood, a snippet. ' +
        'For "when did I…" questions.',
      parameters: {
        type: 'object',
        properties: {
          query: {type: 'string', description: 'At least 2 characters'},
        },
        required: ['query'],
      },
      handler: (userId, args) =>
        this.diary.search(
          userId,
          diarySearchQuerySchema.parse({q: args['query']}).q,
        ),
    });

    this.ai.registerTool({
      name: 'diary_replace_text',
      module: 'diary',
      writes: true,
      undoTables: [diaryEntries],
      // It overwrites what the user wrote: they see what goes and what comes first.
      confirm: async (userId, args) => {
        const {day, find, replaceWith} = replaceArgs.parse(args);
        const entry = await this.diary.get(userId, day);
        const occurrences = entry ? entry.content.split(find).length - 1 : 0;
        if (!entry || occurrences === 0) {
          throw new Error(
            'The fragment is not in this entry — copy it exactly from diary_entries',
          );
        }
        return {
          day,
          occurrences,
          find: find.slice(0, 500),
          replaceWith: replaceWith.slice(0, 500),
        };
      },
      description:
        "Corrects a day's entry: replaces every occurrence of an exact fragment " +
        '(copy it from diary_entries). An empty replaceWith removes the fragment.',
      parameters: {
        type: 'object',
        properties: {
          day: {type: 'string', description: 'YYYY-MM-DD'},
          find: {type: 'string', description: 'Exact text from the entry'},
          replaceWith: {type: 'string'},
        },
        required: ['day', 'find', 'replaceWith'],
      },
      handler: async (userId, args) => {
        const {day, find, replaceWith} = replaceArgs.parse(args);
        const entry = await this.diary.get(userId, day);
        const occurrences = entry ? entry.content.split(find).length - 1 : 0;
        if (!entry || occurrences === 0) {
          throw new Error(
            'The fragment is not in this entry — copy it exactly from diary_entries',
          );
        }
        const content = entry.content.split(find).join(replaceWith);
        if (!content.trim() && entry.mood === null) {
          // Saving would delete the entry — that needs the user's confirmation.
          throw new Error(
            'This would empty the entry — use diary_delete_entry instead',
          );
        }
        const saved = await this.diary.save(userId, day, {
          content,
          mood: entry.mood,
        });
        return {replaced: occurrences, day, content: saved?.content ?? ''};
      },
    });

    this.ai.registerTool({
      name: 'diary_delete_entry',
      module: 'diary',
      writes: true,
      undoTables: [diaryEntries],
      confirm: async (userId, args) => {
        const entry = await this.diary.get(userId, dayArgs.parse(args).day);
        if (!entry) {
          throw new Error('There is no entry for this day');
        }
        return {
          day: entry.day,
          mood: entry.mood,
          content: entry.content.slice(0, 500),
        };
      },
      description: "Deletes a whole day's entry: text and mood (photos stay).",
      parameters: {
        type: 'object',
        properties: {day: {type: 'string', description: 'YYYY-MM-DD'}},
        required: ['day'],
      },
      handler: (userId, args) =>
        this.diary.remove(userId, dayArgs.parse(args).day),
    });
  }

  /** Diary settings. */
  private registerSettingsTools(): void {
    this.ai.registerTool({
      name: 'diary_settings',
      module: 'diary',
      description:
        'Diary settings: evening reminder at 21:00, AI summary of the week on Sundays, ' +
        'template for a new day.',
      parameters: NO_PARAMETERS,
      handler: userId => this.diary.getSettings(userId),
    });

    this.ai.registerTool({
      name: 'diary_update_settings',
      module: 'diary',
      writes: true,
      undoTables: [diarySettings],
      description: 'Changes diary settings; pass only the ones to change.',
      parameters: {
        type: 'object',
        properties: {
          eveningReminder: {type: 'boolean'},
          weeklySummary: {type: 'boolean'},
          template: {type: 'string', description: 'null — no template'},
        },
      },
      handler: async (userId, args) => {
        const current = await this.diary.getSettings(userId);
        return this.diary.saveSettings(
          userId,
          diarySettingsSchema.parse({...current, ...args}),
        );
      },
    });
  }
}

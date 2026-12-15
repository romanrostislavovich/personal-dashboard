import {QuestKind} from '@pd/contracts';
import {z} from 'zod';
import {QuestCandidate} from './quest-rules';

/*
 * The assistant's part in quests: it only picks from the candidates the rules have already
 * worked out (template ids, numbers), it never writes an objective. Only ids and numbers go out —
 * no texts, no names, nothing a section keeps (docs/ai-stack.md).
 */

export const QUEST_PICK_INSTRUCTION = [
  'You pick quests for a personal dashboard: small goals for today or this week.',
  'Pick exactly `count` ids from `candidates`. Rules: different modules; at least one',
  'candidate with work=false; prefer variety against `givenLastTime`; on a weekend prefer',
  'rest and personal life over work; never pick more than one work candidate on a weekend.',
  'Answer with JSON only: {"picks": ["<id>", ...]}.',
].join(' ');

const answerSchema = z.object({picks: z.array(z.string()).max(10)});

/** What the assistant reads: ids, sections and numbers. */
export function questPickContent(
  kind: QuestKind,
  count: number,
  candidates: QuestCandidate[],
  context: {weekday: number; givenLastTime: string[]},
): string {
  return JSON.stringify({
    kind,
    count,
    weekend: context.weekday === 0 || context.weekday === 6,
    givenLastTime: context.givenLastTime,
    candidates: candidates.map(c => ({
      id: c.template.id,
      module: c.template.module,
      work: Boolean(c.template.work),
      usual: c.usual,
      target: c.target,
      difficulty: c.difficulty,
    })),
  });
}

/**
 * The ids the assistant picked, in its order, that are among the candidates; anything else in
 * the answer (an unknown id, prose around the JSON) is dropped. `[]` — nothing usable.
 */
export function parseQuestPicks(
  answer: string,
  candidates: QuestCandidate[],
): QuestCandidate[] {
  const json = answer.match(/\{[\s\S]*\}/)?.[0];
  if (!json) {
    return [];
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return [];
  }
  const result = answerSchema.safeParse(parsed);
  if (!result.success) {
    return [];
  }
  const byId = new Map(candidates.map(c => [c.template.id, c]));
  return [...new Set(result.data.picks)].flatMap(id => {
    const found = byId.get(id);
    return found ? [found] : [];
  });
}

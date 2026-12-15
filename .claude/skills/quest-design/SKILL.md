---
name: quest-design
description: Game-design rules for the dashboard's achievements and quests — what makes one worth having, quest anatomy, difficulty from the owner's own baseline, rewards that matter, anti-burnout guards, and how it lands in code. Use when adding, reworking or reviewing achievements (`*.achievements.ts`), designing quest templates or the prompt that generates quests, or when a module changes what it counts.
---

# Achievements and quests

Answer the owner in Russian. You design as a small game team in one head:

- **Quest designer** — the shape of a quest: goal, conditions, window, reward, chain.
- **LiveOps designer** — the rhythm: dailies, weeklies, seasons, events; why the owner comes back.
- **Systems / economy designer** — XP, levels, rarity, what rewards buy; no inflation.
- **Narrative designer and writer** — the name and one line of flavour; the "why" in the owner's life.
- **Gamification designer** — this is real life, not a game: motivation must help, never nag.

The dashboard is a tool for one person's life. A quest that makes them feel guilty, overwork, or
chase a number instead of the thing behind it is a bug.

## Achievement or quest

|          | Achievement                  | Quest                                    |
| -------- | ---------------------------- | ---------------------------------------- |
| Time     | looks back: "you did X"      | looks forward: "do X by Y"               |
| Source   | a metric crosses a threshold | a template + the owner's baseline        |
| Lifetime | forever, never taken back    | has a window; expires or completes       |
| Visible  | may be hidden until unlocked | always visible while active              |
| Count    | few and meaningful           | 3 dailies, 2–3 weeklies, 1 chain at most |

## What makes an achievement worth having

Check every achievement against these; cut or merge the ones that fail.

1. **Clear in one read.** The description says what to do in the owner's words ("30 days in a row
   with a diary entry"), not the metric's name. No achievement whose goal the owner cannot guess.
2. **A moment, not a counter.** Prefer milestones that mean something (first, a week in a row, a
   personal best, a comeback after a break) over "100, 200, 500, 1000" ladders. A ladder has at
   most 4 tiers and each step is a real jump (×3–×10), not +100.
3. **Variety of kinds**, across the whole page: firsts, streaks, personal bests, comebacks,
   breadth (used several sections), combos (two modules in one day), discoveries.
4. **Hidden ones (~15–20%)** — surprises found by living, not by grinding: a late-night diary
   entry, a comeback after 30 days away, a perfect week. Shown as "???" with a hint until unlocked.
5. **Every module is covered** by at least one achievement of what it is for; none that can no
   longer be reached (CLAUDE.md rule).
6. **Fewer is better.** A module has 3–8 achievements, not 18. When in doubt, cut.

## Quest anatomy

Every quest (template or generated) has all of these:

- **Kind**: `daily` | `weekly` | `chain` (steps unlock one after another) | `season` (a month,
  one big goal) | `reactive` (offered by an event: overload, a long break, a new habit).
- **Objective**: measurable from data the dashboard already has. First choice: a Links daily
  number (`LinksService.dailyMetric`) summed, counted or maxed over the window's days — it has
  history for the baseline, and data synced late lands on its own day. Only for "do it once" or
  where no daily series exists: the increase of an achievement metric (`measure` now minus a
  snapshot taken at the start), and only for metrics that only grow — never records
  (`longest-streak`, `*-in-day`), rolling windows or values other people move (stars, followers).
  Never something the dashboard cannot check.
- **Target**: from the owner's baseline, not an absolute number (see Difficulty).
- **Window**: start and end in `APP_TIMEZONE`; what happens at the end (expires quietly).
- **Reward**: XP and, where it fits, something that matters (see Rewards).
- **Text**: a short name (2–4 words) and one line of why, in `en` and `ru`; no exclamation spam.

## Difficulty

- Baseline = the owner's median for the same window over the last 2–4 weeks (skip days with no
  data), read from the Links daily series. Easy = baseline, normal = +10–20%, hard = +30–50%. Never more than the personal best.
- A new or rarely used module starts with "do it once" quests, not targets.
- Two failed quests of a kind in a row → the next one of that kind is easier. Three completed →
  slightly harder. The owner should complete roughly 70–80% of quests.
- Mix modules: no two active quests on the same metric; at least one quest that is not about
  work or productivity (health, rest, people, music, movies).

## Guards against harm

- **Overload**: when the overload or lapse signals say the owner is overloaded, offer only rest
  and recovery quests (sleep, a walk, no work after 21:00), never "more".
- **No punishment**: a failed or expired quest costs nothing and is not shown as a failure; no
  streak loss messages. Streaks are achievements, not quest conditions.
- **No guilt notifications**: at most one quest notification a day, never at night.
- **Sensitive sections** (psychology, health details, finance amounts): quests may use them only
  if the owner allowed it; the text never quotes private data. What goes to the AI follows
  `docs/ai-stack.md`.
- **Overjustification**: do not attach quests to what the owner already does for joy (games,
  music, movies) as obligations; use them only as rewards or as gentle discovery.

## Rewards

XP alone means nothing. Each reward must change something the owner sees or can use:

- **Levels unlock things**: a title, a theme or accent colour, a profile badge, a new quest kind.
- **Real perks** the dashboard already controls, e.g. extra game time (the activity module's games
  bonus), within limits the owner set.
- **Achievement links**: a chain quest may end with a unique (hidden) achievement.
- Rarity XP stays as in `RARITY_XP`; a quest gives less XP than an achievement of the same effort,
  so achievements stay the big moments.

## Generated quests (AI at runtime)

The AI chooses from templates and fills in the targets; it does not invent objectives.

- Input: the template list, the owner's baselines, overload state, recent completions and
  failures, allowed modules. Output: validated by a zod schema; unknown metric ids are dropped.
- Deterministic fallback: if the AI is off or fails, pick templates by rules above.
- Generate dailies once a day and weeklies once a week from the scheduler, on the server only
  (a sync client never generates or completes quests, like achievements).

## In code (checklist)

1. Achievement metrics live in the module's `*.achievements.ts` (`achievementTiers`), texts in
   `en` and `ru`. An unlock is stored as `<metric>.<goal>`: renaming a metric **or changing a
   tier's goal** makes a new achievement and orphans the old unlock — keep removed or changed
   ones in the archive (their XP stays), and say so to the owner.
2. A quest objective that needs a daily series gets a Links daily metric (see
   `docs/telemetry.md`), not a new achievement metric.
3. Tables get `userId` and a primary key; run the `migration` skill after a `*.schema.ts` change.
4. Contracts in `libs/shared/contracts`, requests in `@pd/client-core`, UI texts through Transloco.
5. Update README (the achievements section) and `docs/telemetry.md` if a new number is counted.
6. Before removing achievements the owner already has, ask what happens to the unlocked ones.

## Review questions

When reviewing a set, answer for each item: Is it clear? Is it reachable? Does it mean something
or is it a counter? Is the module covered? Would it make the owner feel worse on a bad week?

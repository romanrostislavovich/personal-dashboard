# Proposal: achievements rework and quests

Status: agreed with the owner on 2026-12-15; building in stages on `feat/quests-and-achievements`.
Design rules: the `quest-design` skill (`.claude/skills/quest-design/SKILL.md`).

## The problem

There are ~192 achievement metrics (~560 tiers). Most are "reach N" ladders, many are unclear,
some reward overwork (100 hours at night, 14 hours a day) or depend on other people (stars,
followers), weather has none, and none are hidden. XP and the level change nothing, so the
achievements run as a background process that gives no reason to do anything.

## Decisions

1. **Removed achievements** go to a collapsed "Archive" block; their XP stays and the level does
   not drop. A tier whose goal changes is a new achievement (`<metric>.<goal>`), so the old one
   goes to the archive too.
2. **Recount** only adds: it never takes an achievement back.
3. **Cut** to 3–8 achievements per module (~300 tiers), ladders of at most 4 tiers that jump
   ×3–×10, 15–20% hidden ("???" with a hint until unlocked).
4. **Quests show** on a "Quests" tab of the achievements page, a line in the home level widget,
   the morning digest and the evening summary. No separate notifications.
5. **At the start**: 3 dailies and 2 weeklies; rest-only reactive quests on overload. Chains and
   seasons unlock later with the level.
6. **Rewards**: XP into the common level (less than an achievement of the same effort), titles
   for levels, minutes of game time per quest up to the owner's cap (e.g. 30 a day).
7. **Sensitive sections**: allowed — wearable, "start" habits, the fact of a diary entry (not its
   text), tasks, focus, phone bedtime. Not allowed — psychology, medications, finance amounts,
   "quit" habits. Each section has a switch in the quest settings.
8. **AI**: the light-tasks connection (local model if set); only template ids, metric keys and
   baseline numbers go out, sections from `hiddenFromShared` are excluded. Without the AI the
   rules pick quests.
9. **Gentle day** hides the day's quests; an overload signal leaves only rest quests.
10. **Skip** any quest at any time without consequences; **reroll** once a day.
11. **Overwork achievements are removed.** Games keep 4–6 achievements; no quests about games,
    games only as a reward.

## How quests work

- `QuestsService` in the core (`libs/api/core/src/lib/quests/`); modules register quest
  templates next to their achievements.
- Objective: a Links daily number (`LinksService.dailyMetric`) summed, counted or maxed over the
  window; the increase of an achievement metric (snapshot at the start) only for "do it once".
- Target from the owner's median over 2–4 weeks: easy / +10–20% / +30–50%, never above the
  personal best; it adapts to recent completions and failures.
- The scheduler at 05:00 `APP_TIMEZONE` makes dailies, on Mondays weeklies; the AI picks
  templates and targets, the answer is checked by zod, unknown keys are dropped.
- Progress is checked together with achievements (hourly and after changes); an unfinished quest
  quietly expires. Only the server generates and completes quests (like achievements).
- The level is counted on the server from achievements, archived achievements and quests.

## Stages

1. Core of achievements: recount only adds, the archive, `hidden` and `hint`. ✔
2. Cut and rework the achievements module by module by the `quest-design` skill; weather gets
   its first ones; Links achievements move to the "life" group. ✔
3. Quests: tables, templates, generator with the rules fallback, the tab and the widget line. ✔
   Templates: diary (an entry), tasks done, focus hours, a quiet night without the phone, steps,
   sleep, a breathing session, habits kept (`habits.kept`, new). The quest XP already goes into
   the level on the page; the server-side level is stage 4. Weather got no achievements: it
   keeps no history of its own.
4. Rewards: titles, the server-side level, game minutes, digest and summary. ✔
   Owner's choices (2026-12-17): 10 game minutes a daily quest, 20 a weekly one, at most 30 a
   day, apart from the minutes for tasks; titles about the way of a life, no fantasy; the level
   also opens accent colours (teal 5, gold 10, crimson 15, aurora 20) and puts a badge at the
   avatar; a new level is told only in the morning digest.

## What else it touches

README (achievements section), `docs/roadmap.md`, `docs/telemetry.md`, `docs/architecture.md`,
`docs/sync.md`, the `core_achievements` AI tool (extended with quests, no new tool), the
demo (quests are made from the demo data by the same hourly job). No notification source:
quests send no notifications of their own (decision above), only the digest and the summary.

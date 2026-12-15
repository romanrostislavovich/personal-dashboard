# Achievements catalogue: before → after (stage 2)

Status: approved by the owner and built on 2026-12-15. Part of `quests-and-achievements.md`.
Rules: the `quest-design` skill. Names are the Russian titles as they are in the code.

**Legend.** ✅ keep as is · ✂️ keep, fewer tiers (the goals listed stay) · ❌ remove ·
🕵️ hidden ("???" + hint until unlocked) · 🆕 new (needs a new `measure`).
Everything removed or whose tiers are cut goes to the archive automatically: a script copies the
texts of the old tiers into `archive.achievements.ts`, so unlocked ones keep their XP.

## Home (core: dashboard, meta, sections)

| Metric                                          | Now              | After                                                         |
| ----------------------------------------------- | ---------------- | ------------------------------------------------------------- |
| dashboard.age                                   | 7, 30, 100, 365  | ✂️ 30 «Обжился», 365 «Первая годовщина»                       |
| dashboard.active-days                           | 10, 50, 150, 365 | ❌ duplicates the visit streak                                |
| dashboard.visit-streak                          | 7, 30, 100       | ✅                                                            |
| dashboard.integrations                          | 1, 3, 6          | ✅                                                            |
| dashboard.projects                              | 1, 5             | ✂️ 1                                                          |
| dashboard.telegram, dashboard.ai                | 1                | ✅                                                            |
| 🆕🕵️ dashboard.comeback                         | —                | 1 «С возвращением» — opened the dashboard after 30+ days away |
| achievements.unlocked, achievements.sections    | meta             | ✅ (they count the archive too)                               |
| ai.conversations, ai.actions                    | 10, 100          | ✅                                                            |
| dashboard.automations-fired                     | 10, 100, 1000    | ✅                                                            |
| security.two-factor, security.findings-resolved | 1 / 1, 10        | ✅                                                            |

## Life (Links moves here from "Home"; ids stay)

| Metric                                                                       | Now                 | After                                                                                   |
| ---------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------- |
| life.full-day                                                                | 1                   | ✅                                                                                      |
| overload-recovered                                                           | 1, 5                | ✅                                                                                      |
| lapse-kept                                                                   | 1, 10, 50           | ✂️ 1, 10                                                                                |
| experiments-done                                                             | 1, 3                | ✅                                                                                      |
| experiment-days                                                              | 10, 50              | ❌ part of experiments-done                                                             |
| automations                                                                  | 1, 5                | ✅                                                                                      |
| mood-insights                                                                | 1, 5                | ✅                                                                                      |
| project-sections                                                             | 3, 5                | ✅                                                                                      |
| project-pays                                                                 | 1                   | 🕵️                                                                                      |
| even-days                                                                    | 1, 10, 50           | 🕵️✂️ 1, 10                                                                              |
| in-window                                                                    | 1, 10, 50           | ✂️ 10                                                                                   |
| forecast-targets, own-questions                                              | 1 / 1, 5            | ✂️ 1 each                                                                               |
| 6 × `*-explored` (changes, doses, forecasts, rhythms, hours-after, insights) | 1–50 each, 17 tiers | ❌ clicks; 🆕 one «Исследователь себя»: 3 / 6 kinds of Links views opened               |
| 🆕🕵️ life.perfect-week                                                       | —                   | 1 «Идеальная неделя» — 7 days: the day's tasks done, a diary entry, the habit plan kept |

## Activity (25 → 7)

| Metric                                                                                           | Now             | After                                                          |
| ------------------------------------------------------------------------------------------------ | --------------- | -------------------------------------------------------------- |
| deep-work-hours                                                                                  | 1, 10, 100, 500 | ✅                                                             |
| focus sessions («Первый помидор»…)                                                               | 1, 25, 100, 500 | ✅                                                             |
| focus hours, focus streak                                                                        | 10, 100 / 5, 30 | ✅                                                             |
| focus-all-finished                                                                               | 1, 10, 50       | ✂️ 1, 10; 50 🕵️                                                |
| quiet-phone-days                                                                                 | 10, 50          | ✅                                                             |
| project-hours                                                                                    | 10, 100, 500    | ✅                                                             |
| 🆕🕵️ activity.rest-weekend                                                                       | —               | 1, 10 «Выходной» — a weekend day under an hour at the computer |
| hours, days, streak, apps, devices                                                               |                 | ❌ counters / "never rest"                                     |
| day-hours (14 «Иди спать»), development-day (8 «Кранч»), night-hours, weekend-hours, early-hours |                 | ❌ reward overwork                                             |
| development-hours                                                                                |                 | ❌ duplicates Development → coding hours                       |
| games, communication, browsing, media, office, design hours; focus-music                         |                 | ❌ counters; focus-music is a rolling year                     |

## Development (21 → 7)

| Metric                                                                                                           | Now                      | After                     |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------- |
| commits                                                                                                          | 100, 1000, 5000          | ✅                        |
| pull-requests                                                                                                    | 10, 50, 200, 1000        | ✂️ 10, 50, 200            |
| reviews                                                                                                          | 10, 50, 200              | ✅                        |
| repos                                                                                                            | 5, 15                    | ✅                        |
| coding-hours                                                                                                     | 10, 100, 500, 1000, 5000 | ✂️ 10, 100, 1000, 5000    |
| coding-languages                                                                                                 | 3, 5, 10                 | ✅ (10 🕵️)                |
| coding-streak                                                                                                    | 7, 30, 100               | ✂️ 7, 30                  |
| contributions, commits in a day, contribution streak, coding-days, coding-day (8, 12 h), coding-projects, issues |                          | ❌ duplicates / overwork  |
| followers, stars, forks, npm-weekly                                                                              |                          | ❌ other people move them |
| accounts: services, code lines of all accounts, all-accounts streak                                              |                          | ❌ duplicates             |

## Diary (8 → 6)

| Metric                  | Now             | After                                                   |
| ----------------------- | --------------- | ------------------------------------------------------- |
| entries, longest-streak | ladders         | ✂️ at most 4 tiers ×3–×10                               |
| check-ins               | 1, 30, 100      | ✅                                                      |
| great-days              | 10, 50          | ✅                                                      |
| words                   | 10 000, 100 000 | ✅                                                      |
| tags, marks, photos     |                 | ❌ counters                                             |
| 🆕🕵️ diary.comeback     | —               | 1 «Снова здесь» — an entry after 30+ days without one   |
| 🆕🕵️ diary.year-ago     | —               | 1 «Год спустя» — an entry on the date of one a year ago |

## Finance (9 → 5)

budget-months ✅, positive-months ✅, receipts ✅, wishes-bought ✅ (10 🕵️), months-tracked ✂️ to
4 tiers. ❌ transactions (counter), recurring («3 активных платежа» rewards subscriptions),
cost-sources, subscriptions-used (setup clicks).

## Games (33 → 6; only as a reward, no quests about games)

dota-wins ✂️ 10, 100, 1000 · dota-flawless 🕵️ 1 · steam-played ✅ 10, 50, 200 ·
steam-achievements ✅ · wow-points ✂️ 4 tiers · wow-capped ✅.
❌ every other Dota record (kills, GPM, damage, last hits, marathon, fast wins, heroes, matches,
turbo, ranked, streak, medal, years), WoW collections (mounts, pets, toys, quests, titles, kills,
alts, versions, forever, mythic), steam-hours, steam-favourites.

## Habits (8 → 7)

gym-visits ✂️ 1, 10, 100, 500 · gym-weeks ✅ · build-streak ✅ · build-weeks ✅ ·
weeks-within-limit ✅ · `<quit habit>-streak` ✂️ 7 tiers → 7, 30, 365, 1000 ·
clean-days-year ✂️ 100, 300.

## Health and the band (11 → 8)

emergency-card ✅ · summary-shared ✅ · intake-streak ✅ · diagnoses-taken-off ✅ ·
good-nights ✂️ 4 tiers · walking-days ✅ · mindful-minutes ✅ · reactions-noted ✅.
❌ band-days (wearing it is not a deed), intakes-taken (duplicates the streak), vaccinations.

## The rest

| Module         | After                                                                                                                                                                                                                                                                              |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Birthdays      | ✅ gift-ideas 1, 5; saved ✂️ 5, 20                                                                                                                                                                                                                                                 |
| Monitoring     | monitors ✅ 3, 10; ❌ uptime and days without failures (not effort)                                                                                                                                                                                                                |
| Movies         | ✅ all four; genres 12 🕵️                                                                                                                                                                                                                                                          |
| Music (16 → 5) | artists ✂️ 100, 500, 2000 · listening-days ✂️ 30, 365, 1000 · years ✂️ 1, 5, 10 · track-plays 🕵️ 50, 500 · soundcloud-tracks ✅ (own music). ❌ scrobbles, plays in a day, night plays, genres, tracks, albums, artist plays, listening streak, SoundCloud plays, followers, likes |
| Psychology     | ✅ checkin-months, events; 🆕🕵️ «Бережно к себе» — the first gentle day (asks you below)                                                                                                                                                                                           |
| Screenshots    | kept ✂️ 1, 100                                                                                                                                                                                                                                                                     |
| Tasks (13 → 8) | completed ✂️ 1, 100, 1000 · big-group-done 🕵️ · long-done ✂️ 1, 5, 20 · completed-in-day ✂️ 5, 10 · streak ✅ · on-time ✅ · no-open-loops ✅ (30 🕵️) · due-all-done ✅. ❌ groups-done, short-same-day, focus-hours (drops), urgent, reminders-done                               |
| Vault          | items ✂️ 10, 50                                                                                                                                                                                                                                                                    |
| VPN            | devices ✅; ❌ hours, traffic                                                                                                                                                                                                                                                      |
| Writing        | fixes ✂️ 1, 50, 1000                                                                                                                                                                                                                                                               |
| Weather        | no achievements: there is no stored weather history to count from. A rain walk needs weather by day in Links first — left for later                                                                                                                                                |

## Totals

~201 metrics / 582 tiers → 105 metrics / 258 tiers, 41 of them hidden (16%); 333 tiers retired
to `retired-achievements.json` with their texts and rarity.

## What changed while building

- **The perfect week** counts a diary entry and a task done on each of the last seven whole
  days; the habit plan is left out (it has no daily number in Links yet).
- **More secrets**: besides the ones above, the top tier of long ladders is hidden ("the top of
  this path"): visit streak 100, a year with the dashboard, 100 achievements, 1000 automations,
  lapse kept 10, overload recovered 5, deep work 500 h, quiet phone 50 days, diary streak 365 and
  100 000 words, 12 months in plus / on budget, 1000 Dota wins, 2000 Steam achievements, 500 gym
  visits, a year of medication on schedule, 100 walking days, 500 films, 1000 days of music,
  10 years of music, 1000 tasks, 100 days of everything due done.
- **Code accounts** (GitLab, Bitbucket, all services together) are gone with their file.
- Kept tiers of a ladder that got shorter may change rarity (it follows the position): 28 tiers,
  so the XP of some unlocked ones shifts a little.

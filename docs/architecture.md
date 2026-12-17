# Architecture

## Core + modules

```
                ┌───────────────────── core ─────────────────────┐
  apps/api ───► │ libs/api/core: DB · auth · projects · scheduler │
                │   notifications · secrets · achievements · AI   │
  apps/web ───► │ libs/web/core: layout · auth · i18n ·           │ ◄── libs/shared/contracts
                │   home page with widgets · module SDK           │     (types + zod schemas)
                │     └─► libs/client/core: session · API client ·│
                │         live events · locale (plain TypeScript) │
                └────────────▲────────────────────▲───────────────┘
                             │                    │
                 libs/modules/birthdays    libs/modules/finance    … (diary, music, games, …)
                      api/ + web/               api/ + web/
```

Every feature is a **module** made of two libraries (`api` and `web`). A module depends only on the
core and the contracts and **never on another module**. ESLint enforces this
(`@nx/enforce-module-boundaries`, tags `type:module` / `type:core` / `type:contracts`), so any module
can be removed or disabled without breaking anything.

**The client core** (`@pd/client-core`, tag `scope:client`) is what every client of the dashboard
shares: the session and its token, the API client (server address, token, JSON, files, errors, a
401 ends the session), live events over Server-Sent Events with reconnects, the UI language — and
**every request of the API**, the core's and each module's (`libs/client/core/src/lib/modules/`),
like their types live in `@pd/contracts`. It is plain TypeScript without Angular, so a mobile app —
whatever it is built with — gets the same behaviour; a platform plugs in the server address,
`fetch` and a key-value store (`ClientPlatform`).

Requests come in two kinds: reads are `{ url, params }` objects (`DIARY_READS.entries(query)`),
writes are functions (`diaryApi(api).save(day, input)`). The web core wraps the client for Angular
(`DASHBOARD_CLIENT`, `AuthService`, `RealtimeClient`); a module's `*.api.ts` passes the reads to
`httpResource` (which takes exactly such objects) and the writes through `fromCore()` as
Observables. Errors from both are read with `errorStatus()` / `errorBody()`.

Apps (`apps/*`) are thin hosts with no business logic — only the list of enabled modules:

- `apps/api/src/modules.ts`
- `apps/web/src/app/modules.ts`

The browser extension (`apps/extension`, the password vault in Chrome) is a client like the web
app: plain TypeScript on the client core, no module of its own.

## Key decisions

| Decision                             | Why                                                                                                                                                                                                                                                |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nx monorepo**                      | Angular and Nest in one repository, shared types, module boundaries checked by the linter                                                                                                                                                          |
| **zod contracts** (`@pd/contracts`)  | one schema gives both the TS type for the frontend and validation on the backend (`ZodValidationPipe`)                                                                                                                                             |
| **Drizzle ORM**                      | tables are defined in TS next to the module (`*.schema.ts`), not in one big file; SQL migrations are human-readable                                                                                                                                |
| **pg-boss** for background jobs      | the queue and cron live in the same PostgreSQL — no Redis; missed runs are caught up                                                                                                                                                               |
| **Notifications through channels**   | a module calls `notifications.send()` and does not know where the message goes; Telegram is the first `NotificationChannel`; every notification is kept 90 days as the bell's inbox (the outbox table), read and answered the same on every device |
| **Everything is scoped by `userId`** | multiple users are supported without any schema changes                                                                                                                                                                                            |
| **One Docker image**                 | the API serves the built frontend — self-hosting with one command                                                                                                                                                                                  |
| **Electron as a thin shell**         | the desktop app loads the same web app from the server (or localhost) and adds tray, autostart and background running; its own code is a bundle the server hands out, so it updates without an installer (`apps/desktop/src/update`)               |
| **i18n via Transloco**               | each module keeps its translations (`i18n/en.json`, `i18n/ru.json`); the core merges them into one dictionary                                                                                                                                      |

## Anatomy of a module

Using `birthdays` as an example:

```
libs/modules/birthdays/
  api/src/lib/
    birthdays.schema.ts          Drizzle table
    birthdays.service.ts         business logic
    birthdays.controller.ts      REST: /api/birthdays
    birthday-reminders.job.ts    background job (registered in the scheduler)
    birthdays.messages.ts        notification texts per language
    birthdays.achievements.ts    achievements of the module
    birthdays.ai-tools.ts        data the AI assistant can request
    birthdays.digest.ts          its section of the morning digest
    birthdays.life.ts            its events of a day and numbers of a period (Life)
    *.automations.ts             its triggers and actions for the rules "if X, then Y"
    *.server-actions.ts          actions that call outside services (see below; birthdays has none)
    *.export.ts                  copies of its data to read with other programs (CSV, Markdown)
    *.security.ts                what the security agent can see through the module
    next-birthday.ts             pure logic, apart from the service
    birthdays.module.ts          Nest module
  web/src/lib/
    birthdays.api.ts             the module's requests of the client core, for Angular
    birthdays.page.ts            module page
    upcoming-birthdays.widget.ts home page widget
    i18n/en.json, i18n/ru.json   translations
    birthdays.module.ts          module description for the web core (WebDashboardModule)
```

Request and response types live in `libs/shared/contracts/src/lib/birthdays.ts`.

A module with several subsections keeps a folder per subsection on both sides and one page with
tabs whose subsections are child routes (`development`: `open-source/`, `github-profile/`,
`accounts/`, `wakatime/` and the clients they share — `github/`, `gitlab/`, `bitbucket/`;
`development.page.ts` holds the tabs). Where several outside services give the same thing, the
subsection talks to an interface with one implementation per service: `RepoSource` for the
repositories of Open Source, `AccountSource` for an account and its activity.

## Writing a new module

**The short way:** `npx nx g @pd/tools:module strava --titleRu="Страва" --icon=directions_run`
(`tools/nx-plugin`) does steps 1–6 below for a list of items — the contracts, the client core's
requests, the api library (a table, a service, a controller), the web library (a page, i18n) and
their registration; then `npm run db:generate` and the rest of `.claude/skills/new-module/SKILL.md`.
The steps by hand, for what the generator does not cover:

Say it is `strava`.

1. **Generate the libraries:**
   ```bash
   npx nx g @nx/nest:library libs/modules/strava/api --name=strava-api --importPath=@pd/strava-api --tags=scope:api,type:module
   npx nx g @nx/angular:library libs/modules/strava/web --name=strava-web --importPath=@pd/strava-web --prefix=pd --tags=scope:web,type:module --skipModule
   ```
2. **Contracts:** add `libs/shared/contracts/src/lib/strava.ts` (zod schemas and interfaces) and export it from `index.ts`.
   **Requests:** add `libs/client/core/src/lib/modules/strava.ts` — `STRAVA_READS` (`{ url, params }`
   via `apiRequest`) and `stravaApi(api)` with the reads and writes — and export it from `index.ts`.
   Every client (web, mobile) uses these; none writes its own URLs.
3. **Backend:**
   - tables in `strava.schema.ts` (reference core tables via `@pd/api-core/schema`);
   - a service and a controller; `@CurrentUser()` gives the current user, `ZodValidationPipe` validates input;
   - background jobs: `SchedulerService.register({ name: 'strava.sync', cron, handler })` in `onModuleInit`;
   - notifications: `NotificationsService.send(userId, { title, body, source: 'strava' })`, texts in
     `strava.messages.ts` via `pickMessages({ en: {...}, ru: {...} }, user.locale)`;
   - Telegram commands: `TelegramBotService.registerCommand({ command, description, handler })`
     (example — `/d` in `libs/modules/diary/api/src/lib/diary.jobs.ts`);
   - buttons under a notification: `actions` of the notification (`{ label, action }`) and
     `TelegramBotService.registerAction({ name, handler })` for the presses; a reply with
     `expectText` takes the user's next words as the answer (example — the reminder buttons in
     `libs/modules/tasks/api/src/lib/tasks.jobs.ts`). The handlers live in `NotificationActions`
     (api-core), not in Telegram: the same button answers from Telegram, the bell of the app
     (`/notifications/:id`) and the phone's shade, once — the first press takes the question
     (`NotificationInboxService`) and closes it in the other channels;
   - achievements: `strava.achievements.ts` — a metric (`measure(userId) → number`) and tiers via
     `achievementTiers([goal, icon, title, description], ...)`, registered with
     `AchievementsService.register()` (example — `libs/modules/games/api/src/lib/dota/dota.achievements.ts`).
     Rarity (common → legendary) follows the tier position unless set explicitly; it gives XP, and
     XP gives the player level shown on the home page. The achievements page picks them up
     automatically and groups them by `module`;
   - quests: `strava.quests.ts` — a template on one of the module's Links daily metrics (`metric`,
     `count` sum or days, `step`, `min`, `work`/`rest`, a title and a description per kind with
     `{target}`), registered with `QuestsService.register()` (example —
     `libs/modules/diary/api/src/lib/diary.quests.ts`); a day off for quests (a gentle day) with
     `QuestsService.registerPause()` (example — `psychology.quests.ts`). The core picks the
     quests and their targets from the owner's own numbers (the `quest-design` skill);
   - AI access: `strava.ai-tools.ts` — `AiService.registerTool({ name, module, description,
parameters (JSON Schema), handler })`. Write the description for the model: what it returns and
     when it is useful (example — `libs/modules/finance/api/src/lib/finance.ai-tools.ts`).
     A tool that changes data sets `writes: true` and validates its arguments with the contracts
     schema; such tools are offered only to the assistant (Telegram and the AI chat). A tool that
     deletes or overwrites data also sets `confirm` (returns what will be affected): the first call
     changes nothing and the model asks the user; the call runs when repeated after the user's reply.
     Edits take the record id and only the fields to change (`changedFields`, `findById`).
     OpenAI takes at most 128 tools a request: past that the largest sections are folded into one
     `open_section` tool and their tools come once the model opens them (`ai/tool-sections.ts`),
     so a module may add tools freely — but a clear `module` id matters, the model opens by it.
     Never expose secrets (API keys, tokens) through tools — they are set up in the dashboard.
   - search: `strava.search.ts` — `SearchService.register({ module, search(userId, query) })`
     returns what of the module's data matches (`SearchHit`: a title, a line under it, the page it
     opens); the command palette asks all modules through `/api/search` (example —
     `libs/modules/tasks/api/src/lib/tasks.search.ts`).
   - morning digest: `strava.digest.ts` — a section with `id`, `module`, `description` and
     `collect`, registered with `MorningDigestService.register()`. The digest tells only what
     changed since the previous one, so `collect(userId)` returns facts that stay the same until
     there is news (stars, a status, a release tag — not response times or "days until"); `null` —
     nothing to tell. `always: true` puts the section in every digest (the weather). `optIn: true`
     leaves it out until the user ticks it under the digest switch in the AI settings; the
     checkbox is named by the module's translation `<module>.digestOptions.<rest of the id>`
     (the GitHub streak reminder, `development.streak`). Example —
     `libs/modules/development/api/src/lib/open-source/open-source.digest.ts`.
   - calls to outside services on a user's request (connect an account, "refresh now"):
     `strava.server-actions.ts` — `ServerActions.register('strava.sync', handler)`, and the
     controller / AI tool calls `ServerActions.run(userId, 'strava.sync', args)`. They then run on
     the server even when the user clicks in the local copy (example —
     `libs/modules/music/api/src/lib/music.server-actions.ts`). Background jobs need nothing: they
     run on the server anyway.
4. **Migration:** `npm run db:generate` → review the SQL in `apps/api/migrations`.
5. **Frontend:** `strava.api.ts` wraps the requests of the client core for Angular (reads as
   `httpResource(() => STRAVA_READS.x())`, writes as `fromCore(() => this.strava.y())`, example —
   `libs/modules/birthdays/web/src/lib/birthdays.api.ts`); export a `WebDashboardModule` with `id`,
   menu item, routes, translations (`en` and `ru`), widgets and integrations. `commands` add lines
   to the command palette: a page inside the section (`url`) or an action on the typed text
   (`loadAction`, example — `libs/modules/tasks/web/src/lib/tasks.commands.ts`).
6. **Enable** the module in `apps/api/src/modules.ts` and `apps/web/src/app/modules.ts`.
7. **Restart `npm run dev`**: the bundlers read the `@pd/*` aliases from `tsconfig.base.json` only on start.

Connections to outside services (tokens, API keys, accounts) all live in one place, Settings →
Integrations: the module exports a self-contained component as `integrations` of its
`WebDashboardModule` (example — `libs/modules/development/web/src/lib/github/github-token.integration.ts`),
and its pages only link there (`INTEGRATIONS_LINK`) while nothing is connected.
Every card carries a "How to connect" guide (`<pd-integration-guide>` from the web core, steps in
the module's translations): where to click on the other service is never obvious.

Tokens of external services are entered by the user in that component and stored with the core
`SecretsService`: `secrets.set(userId, 'strava.token', value)`. Values are encrypted with AES-256-GCM
using `ENCRYPTION_KEY` and are never sent to the frontend. Example — `GithubTokenService` in `development`.

## Adding a cost provider

Automatic cost import is part of the `finance` module (`libs/modules/finance/api/src/lib/cost-sources`).
To add a service (e.g. DigitalOcean):

1. Add its id to `COST_PROVIDERS` in `libs/shared/contracts/src/lib/finance.ts`.
2. Implement `CostProviderAdapter` in `cost-sources/providers/<name>.provider.ts`:
   `verify(token)` checks the token, `measure(token, state)` returns either the full amount for the
   month (`monthTotal`) or the spending since the last sync (`increment`). Keep calculations in pure,
   tested functions next to it (example — `hetzner-cost.ts`).
3. Register the class in `FinanceModule` and `CostSourcesService`.
4. Add a name and token hint to `finance/web/src/lib/i18n/*.json` → `costSources.providers`.
5. `npm run db:generate` — the `finance_cost_provider` enum gets the new value.

## Adding a language

1. Add the code to `SUPPORTED_LOCALES` in `libs/shared/contracts/src/lib/auth.ts`.
2. Add `i18n/<code>.json` to the web core and every module, and register it in `translations`.
3. Add the language to every `*.messages.ts`, to `core.messages.ts` and to achievement tiers.
4. Register Angular locale data in `libs/web/core/src/lib/provide-dashboard.ts`.

## Security

- **Sessions:** an access token lives 15 minutes, in memory only; a refresh token (only its
  SHA-256 is stored, in the unsynced `auth` schema) gives new ones — in an httpOnly,
  SameSite=Strict cookie for the web, in the response for an app with a secure store
  (`client: 'app'`). It is replaced once a day; the replaced one works for another minute so two
  tabs do not sign each other out. Signing out, a new password (other devices) and the devices list
  in the settings end sessions; the guard notices within a minute.
- **Two-factor sign-in:** TOTP (RFC 6238, `auth/totp.ts`), the secret and hashed recovery codes in
  `SecretsService`. After the password the server returns a 5-minute challenge for the code.
- **Throttling:** 10 wrong passwords or codes per address or account in 15 minutes lock it for
  the rest of the window (`LoginThrottle`). The API trusts `X-Forwarded-For` from the proxy.
- **AI:** the user switches modules off for the AI (`disabledModules`): no tools, no digest
  sections, `complete(…, module)` refuses. Every change the assistant makes is logged
  (`AiActionsService`); what it deletes lands in the trash like anything else.

## Core services

- **Secrets:** `SecretsService` — an encrypted per-user key-value store.
- **Quests:** `QuestsService` — 3 daily and 2 weekly quests from the modules' templates, targets
  from the owner's last four weeks, picked by the light-task AI connection or by rules; given and
  completed only on the server (hourly and when read), skipped or swapped through `ServerActions`.
  A done quest adds game minutes to Activity's limit of games (`gameMinutes`).
- **Player level:** `LevelService` (`GET /api/level`) — XP of unlocked achievements, archived ones
  too, and of done quests; the title of the level, accents that open with it; a new level is told
  in the morning digest only.
- **Achievements:** `AchievementsService` — modules register metrics with tiers; the engine evaluates
  them hourly, after the user's changes and on page load, and sends one notification with all new
  achievements. With sync on, only the server unlocks achievements; a client shows progress.
  The core adds its own: achievements about achievements and about the dashboard itself
  (how long and how often it is used — visit days go to `dashboard_active_days`).
  An unlocked achievement stays even when its value drops; after the rules change the user
  counts them all again with the "Recount" button on the achievements page (`recount`): what
  is not earned today is taken back and lands in the trash.
- **System status:** `SystemLogger` hands every error and warning the server writes to
  `SystemLogService`, which keeps them for 14 days in the unsynced `system` schema (a repeated
  one is one entry with a counter) and sends an error to the owner, throttled;
  `JobRunsService` records the last runs of the background jobs. Both are shown in
  Settings → System. A module needs nothing extra: `logger.error(...)` is enough for a
  problem to be seen and reported, `logger.warn(...)` for one to be seen.
- **Server actions:** `ServerActions` — calls to outside services made on a user's request; on a
  sync client they are forwarded to the server (see [sync.md](sync.md)).
- **Sync:** `SyncService` / `SyncClient` — two-way sync between a local instance and a server
  (`SYNC_MODE`, see [sync.md](sync.md)). Every table in `public` is tracked by a trigger — module
  tables need nothing extra, but every table must have a primary key. Sync works on the whole
  database, not per user. A client runs no scheduled jobs, unlocks no achievements, does not
  receive bot messages and forwards server actions. Every 6 hours the client compares row counts
  and hashes of every table with the server's (`SyncStore.fingerprints`); what sync set aside
  (`sync.conflicts`, `sync.parked`) is shown in the settings, where either version can be kept
  (`SyncConflictsService`).
- **Backups:** `BackupService` — the server watches the daily dumps and the weekly test restore of
  `deploy/backup.sh` (`BACKUP_DIR`) and reports problems to the owner (the first user); the sync
  client copies the newest dump to the computer (`BACKUP_COPY_DIR`).
- **AI:** `AiService` — any OpenAI-compatible API; `ask()` is a dialogue with module tools
  (function-calling loop in `tool-loop.ts`), `complete()` is a single request without tools.
- **Life:** `LifeService` — modules register what they can tell (`*.life.ts`): the events of a
  day, the numbers (cards) of a period and a line of their own for the message of a month
  (`monthNote`, e.g. the finance review). The AI's stories of a month or a year are kept
  (`LifeStoriesService`), and `LifeMonthJob` sends the summaries on the 1st.
- **Automations:** `AutomationsService` — modules register triggers (an event they `emit`, or a
  `check` of time asked every 5 minutes with the user's clock) and actions (`*.automations.ts`);
  the user joins them into rules in Settings → Automations, by hand or from a sentence the AI
  turns into a rule (`draft`). A rule runs at most 20 times a day (a timed one once), its last
  error is kept; modules still never call each other — the core joins them. `runAction` runs an
  action once without a rule (a recommendation of a doctor becomes a task).
- **Auth:** a global `AuthGuard`; public endpoints are marked with `@Public()`. See Security below.
- **Export and import:** `DataExportService` writes everything a user keeps as a ZIP while it
  is read from the database; the tables come from the catalog, so a module's tables are exported
  with no code — a table with `user_id` is the user's own, any other through the row it
  references (`export-catalog.ts`). A module may add copies to read with other programs in
  `<module>.export.ts` (`DataExportService.register`: CSV, Markdown). `DataImportService` adds
  what is missing and trusts nothing in the file: only exported tables, every row becomes the
  importing user's, a row is taken only with what it references being theirs. `users`,
  `user_secrets` and the security agent's tables are never exported.
- **Security agent:** `SecurityService` asks its sources and keeps the findings (a stable key:
  seen again — the same row, gone — resolved, "I know" — ignored). The core's sources are the
  dashboard and the server (`deploy/security-scan.sh` writes `SECURITY_DIR/host.json` on the
  host every hour); a module adds one in `<module>.security.ts`
  (`SecurityService.registerSource`: facts for the AI and the problems its own rules see —
  example: `libs/modules/activity/api/src/lib/activity.security.ts`, the computers and the
  phones — `POST /api/activity/device/security` takes a phone's daily report). `SecurityAgent` is the AI
  half: a tool loop with one read-only tool a source and `security_report_finding`. It shares
  nothing with the assistant — not the tools, not the conversation, optionally not the
  connection — and the rules' findings never pass through the model. An AI finding names the
  rules' findings it is about (`covers`): they fold under it, and it is resolved with them once
  the rules see every one of them fixed (not only at the next morning's investigation). Sign-ins are journaled in
  `auth.sign_ins` (`SignInLog`). Only the owner of the instance sees the section.
- **Other computers:** `OtherComputersService` — a module that knows about time at a computer
  the desktop app does not run on registers a source (`<module>.other-computers.ts`: WakaTime's
  machines in Development; the play time of Steam in Games), and Activity adds that time to
  the time at the computer, leaving out the computers its own tracker covers — and of a
  service's games time only what is over the games the tracker has seen itself that day.
  A source that knows its time to the second also gives `spans` (WakaTime's durations by
  computer) and `projectSpans` (by project): Activity then puts it together with the
  tracker's spans and the browser extension's visits by the clock, what overlaps counted once
  (`timeByClock`), and a project's time takes the windows and sites lying in work on it
  (`project-context.ts`). Neither module knows the other.
- **Integration status:** `IntegrationsService` — a module reports its connections to outside
  services in `<module>.integrations.ts` (`integrations.register({ id, module, staleHours,
reports })`: the account, the last refresh, its error, the expiry of the token when the
  service tells it). The core turns a report into a state (ok, error, stale, expiring,
  expired), shows them all in Settings → Integrations and, once a day, tells the user about a
  trouble that is new (`integration_alerts` remembers what was told).
- **Demo mode:** `DEMO_MODE=true` makes a shared demo user with sample data (`DemoService`):
  each module fills its own tables in `<module>.demo.ts` (`demo.register({ module, seed })`),
  the user is made anew every night, visitors come in without a password (`POST /auth/demo`).
  `DemoGuard` lets the demo user read everything and write only everyday data — no account
  settings, tokens, addresses to request or files (the allowlist is in `demo.guard.ts`); of the
  background jobs only those marked `demo: true` run, so nothing reaches outside services.
- **Links between the sections:** `LinksService` — what one module knows and another needs
  goes through the core. A module registers in `<module>.links.ts`: what it knows about a
  project (`registerProject`: facts for the project page `/projects/:id`, and the changes
  between two moments — commits before a site went down), a number for every day
  (`registerDailyMetrics`: compared on the days of a good and a bad mood, and every one with
  every other by the links engine of Life → Links — `links/correlations/`), the use of a
  service by the name its payment has (`registerUsage`), what happened between two moments
  (`registerMoments`: the music of a focus session), the time spent on something by its name
  (`registerTimeSpent`: the focus time of a task and the time of the windows named after it),
  what it keeps about a person by their name (`registerPeople`: the gift ideas of the wishlist
  in Birthdays) and its pages (`registerPages`: the assistant links to them), what lasted over a period (`registerPeriods`:
  the treatment of Health, laid over the mood in Psychology). A section may ask
  for one daily number of another (`dailyMetric`: the tasks done today raise the limit of
  games; the mood of the diary sorts the artists of Music). A project is matched across the sections by its name and its
  `aliases` (a repository, a WakaTime project). A source that fails is left out: a link
  never breaks the section that asked. Every link has a tool of the assistant.
- **Trash:** `TrashService` — a trigger on every table of `public` keeps deleted rows in the
  `trash` schema for 30 days (not synced: each instance keeps what was deleted on it); one
  transaction is one item, restored with everything deleted along with it. A table whose deletions
  are housekeeping (old check results, logs) goes to `NOT_TRASHED` in `trash-triggers.ts`.
- **Configuration:** all environment variables are described by a zod schema in
  `libs/api/core/src/lib/config/env.ts`; on errors the app does not start and explains what is wrong.
- **Dates:** calendar dates (birthday, transaction date) are stored as `YYYY-MM-DD` without a time zone;
  “today” is computed in `APP_TIMEZONE` (`todayIn()` in contracts).
- **The user's time:** the server may stand anywhere, so anything shown or asked as a time of day
  (reminders, the digest time, the AI's "now") uses the user's own time zone — chosen in
  Settings → Profile (a device fills it in only while none is set), `UsersService.timeZoneOf(user)`
  gives it (falls back to `APP_TIMEZONE`); moments are stored in UTC, `zonedToUtc()` /
  `zonedDateTime()` in contracts convert. A daily notification at a fixed hour (the diary's
  evening check-in, birthdays, recurring payments) runs every hour and takes
  `UsersService.atLocalHour(h)` — the users whose own clock shows that hour.
- **Offline:** the service worker (`apps/web/ngsw-config.json`) keeps the app and the answers of
  `GET /api/**` it has seen; without a connection the app starts as the user last signed in on the
  device. A change of the user's own records is put into the outbox of the client core
  (`libs/client/core/src/lib/outbox.ts`) and sent later — the call resolves with `undefined`, so a
  page must not depend on the answer of such a write. Which writes may wait is listed there
  (`QUEUEABLE`): add a module's own records to it, never a request that needs an outside service.
- **Theme:** the built-in look is in `apps/web/src/styles.scss`; `ThemeService` (`@pd/web-core`)
  changes it at run time by setting CSS variables and classes on `<html>`. A component never
  hard-codes a colour, a font or a corner: it uses `--mat-sys-*` and `--pd-*` variables, and then
  follows any theme by itself.
- **Money:** `numeric(14,2)`; totals are converted into the user's main currency at the ECB rate of
  each transaction's day (Frankfurter; today's rate from open.er-api for a currency the ECB lacks),
  kept as they are otherwise (`finance/currency`).
- **Language:** code, comments and docs are in English; user-facing texts go through i18n (`en` + `ru`).

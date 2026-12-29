# Roadmap

**Statuses:** ✅ done — works and is used; 🟡 partial — built, with limits written next to it, or
not checked end to end; no mark — planned; 🔬 research — the method is not clear yet. A status
follows the code and its limits: a file that exists is not yet a feature that works.

## ✅ Foundation

- Nx monorepo: Angular + NestJS + Electron, zod contracts, module boundaries enforced by ESLint
- PostgreSQL + Drizzle with automatic migrations, pg-boss for background jobs
- JWT auth, optional registration, profile and password change
- Telegram notifications and bot commands, live events (SSE): web toasts and native desktop notifications
- Desktop app (tray, autostart, server selection, updates itself from the server without an
  installer), a single Docker image, CI
- English and Russian for the UI, notifications, achievements and AI answers

## ✅ Modules

- **Birthdays** with reminders, and days of memory: a person may have the day they died — a
  quiet reminder on the day and the day before, and their birthday told on the day only, in
  other words
- **Finance:** wallets (personal / per project), recurring payments, automatic cost import from
  Hetzner Cloud and DeepSeek; monthly budgets per category or for everything, with a warning at
  80% and when spent; a photo of a receipt in Telegram becomes an expense (read by an AI with
  vision), the photo kept with it; subscriptions — monthly or yearly, a free trial with a
  reminder, the old prices, a higher charge in the bank reported, repeating charges suggested as
  subscriptions; the AI's review of a
  month (where the money went, what changed, where to save); a wishlist — a link to a product in
  a shop, its price read from the page every morning and kept day by day, a message when it
  changes (the price is typed in by hand for a shop that does not tell it), added in one click
  from the browser extension; the check of the subscriptions (a price that crept up over the
  year, a double charge, a subscription not used or never recorded, a renewal near) with what
  each leak costs a year; contracts behind the payments (rent, the internet, insurance) — the
  term, the notice, a fixed price — with the last day to give notice counted (the start taken
  from the first charge when not given), a calendar of key dates with reminders and the AI's
  letters to cancel or to ask for a better price in English or Polish; net worth (the bank
  accounts by themselves, cash, deposits, investments, property and debts typed in) with its
  history, the burn rate and the runway in months
- **Life:** one feed of a day across every module (the diary entry, spending, tasks done, time at
  the computer, music, contributions, matches, birthdays) and the summaries of a month or a year
  (the best month by mood, the top artists, what was left over, achievements); the AI's story of
  a month or a year, sent on the 1st with the finance review; goals of a year counted from the
  modules or by hand
- **Automations:** rules "if X, then Y" across the modules (a site went down, an expense over an
  amount, a budget running out, no diary entry by a time, overdue tasks, a daily limit, every day
  at a time → a message, a task, a reminder, a line in the diary), made by hand or from a
  sentence the AI turns into a rule
- **Development:** one section with tabs —
  - **Repositories:** the repositories of your GitHub, GitLab and Bitbucket accounts and of
    their organizations appear by themselves, open source and private, any other is added by hand; a table with filters (source, visibility — open source or private, language; forks,
    archived and hidden ones on request) and totals that follow them, stars history, issues, PRs, releases, npm downloads (the package of
    package.json, if npm confirms it is published from this repository); alerts only for the repositories you mark
  - **GitHub account:** contribution calendar by year, streaks, commits / PRs / reviews / issues,
    languages, top repositories, followers; an optional streak reminder in the morning digest
  - **GitLab and Bitbucket accounts:** the same page as for GitHub; the activity calendar is
    built from GitLab events and from Bitbucket commits and pull requests
  - **Summary:** all connected accounts as one — a common calendar and streak, the share of
    each service; the streak reminder of the digest counts all of them
  - **WakaTime:** coding time per day, project, language and editor; every day is copied to the
    dashboard, so the history grows past what the free plan keeps
- **Tasks:** one section with two tabs —
  - **TODO list:** tasks with due dates, priorities, checklists, your own lists and tags, a link
    to a project; repeating tasks; views for today (with the overdue), upcoming, all and done
  - **Reminders:** for a day and time on your own clock (the time zone of Settings → Profile),
    one-off or repeating, about a task or on their own; sent to Telegram with "Done", "+1 hour",
    "Tomorrow" and "Another time" buttons and as notifications; `/todo`, `/remind`, `/tasks`
- **Health: the ICE card** — whom to call, the blood type, the allergies, the conditions and the
  medications, printed or as a picture for the lock screen with a QR code
- **A review of the week** on Sundays — the AI looks back at the week across the sections and
  asks 2–3 questions; the answers go to the diary
- **Health (first stage):** one medical history across countries and clinics — visits,
  diagnoses by ICD code gathered into conditions with their history, medications by brand and
  active substance, scans and PDFs of the documents; stored encrypted; the ICD-10 dictionary
  downloaded from WHO by the user's own server (see the plan in [health.md](health.md))
- **Passwords:** a password vault like 1Password — logins and secure notes encrypted on the
  device with a key of the master password, so the server and the AI keep only ciphertext; a
  recovery key shown once, locks itself after 10 minutes, a password generator and a strength
  meter; a Chrome extension fills the logins of a page, offers to save new ones and makes
  passwords (installed by hand, updated by the desktop app)
- **Apps:** Settings → Apps — installers from your own server, and every device with the version
  of its app
- **Habits:** quitting or cutting down alcohol, smoking or one's own — the run of clean days
  from "I quit", days marked on the page, by an evening question in Telegram or by the
  assistant; achievements from a day to a thousand days. Habits to build too (every day or a
  few days a week), and the runs in the morning digest
- **Monitoring:** uptime every 5 minutes, response time, SSL expiry, down / up alerts
- **VPN:** the owner's own AmneziaWG on the dashboard's server — devices with a QR code each, who
  is online, traffic by day, down / up, a device's first connection and a new network told
  about, the security agent, Links and achievements ([proposal](proposals/vpn.md); not yet run
  on the real server and devices)
- **Psychology:** a questionnaire on a schedule (a reminder in Telegram); watching oneself over time — the patterns of the mood (by the day of the week,
  week by week, low stretches, the mood during the events of a life), short standard
  questionnaires with their history (WHO-5, GAD-7, PHQ-9 — never a diagnosis), and events with
  their periods or the age they happened at, saved as an Excel workbook or a Word document
- **Diary:** visual editor over Markdown (the source is a click away) with autosave, mood,
  hashtags, emoji marks on phrases, photos, search, year heatmap, “on this day”, mood insights,
  templates; `/d`, `/mood`, `/today` and photos from Telegram
- **Music:** Last.fm history and tops, Spotify “now playing”; your own tracks on SoundCloud —
  plays, likes, reposts and comments saved day by day, alerts about comments and play milestones
- **Games:** Steam (several accounts: level, hours and achievements per game), Dota 2 (the 500 latest
  matches of every mode from Steam, complemented by OpenDota) and World of Warcraft (Battle.net; the current game and Classic: gear, stats, talents,
  Mythic+, raids, PvP, collections, reputations, professions, the guild, the WoW Token price,
  a point of history a day and alerts about a better rating, a boss kill, a new mount);
  several accounts per game with a combined view in the spirit of Dotabuff and Raider.IO;
  refreshed every half an hour and with the "Refresh all" button, an optional OpenDota API key
- **Activity:** time at the computer, recorded by the desktop app (Windows): which program and
  window was in front and for how long, away time left out; per day, program, category, project
  (by the window title) and device; a pause, programs never recorded, the day window by window;
  sent to your server by itself, kept on the computer while there is no connection; focus
  sessions (Pomodoro) from the tray or the page, with distractions noted, a streak and
  achievements; reminders to take a break; daily limits on games, the whole day or a program;
  the disks, load and memory of every computer, with a warning when a disk runs out of space;
  temperature (the board sensor), battery health, graphics, Wi-Fi, disk health, the busiest
  processes; disk cleanup advice from the AI, the picked items moved to the Recycle Bin; a
  computer the app cannot be installed on (a work laptop) is counted from WakaTime — its time
  in an IDE is added to the time at the computer, a computer with the tracker is not counted
  twice; **work contexts** (`/activity/workstates`): snapshots of what was open, searched and
  resumed with a preview — "resume" reopens the saved links and the project, it does not bring
  back the cursor, the terminals or the Git branch; the browser captures only the active tab
- 🟡 **Activity: digital telemetry** (a separate opt-in, off by default, Windows only — see
  [apps/desktop/TELEMETRY.md](../apps/desktop/TELEMETRY.md)): typing dynamics (key presses a
  minute, pauses, backspace bursts) **only in Visual Studio's editor fields**, nothing in other
  editors, terminals or browsers; app switches and focus entropy per minute; build and test
  times only through the `Invoke-PdCommand` wrapper; break suggestions after a passed test or a
  commit. The card under the switches tells why each is on or off — see [Desktop](#desktop)
- **Browser Companion:** Chrome extension with password vault filling and generator, site time
  tracking, writing checks, distraction blocker, wishlist 1-click price capture, a work-context
  snapshot of the active tab from the side panel with a preview, and 🟡 optional page engagement
  (scroll depth — how far a page was scrolled, not proof it was read — scroll speed, copy
  counts, the tech stack from allowlisted OpenGraph / schema.org metadata)
- **Life: the daily chronicle** (`/life/chronicle`): a timeline of the day from the connected
  sources (start of the computer, commits, expenses, music, focus sessions, games), an optional
  night job that writes the story of the day with the AI (each line keeps its source), personal
  notes, the month as a journal; the digital numbers also go into Life → Links. It is not the
  [Night Butler](#ai-and-links-between-modules) — that one stays a separate item
- **Weather:** today's forecast and the week ahead for your city (Open-Meteo, no API key) with
  clothing advice that follows how you take the cold —
  on its page, on the home page and in the morning digest; the city comes from the browser's
  location until you pick another
- **Achievements:** ~260 achievements across all modules (reworked in December 2026: no
  overwork, no counters of clicks, a sixth secret until earned, retired ones kept in an
  archive with their XP), rarities, XP and player level; in
  Health and Psychology only care counts — medications taken on time, a diagnosis taken off, a
  questionnaire month after month — never an illness or a score
- **AI:** chat over your data (DeepSeek / OpenAI / Ollama / any OpenAI-compatible API), which
  also searches your own history ("when was I in Prague?") and links the days it found,
  `/ask` in Telegram, morning digest at the time you choose (the weather and only what changed since the previous
  one),
  weekly diary summary; several saved connections with their keys — switch the active one in one
  click (chat header, settings, `/model` in Telegram)
- **Telegram assistant:** free-form messages go to the AI, which can add, edit and delete almost
  everything the dashboard can (asks before deleting)
- **Saved conversations:** one conversation with the assistant shared by the web chat and
  Telegram, stored on the server (survives reloads and redeploys); earlier ones in the history
- **Files for the AI:** PDF, Excel, CSV and text files in the chat and in Telegram — e.g. a bank
  statement is imported into finance, skipping transactions that are already recorded
- **Sync:** a local instance (works offline) and a server sync both ways; the newer change wins,
  the losing version is kept; rows go in bulk, thousands a second
- **Shared client core** (`@pd/client-core`): session, every API request (core and modules), live
  events and locale in plain TypeScript, used by the web app and ready for a mobile one
- **Main currency:** finance totals, charts and categories converted at the ECB rate of each
  transaction's day; one currency as it is on a click
- **Security:** 15-minute access tokens and an httpOnly refresh cookie, devices signed in (sign one
  or all others out), two-factor sign-in with recovery codes, throttled sign-in; a 30-day trash for
  everything deleted; the AI action log and per-module switches of what the AI sees
- **Data safety:** the computer keeps copies of the server's daily dumps; the server test-restores
  a dump weekly and checks the row counts; the client compares its data with the server's
  (row counts and hashes) every 6 hours and reports a difference, "Resync everything" mends it;
  a conflicts screen (both versions side by side, bring either back); `deploy.sh --rollback`
  (the previous image and the database from before the update)
- **Themes:** light, dark or as the device, six ready-made accents or a colour of your own, a
  black background for OLED screens, font, density, corner radius and the glow; every device
  may keep a theme of its own, "Apply everywhere" makes one the theme of the account
- **Command palette (Ctrl+K):** one field opens any page, switches the theme, adds a task from the
  typed text and searches the data of every module
- **Installable app (PWA):** installs on a phone or a computer; opens without a connection with
  the data seen before; changes of your own records made offline are sent when the server
  answers again; a new version is offered with a "Reload" button
- **Your own home page and menu:** widgets are dragged into place, resized and hidden; whole
  sections are hidden from the menu; per device, "Apply everywhere" makes it the account's
- **Export and import:** everything you keep as one ZIP — every record as JSON, the
  transactions as CSV, the diary as Markdown, the photos as files; an archive is brought back
  into this account or another dashboard, adding only what is missing, after a preview of what
  it would add; passwords and the tokens of integrations are never in it
- **Security agent:** a section of its own for the owner — the dashboard (sign-ins, sessions,
  two-factor, the site's certificate and headers, backups, npm audit of the build), the server
  (SSH, the firewall, open ports, updates — an hourly read-only scan on the host), the computers
  with the desktop app (antivirus, firewall, disk encryption, updates) and the connected code
  hostings (two-factor sign-in and the token of GitHub, GitLab and Bitbucket; Dependabot and
  secret scanning alerts of your GitHub repositories); addresses your own signed-in devices use
  are taken for yours; rules check every hour, an AI investigates the same facts every morning
  through read-only tools of its own and writes a report; each finding has a severity, a fix
  and, on request, the AI's step-by-step guide for that very case; the agent itself changes
  nothing
- **Self-monitoring:** Settings → System shows the background jobs with their last runs and the
  server's errors and warnings of the last 14 days; a failed job, a failing sync or AI provider
  and any unhandled error are also reported to Telegram
- **Integration guides:** every integration card explains step by step where to get its key
- **Voice messages in Telegram:** recognized (OpenAI speech-to-text) and handled like typed ones —
  a question or a request to the assistant, the recognized text shown first

## Next

Split by priority: **Now** is what comes first (safety of the data before more sensitive data
arrives, and quick wins), **Next** is the following round, **Later** is the rest of the plan.

### Now

#### Done from this list

- ✅ **Encryption of sensitive data** — the diary, the medical record, notes about people and the
  password vault stored encrypted (the vault on the device, with the master password); the AI of
  such sections can be limited to a local model (Ollama)
- ✅ **Health** — every stage of [health.md](health.md): one history across countries and
  clinics, ICD diagnoses gathered into conditions (and taken off: recovered, ruled out, in
  remission), lab results, documents read by the AI, a summary for a new doctor, the profile,
  medication reminders
- ✅ **Tests and CI** — end-to-end smoke tests (Playwright) on the built image, Renovate
- ✅ **Reliability** — background jobs send nothing twice; every outside call gives up after 30
  seconds; the missing indexes (migration 0073); `/api/health` checks the database and the jobs;
  the trash keeps only what a person deleted; sign-in hardening and limits on what costs; the
  image is published only after CI passes; the desktop queue survives a crash; every write
  names the user

- ✅ **Quick wins** — hidden sections stay out of the digest and the notifications; "Yes / No"
  buttons under a question to confirm in Telegram and `/spent 12 coffee`; the weather in the Life
  feed; the achievements measured six at a time; the side menu in groups
- ✅ **Notifications through an outbox** — sent once within a window, retried with a backoff
  (Telegram's `retry_after` too), the delivery log in Settings → Notifications
- ✅ **Telegram: long messages are split** instead of cut at 4096 characters
- ✅ **AI: the prompt cache works** — the time goes last in the system prompt
- ✅ **AI: what it costs** — tokens per connection, model and day; the spend with the prices; a
  monthly limit; background work falls back to Ollama
- ✅ **MCP server** — the assistant's tools for Claude Desktop, Claude Code and Cursor with
  access tokens (read / read and change); devices add tools of their own (the page in front, the
  tabs, the window in front); the assistant beside the page in the extension's side panel
- ✅ **Writing** — LanguageTool on the server and the AI's rewrites; the Writing page, the
  browser extension in every field (as Grammarly: the badge from the focus, the panel with the
  mistakes, "fix all", "not on this site"), the desktop app in every program (UI Automation)
- ✅ **Screenshots** — the editor of Ctrl+Alt+S (arrows, boxes, text, numbers, pixelation), a
  folder of every computer synced with the server, the Screenshots page
- ✅ **Music: share a song** — open it in YouTube Music or Spotify, copy the link, send it
- ✅ **Browser extension: time by site and focus mode** — the time on each site in Activity and
  for the assistant; distracting sites closed during a focus session; daily limits of sites
- ✅ **AI: undo, memory, search by meaning** — any change of the assistant undone from the log or
  by asking; facts it keeps between conversations; "when did my knee hurt?" over the diary,
  tasks, health, life events and people, Russian and English alike (see docs/ai-stack.md)
- ✅ **Models of one's own** — a category model trained on one's sorted payments (sorts a bank
  import's new counterparties once it has proven itself), forecasts of any number in Life → Links; evals of
  the AI jobs (`npm run ai:eval`); an optional Ollama next to the server

#### Bugs

None written down now (the voice assistant's two went to [On hold](#on-hold)).

#### Quick wins

- ✅ **Movies: "How was the film?"** (built 2026-10-26) — an hour after a film is seen (marked watched by its views),
  Telegram and push ask «Как тебе «…»?» with buttons 1–10 in two rows and "Не досмотрел"; the
  answer is the film's rating, then an optional few words (text or a voice message) become its
  note. Films only, not shows. Quiet hours hold it till the morning. (The owner's choices,
  2026-10-26.)
- ✅ **Life: steps** (2026-10-31) — the band's steps and the night's sleep (with its score) in the
  day feed, from Health → Band
- ✅ **Live pulse and the pulse alarm** (built 2026-12-12) — the band's pulse every second over
  Bluetooth ("Heart rate sharing") through the phone, live on Health → Band and the home widget;
  above the profile's threshold (170) for 12 s — a red screen with the alarm's sound past Do Not
  Disturb on the phone and a notification that stays on the desktop. Not yet run with the band
  (docs/proposals/live-pulse.md).

### Next

#### Everyday use

- ✅ **Finance: the bank directly (open banking)** — Enable Banking (GoCardless Bank Account
  Data takes no new customers since July 2025): the owner's application, each user's bank with
  the bank's own sign-in, the accounts chosen, the operations every six hours as transactions —
  matched with the ones typed by hand, transfers between one's own accounts left out, the
  category by the counterparty or the AI; a reminder a week before the consent ends
- ✅ **Finance: net worth and runway** — the bank accounts and what is typed in by hand, a point
  a day, the average spending of the last full months and how many months the money at hand lasts
- ✅ **Finance: subscription and leak audit** — prices that crept up, double charges, unused and
  unrecorded subscriptions, renewals near, with what each costs a year
- ✅ **Finance: subscription action hub** — the terms of a contract with the last day to give
  notice counted, a calendar of key dates with reminders, the AI's letters (EN / PL) to cancel or
  to ask for a better price
- **Finance: net worth, more** — investments valued by themselves (a broker's API, the price of
  an ETF), a property's value once a year, a loan paid off by its schedule
- **Health: prescriptions into interactive tasks** — medical recommendations and prescriptions
  converted directly into tasks and interactive Telegram reminders with dosage confirmation buttons
- **Quick capture (2-second rule)** — minimal global entry (desktop hotkey and mobile PWA
  shortcuts) with instant natural language parsing ("15 coffee", "headache right side",
  "doctor tomorrow at 14:00") to eliminate recording friction
- ✅ **Notification centre: the bell (built 2026-10-27)** — every notification of 90 days in the
  bell of the web, desktop and phone app, read or not the same everywhere; a question is answered
  once wherever its button is pressed — the bell's card (`/notifications/:id`, a tap on a push
  opens it, then the next question waiting), Telegram, or right in the phone's shade (up to three
  buttons, without opening the app) — and closed in the other channels. Still to come: the AI
  assistant reading and answering the inbox ("what did I miss?")
- ✅ **Quiet hours** — nothing at night, one summary in the morning (a question with buttons — the
  habit's, the film's — never in it: it follows on its own, with its day: «Вчера, 26.10 — …»;
  built 2026-10-27; one answered in the bell at night, or closed meanwhile — the day written in the
  diary, the habit marked — is not sent, 2026-10-30); minor ones gathered into one message an hour
- **A calendar feed (ICS)** — a private link with the birthdays, days of memory, reminders, due
  dates of tasks, subscription charges and the end of free trials, subscribed to in the calendar
  of a phone
- ✅ **Push notifications** — in the browser, the desktop app and on phones (the Android app,
  FCM), next to Telegram; switched off per kind of notification, per section or all at once
- **Challenges of the week** — every Monday three personal challenges from the user's own data
  ("2 focus sessions a day", "at most 10 h of games", "5 diary entries"), a result and XP at the end
- **Psychology: a gentle warning** — when the results of a questionnaire stay worse for several
  times in a row (never a diagnosis), a quiet message with where to get help, the contacts of
  your own doctor first if Health has them
- **Psychology: the events of a life on the chart of the mood** — the periods of the events laid
  over the mood and the questionnaires, to see what went along with what
- **Energy and cognitive load tracker** — a 5-point physical and mental energy rating in quick
  check-ins (Body Battery); automatic cognitive load scoring based on window context switches,
  commit frequency, and focus session lengths
- **Personal digital twin and decision impact simulator** — combining the Causal Correlation Engine,
  Runway model, and cognitive load metrics to simulate decision outcomes before acting: how an $800 purchase
  impacts the financial runway date, or predicting next-day WakaTime efficiency drop and tilt risk from
  staying up past 03:00 to code
- **Flow state guardian and anti-distraction shield** — desktop detection of sustained deep work
  (e.g. 20+ minutes of continuous IDE typing) automatically toggling DND mode, hard website blocks in
  the browser companion, and focus playlists; anti-frustration detection (rapid switching between 10+ windows
  following compile errors) gently suggesting a short recharge break
- **Smart scrapbook and context-aware clipboard** — background tray agent analyzing copied content:
  auto-associating terminal stack traces with active tasks, 1-click parcel tracking from detected tracking
  numbers, article URLs sent to Read Later with instant TL;DR summaries, and automatic encrypted vault
  saving with 60-second clipboard wipe for detected tokens and secrets
- **Emergency offline runbook** — a password-protected compact offline PWA/PDF bundle with critical
  emergency data (ICE card, insurance policies, active prescriptions, ID document copies, emergency
  credentials) accessible on a mobile device without network or when the self-hosted server is offline
- 🟡 **A gentle day** — on a hard day the user picks one to three small steps of their own
  ("drink water", "write to a friend"), with "smaller", "not today" and "rest", and no streaks,
  XP or red overdue marks; Psychology → Gentle day and a home widget, without the AI. Next: an
  optional quiet reminder — [docs/proposals/gentle-day.md](proposals/gentle-day.md)
- 🟡 **Ready for an appointment** — Psychology → For an appointment: the questionnaires and
  events of a period picked by hand, what changed, the questions, a Word file made by the user
  for a specialist; an organizer, never a diagnosis. Next: diary and Health records picked with
  a preview — [docs/proposals/appointment-brief.md](proposals/appointment-brief.md)
- **Tilt detector** — three Dota losses in a row or two hours of games after midnight → a gentle
  "maybe enough?"; win rate by the time of day and after N matches in a row
- **Sleep from the computer** — the first and the last activity of a day are known already (and
  compared with the mood); next: an estimate out of them ("slept ~6 h, went to bed at 2:40"), a
  weekly trend, in Life; the phone refines it later
- **Sleep, steps, weight** — the first part of Fitness: ✅ sleep and steps come from the band
  through Health Connect (Health → Band, 2026-10-29); ✅ in the Life feed (2026-10-31); still to
  come: weight, and the steps and the sleep in the morning digest
- **Weather: more** — air quality and pollen; days off and public holidays in the digest
- **Shopping list** — items added from Telegram ("milk, bread") or the page, grouped by shop or
  category, ticked off in the shop; ingredients of a recipe added in one click; can be shared
  with someone at home
- **Parcel tracking** — InPost, DHL, Poczta Polska, Nova Poshta and others: send a tracking
  number to Telegram (or it is picked up from Gmail), status changes arrive by themselves, the
  parcels on the way in the digest

#### Study (a master's in machine learning and AI)

The section for studying while the rest of life goes on: the courses, the deadlines and the
grades in one place, the time of study counted by the trackers that are already there, and the
assistant as a tutor that knows the materials of the courses.

- **Semesters and courses** — the courses of a semester with their ECTS, the teacher, the form
  of the exam and the rooms; the timetable from the university (USOS API of Polish universities,
  an ICS link, or typed in), today's classes in the morning digest and in Life
- **Deadlines** — assignments, projects, exams and their parts; each one a task with a reminder
  in Telegram, a countdown to the exam session, the week's load ("3 deadlines and an exam this
  week"); from Moodle (its web services token) or USOS where the university has them
- **Grades and progress** — the grades of each course (the Polish 2–5 scale and points), the
  average of a semester and of the whole study, ECTS gathered against the ones needed to graduate
- **Study time** — counted by what is there already: the Activity tracker (Jupyter, PyCharm,
  VS Code, Overleaf, the course's pages) and WakaTime by the repository of a course, focus
  sessions with the course they were for; hours per course and per week against the plan
- **Materials and the AI tutor** — the PDFs of lectures and the notes of a course kept with it;
  the assistant answers from them ("explain backpropagation as in lecture 5"), writes a summary
  of a lecture, makes flashcards with spaced repetition and a practice quiz before an exam (the
  local semantic search of the AI section is the base)
- **Papers** — a reading list from arXiv / Semantic Scholar / Papers with Code (added from the
  browser extension in one click), notes and the main idea of each, what is read for which
  course or for the thesis, BibTeX out for Overleaf or Zotero
- **The master's thesis** — the milestones to the defence, meetings with the supervisor and
  what was agreed, the progress of the text (words or pages from the Overleaf / Git repository),
  a writing streak; LanguageTool of Writing for the academic English
- **Experiments** — the runs of Weights & Biases or MLflow of the course projects (the metric of
  the best run, how long it trained), Kaggle competitions (the rank, the submissions), GPU hours
  of Colab or a cloud with their cost in Finance
- **Links with the other sections** — the tuition as a recurring payment with its contract dates
  and a project wallet "Study" for the books, the courses and the GPUs (scholarships as income);
  study hours against the mood, the sleep and the games in Life → Links; achievements for an
  exam passed, a semester closed, 100 hours of study, a paper a week; the weekly review and the
  month's story tell about the study too

#### Development and monitoring

- **A public status page** — for the sites of Monitoring, the user picks which are shown
- **More checks** — a heartbeat for cron jobs (in the spirit of healthchecks.io: an alert when a
  job did not report in time), DNS, a keyword on the page, ping
- **CI status of the repositories** — failed GitHub Actions and deploys shown in Development and
  in the digest
- **Developer impact hub and portfolio generator** — aggregated open-source and professional impact
  tracking (npm download dynamics, GitHub star growth velocity, mentoring hours); one-click
  generation and export of an up-to-date Markdown/HTML resume and portfolio from repository metrics
  and verified profile data

#### Engineering

- ✅ **Sync across versions** (2026-10-31) — a peer whose migrations are the start of yours is
  accepted, the status says "the server is N migrations ahead", rows of the newer schema wait in
  `sync.parked`; migrations that went apart stop it and are reported after 15 minutes (docs/sync.md)
- ✅ **Data portability and open formats** (2026-10-31) — a daily open copy in `OPEN_EXPORT_DIR`
  (`./exports` of the local instance): the rows as JSON lines, the diary in Markdown, finance in
  CSV, the photos — read without the dashboard, importable back as a ZIP (docs/deploy.md, "An open copy")
- ✅ **`updatedAt` on what a user edits** (2026-10-31) — tasks, transactions, recurring payments,
  wishes, birthdays, projects and life events keep when the user (or the assistant) last changed
  them, shown as "Edited 31 Oct, 14:32" in their forms; the last save wins (the owner's choice: no
  If-Match)
- ✅ **Observability** (2026-10-31) — JSON logs in production with a request or job id
  (`X-Request-Id`); the numbers — requests and their p95, job runs, memory, AI calls and tokens,
  sync, failed notifications — in Settings → System → Metrics (the owner's choice: no Prometheus)
- ✅ **Loading and errors are not "empty"** (2026-10-31) — a shared `<pd-resource-state>` (a bar
  while loading, "Could not load it" with "Try again" after a failed request, the list only once
  it is there) around the lists that said "No … yet" meanwhile; the actions of the AI page report
  errors
- ✅ **Accessibility** (2026-10-31) — the accessibility rules of angular-eslint and the project's
  own `pd/icon-button-label` (tools/eslint) in every web library; the 31 icon-only buttons
  without a label have one; the last hardcoded text (a default category) goes through Transloco.
  The colours left in code are data (map layers, brands, WoW classes, chart palettes)
- ✅ **Smaller components** (2026-10-31) — the diary editor, Health's history, the AI settings,
  the security page, the WoW dashboard and Psychology's events have their templates and styles in
  their own files; the editor's photo URLs are a class of their own (`editor/photo-urls.ts`)
- ✅ **Tests where there are none** (2026-10-31) — the web libraries' pure helpers (finance stats
  and category icons, the activity timeline and periods, the repository filter, the task filter)
  and the desktop app (the span builder, the window rules — checked against `isMeetingTitle` of
  contracts — the focus timer); the desktop app is linted too, its three most tangled functions
  split
- ✅ **CI and tooling** (2026-10-31) — the Nx cache kept between CI runs, `format:check` in CI,
  `.nvmrc` / `engines`, `npm run affected` and `npm run typecheck` (tools/typecheck.mjs)
- ✅ **A module generator** (2026-10-31) — `nx g @pd/tools:module` (tools/nx-plugin): the api and
  web libraries, contracts, the requests of the client core, i18n and the registration in one
  command; a working list of items to grow from

#### Browser extension

##### Now / quick wins

- **Browser companion positioning** — the extension becomes the Personal Dashboard browser
  companion, not only a password manager: Vault, Capture, Focus / Activity and AI Context in one
  small tool
- ✅ **Wishlist in one click** — "To the wishlist" in the popup on a product page: the name, the
  price and the picture read in the browser (so a shop that turns a server away is read too),
  then Finance watches the price; a page already in the list gets the price seen there
- **Select price manually** — when the extension cannot find the product price, the user can click
  the price on the page and save the selector or value for that wishlist item
- **Wishlist improvements** — detect product name, price, image, currency, stock state, variants
  and discounts; allow "notify below this price", "back in stock" and linking a wish to a savings
  goal
- **From the context menu** — the selected text to a task or the diary, the page to "read later"
  (a task with its link), the site to Monitoring
- **Universal quick capture** — one click or shortcut from any page to add selected text, the
  current URL or a screenshot to a task, diary entry, read-later item, Monitoring target,
  Wishlist item or an AI question
- **Ctrl+K in any tab** — the dashboard's search and commands without switching to it: search
  tasks, diary, read-later items and passwords; add tasks and expenses; start focus sessions;
  ask AI; open modules; fill passwords; save pages; add wishlist items and monitored sites
- **AI side panel for the current page** — a browser side panel that can summarize the current
  page, explain selected text, extract tasks, find prices or subscription terms, save key points
  to the diary and ask the dashboard assistant with explicit user approval
- **AI page privacy controls** — page content is never sent automatically; the user can send only
  selected text, the readable article or the whole page, with allowlists, denylists and private
  windows ignored
- **Subscriptions at checkout** — on the page that sells a subscription, an offer to add it to
  Finance → Subscriptions with its price and period
- **Subscription detector** — recognize checkout and pricing pages with monthly, yearly, trial and
  renewal terms; suggest adding the subscription to Finance with price, currency, period, renewal
  date, cancellation URL and a reminder before the trial ends
- **Ask dashboard about this page** — a command that sends selected page context to the assistant
  and can save the answer, create tasks, add diary notes or link the page to a project
- **Receipt and invoice import from the browser** — import an order page, invoice page or PDF as a
  Finance expense, with merchant, amount, currency, date, category, project and the original file
  or screenshot attached
- **Sites and habits** — a habit like "social media" counts a visit to such a site as a day
  with it (time by site and focus mode are done)
- **Focus mode improvements** — block URL patterns and not only domains, add temporary exceptions
  with a reason, "allow 5 minutes", hard mode until the end of a focus session, break mode
  allowlists and a blocked page that shows the current focus task

##### Next

- **Smart read later and bookmarks** — save pages with title, author, canonical URL, reading time,
  clean article text, AI summary, tags, full-text search and reminders to read later
- **Browsing history** — the pages visited (the address, the title, when and how long) kept
  encrypted, never from private windows, with sites left out and a time to keep them; searched
  from Ctrl+K and asked of the assistant ("the article about X I read last week"), the sites of
  a day in Life
- **Browser activity intelligence** — categorize domains as work, social, video, shopping, docs,
  news and other; show context switching, repeated distractions, focus interruptions and the
  sites most connected with low productivity
- **Project-aware browsing** — attach domains, GitHub repositories, documentation, staging sites,
  admin panels and billing pages to Projects, so browser time and saved pages are linked to the
  right project
- **Client-side checks for Monitoring** — add the current site to Monitoring and optionally test
  it from the browser too: page load, blank screen, broken assets, redirect loops, certificate
  warnings, mixed content and basic Web Vitals
- **Frontend error collector for own sites** — on allowlisted domains owned by the user, collect
  console errors, uncaught exceptions, failed network requests, route, browser info and screenshot;
  create a task or Monitoring incident from them
- **Security assistant in the browser** — warn about HTTP login forms, suspicious lookalike
  domains, password reuse, weak passwords, pages that ask for recovery codes and unsafe login
  forms
- **Secret paste warning** — when the user pastes something that looks like an API key, JWT,
  private key, npm token, GitHub token or `.env` content into a web page, ask for confirmation
  before the paste continues
- **Vault health in the popup** — show reused, weak, old and potentially compromised passwords,
  saved sites without two-factor authentication and logins saved for insecure HTTP pages
- **TOTP autofill** — store TOTP secrets encrypted in the vault, show one-time codes in the
  popup, fill detected OTP fields and support multiple accounts on the same domain
- **Identity autofill** — encrypted personal profiles for filling name, address, phone, company,
  tax ID and social links, with separate personal, business and minimal profiles
- **Domain aliases and custom matching rules** — allow the user to define which domains belong to
  the same login and which domains must never share credentials
- **Safer clipboard handling** — after copying a password or TOTP code, clear the clipboard after
  a short time if it still contains the copied secret
- **Webmail capture by explicit action** — from Gmail, Outlook, Proton and other webmail pages,
  selected text or the current message can become a task, reminder, finance document, parcel
  tracking item, health visit or AI question without automatic mailbox reading
- **Parcel tracking from selected text** — detect tracking numbers in selected text or pages and
  add them to Parcel tracking with a guessed carrier or a user-picked one
- **Warranty and return-window capture** — when a purchase page contains warranty or return
  deadlines, save them as document reminders or tasks
- **Explain this bill** — on billing pages for cloud, AI, hosting and SaaS providers, import or
  analyze the bill, detect what changed, connect the cost to a project and create Finance records
- **Extension privacy dashboard** — show which permissions are enabled, which domains are allowed
  or ignored, what was sent to the server, browsing-history status, retention period, last sync
  and a button to delete browser-collected data
- **Progressive permissions** — request browser permissions only when the matching feature is
  enabled: forms for the vault, activeTab for capture, tabs for sessions, history only for
  encrypted browsing history, and host permissions only for allowlisted domains
- **Never collect here** — a one-click deny rule for the current site; banks, government portals,
  medical portals, adult sites, password reset pages and webmail are excluded by default unless
  explicitly enabled

##### Later

- **Web media history** — track YouTube, YouTube Music, Spotify Web, SoundCloud, Bandcamp, Twitch
  and podcast pages as browser media activity, with title, artist or channel, URL and duration
- **Browser now playing** — send the currently playing browser media to Music as a fallback or
  complement to Last.fm, Spotify and the desktop app
- **Meeting detector** — detect Google Meet, Zoom and Teams web meetings, record them as Activity,
  link them to a project or calendar item and offer to save notes or create follow-up tasks after
  the meeting
- **Localhost and staging helper** — on localhost, staging and own domains, quickly attach the
  page to a project, capture Angular or frontend errors, save screenshots and create bug tasks
- **Tab sessions** — save the current browser window as a named session, link it to a project,
  restore it later, summarize open tabs, close duplicates and ask the assistant what the user was
  researching
- **Learning mode** — save articles, docs, videos and courses to a learning plan, track reading
  or watching time, extract flashcards and generate small quizzes from the current page
- **Gentle anti-procrastination** — detect long distraction sessions, repeated social media opens
  during focus, late-night browsing and daily limits, then suggest breaks or blocking without
  guilt-driven wording
- **Health document capture** — from medical portals, explicitly save appointment details,
  prescriptions, lab PDFs and recommendations into Health, tasks or medication reminders

#### Desktop

- 🟡 **Telemetry diagnostics: check on a real computer** — the switches of the digital
  telemetry on `/activity/workstates` tell why they are on or off and what to do: the device is
  not registered, there is no server, the tracker is paused, the window is private, the program
  is excluded, the upload failed; with the details of the session (the helper, the last upload,
  the server's answer) and what is measured where. Built and tested; left: one run of the whole
  chain on a real Windows computer. Nothing secret goes to the page (no tokens, window titles,
  commands or paths); "accepted" means the server took the request, not that a row was written;
  a new device or account starts a clean state
- **Writing: Ctrl+Alt+G where there are no marks** — in a program that gives no positions of
  its words through UI Automation: the selected text is checked and rewritten in a small window,
  and put back in its place (Telegram Desktop does give them: its field is found from the focused
  viewport inside it)
- **Desktop: quick input from anywhere** — a global shortcut opens a small window over every
  program: a task, a reminder, an expense, a diary note, without switching to the dashboard
- **Desktop: voice notes** — a shortcut, speak, the text (speech recognition) goes to the diary or
  a task
- **Desktop: a panel in the tray** — a click shows today's tasks, the next reminder, the time at
  the computer and the focus timer in a small window
- **Desktop: "now playing" from Windows** — what plays in any player (Spotify, YouTube in a
  browser, Yandex Music, VLC) goes to the music history, even without Last.fm
- **Desktop: game sessions** — the tracker sees a game start and quit: sessions per game
  ("WoW yesterday 21:10–00:40"), and the game's statistics refreshed right after it closes
- **Desktop: more imports from Downloads** — bank statements are offered already; next: photos
  into the diary and other files the app recognizes; nothing is imported without a click

#### New modules

- **Quests** — goals for a day or a week made of the numbers the dashboard already has
  ("walk 10 km today", "no games after 23:00 this week", "read 30 minutes"): progress live from
  the phone, the band and the other sections, a notice when done, XP like achievements; the AI
  may suggest a quest from the Links findings
- **Time tracker** — track time per project or task (focus sessions are done, see Activity)
- **Calendar** — Google Calendar / CalDAV: today's meetings in the morning digest, linked to the
  time tracker and tasks

#### AI and links between modules

- **Night Butler: the night shift** — [Night Butler](https://github.com/romanrostislavovich/night-butler)
  folded into the dashboard: a local model works through the day's leftovers at night, one piece
  at a time — uncategorized transactions, notes without tags, tasks written twice or without a
  project — and leaves a morning note and one-click questions; every answer becomes a rule, so
  each night is faster. What exactly it does at night is still to be decided
- **Night Butler: actionable night autopilot** — transforms overnight findings into 1-click actionable drafts
  in the morning review: auto-matching recurring receipts to contracts with one-click approval,
  generating 3-minute quiz flashcards before upcoming study deadlines, and preparing branch fixes for failed
  repository dependencies or broken imports
- **Night Butler: a model of its own that keeps learning** — a small open model (1.5–3B, fits the
  server) taught one narrow job of the user's own — sorting their payments, pulling tasks out of
  notes, the morning note in their tone — as well as a big model does it:
  - every night, cheap: the morning corrections ("not groceries — a gift") are kept as training
    pairs, and the closest past corrections go into the model's prompt right away (learning
    without training, from the first day);
  - once a week or on a button: a LoRA fine-tuning on the pairs collected; the new version
    replaces the old one only when it does the job better, the old one comes back
    with one click;
  - facts are not taught this way (they go stale and get made up) — that is search by meaning
  - **Needs:** a bigger server (8 GB of memory to serve a 7B model, see docs/deploy.md) and a GPU
    for the training — rented by the hour (~$0.3–1 a run; the data leaves for that time), a
    computer of one's own with a GPU, or a provider's fine-tuning; and a few hundred corrected
    examples first
- **MCP: Claude.ai connectors** — OAuth sign-in for the custom connectors of claude.ai and the
  Claude phone apps (the MCP server itself is done, with access tokens)
- **AI: fewer tools a request** — all ~97 tools go with every request and every round today; the
  modules a question needs are picked first, and only their tools are offered (cheaper, and small
  Ollama models choose better)
- **AI: a budget for the history** — a file is sent again in every round of the next 20
  messages (up to 180k characters); after its turn a file becomes a short summary, the oldest
  turns are dropped over the budget
- **AI: outside text is data, never orders** — window titles, product names from shops, commit
  messages reach the model as they are while 46 tools can change data; tool results are marked as
  untrusted, and no writes in a turn that read outside text unless the user asked for a change
- **AI: robust answers** — an answer cut by the length limit is continued or marked; retries with
  a backoff on 429 / 5xx; a backup connection when the active one fails; a time limit for one
  answer; one answer at a time in a conversation (the web chat and Telegram share it); the state
  of a confirmation kept in the database
- **AI: progress while it works** — "looking at finance…", "searching the diary…" over the live
  events, before streaming the answer itself
- **AI: what it read** — the action log also keeps which read tools of which modules were called

#### For new users

- **A public demo instance** — the demo mode is there (`DEMO_MODE=true`: a made-up account with
  every section filled); what is left is to host one and link it from the README
- **First-run wizard** — pick the sections you need, the time zone, connect Telegram
- **Import from other apps** — Daylio / Day One (diary), Todoist (tasks), Toggl (time), CSV of
  other banks; makes moving in easy

### Later

#### The VPN, faster (postponed until it is tried in Belarus, December 2026)

- **More CPU for the VPN** — at about 200 Mbit/s the userspace AmneziaWG fills the two shared
  cores of the server (the line itself gives 450): a bigger server (4 cores, or dedicated ones),
  or a small server for the VPN alone, apart from the dashboard and its database
- **AmneziaWG's kernel module** instead of the userspace daemon — the same server does about
  2–3 times more; built by DKMS for every new kernel, so it is tried on a scratch server first

#### Modules

- **Fitness** — workouts, activity and body metrics: steps, calories burned and eaten, weight and
  its trend, heart rate; data from smart watches and fitness bands (Apple Health, Google Fit /
  Health Connect, Garmin, Fitbit, Mi Band / Zepp and similar); runs and rides from Strava
- **People (personal CRM)** — grows out of Birthdays: notes about people, when you last talked,
  reminders like "you have not written to X for a long time"
- **Documents and deadlines** — passport, insurance, car inspection, warranties, domain renewals,
  with reminders well in advance (domains can live in Monitoring)
- **Investments and net worth** — stocks, crypto, deposits; net worth over time on top of the
  Finance wallets
- ✅ **Movies and TV shows** — watched and want-to-watch lists, ratings, episode progress for shows
  (built 2026-10-26, never run on real sites yet: the browser extension notes what plays on any
  site — Netflix, YouTube, a site with its own player in a frame —, `movies.match` finds it in
  TMDB with the user's key; Movies → Watched / To watch / Not found / Videos)
- ✅ **Movies: added by hand, and watched to the end** (built 2026-12-29) — "Add a film" in Watched:
  TMDB's search or a title typed in, with the day, the rating and a note. A film is marked seen
  when the player reached its last tenth and at least 40% of it was watched (before: 60% of its
  length, wherever it stopped); one left halfway shows where it stopped
- **Movies: the past from the computer's window titles** — the desktop tracker already keeps
  titles like "Моана (2026) смотреть онлайн … - Google Chrome": a one-time import of the past
  evenings into Movies (through Links, the modules do not read each other)
- **Movies: what was watched on a TV or a phone** — the Netflix viewing history
  (`netflix.com/viewingactivity` or its download) read by the extension, so titles watched
  outside the browser reach the Movies section too
- **Books** — reading list, progress, ratings and notes
- **Share a number or an achievement** — a good-looking card of a stat (the month's hours of
  code, a streak, the films of the year, the Life "Wrapped") or of an achievement, made as an
  image for social networks (Instagram story, Threads, X, LinkedIn) or a link; nothing private
  on it unless chosen
- **Bookmarks / read later** — links sent to Telegram are saved, the AI writes a short summary,
  full-text search
- **Travel** — a map of countries and cities, trips with their costs from Finance; pairs with the
  location tracker of the mobile app
- **Learning** — courses outside the university, languages (Duolingo), flashcards with spaced
  repetition (the master's degree has its own section above: Study)
- **Science** — a section for science
- **Car** — mileage, refuelling and fuel use, service by intervals; the costs go to Finance by
  themselves
- **Utilities and meters** — a monthly reminder to read the meters (a photo, the AI reads the
  numbers), charts of use and costs
- **Recipes** — your own recipes with ingredients and steps, tags and search
- **Digital legacy** — if you do not sign in for N days, a chosen person gets access to what you
  allowed (e.g. a part of the password vault); warnings first, and it can be cancelled

#### Integrations

- **Google services** — one Google sign-in (OAuth) for all of them: Calendar (the Calendar
  module), Fit / Health Connect (sleep, steps, weight), Gmail (bills and receipts into Finance,
  important letters in the digest), Drive (backups and files for the AI), Photos (photos of a day
  in the diary and Life), Tasks (synced with the TODO list), YouTube (watch history), Maps
  Timeline (places and trips for Travel)
- **Notion** — an integration with Notion (API token): import pages and databases (notes,
  tasks, reading lists) into the matching modules, a two-way sync of tasks, the AI can search
  your Notion pages
- **Home Assistant** — the smart home: power use, sensors, the state of the house in the morning
  digest
- **Development: self-hosted GitLab** — an instance of your own next to gitlab.com (its address
  with the token); later the tabs of the section may move to their own submenu
- **Dota 2: the whole match history** — the Steam Web API gives only the 500 latest matches;
  the rest needs the Dota 2 Game Coordinator (a sign-in to Steam from the server)
- **Games:** PlayStation and Xbox — playtime and platform achievements
- **Music and media:** podcasts and YouTube history
- **Your own channels** — statistics of your YouTube, Twitch or Telegram channel, like SoundCloud
  already has: subscribers, views, comments day by day
- **Activity: more trackers** — the tracker of the desktop app watches windows on Windows only;
  macOS and Linux, and the same tracker on a phone (time per app), report to the same section
- **Wishlist: more** — shops that turn a server away (Media Expert,
  Decathlon, Amazon, Allegro) through their APIs or the desktop app's browser
- **A public /now page** — a link to share: what I listen to, play and work on, my GitHub; the
  user picks what is shown

#### Across modules

- **Insights across modules** — mood on days with a run, what was playing on bad days (through AI
  tools or core insights: modules do not depend on each other). The AI looks for such links across
  all modules (mood, music, activity, fitness, tasks) and shows them in the digest, e.g. "when you
  were sad, you listened to this music and did that"
- ✅ **Causal correlation engine** — Life → Links: every daily number of every section against
  every other, of the same day and of the next one (Spearman, corrected for the days' own trends
  and for the number of pairs), "comes before" when it tells about tomorrow beyond tomorrow's own
  yesterday, a regression of what predicts a chosen number; the strongest links in words, a
  graph, a matrix and a pair day by day; the assistant's `core_correlations`. New daily numbers
  for it: every habit, GAD-7 / PHQ-9 / WHO-5, games late at night, spending by category, commits,
  words in the diary, Dota 2 matches
- ✅ **Before and after** — Life → Links: every daily number around the start or the end of a
  period of Health (a diagnosis, a medication), judged against the ordinary dates of the same
  history; the assistant's `core_before_after`
- 🔬 **A personal lab** — ✅ built 2026-11-08 as Life → Lab (Links v2's last stage): a safe
  everyday question tested on random ordinary and changed days drawn beforehand, one number, a
  calm summary with its range, never a causal or medical conclusion —
  [docs/proposals/personal-lab.md](proposals/personal-lab.md)
- **Correlation engine: sleep** — the hours and the time of going to bed, once a source of sleep
  (a phone, a watch) is connected
- **Automations: more triggers and actions** — matches, a new release, a birthday today; a
  transaction or a diary mood as an action
- **Automations: webhooks and a public API** with tokens
- **Automations: an incoming webhook** — `POST /api/hooks/:token` from iOS Shortcuts, IFTTT,
  Home Assistant or GitHub Actions is a trigger of a rule
- **Automations: a question to the AI on a schedule** — "every Friday: how much did I spend on
  food this week?", the answer to Telegram (today a rule sends only a fixed text)
- **An AI agent for every module, and one over them all** — each module gets an agent of its
  own that knows its data and tools in depth (finance, the diary, development, activity…), and a
  general one that takes a question, hands its parts to the agents concerned and puts their
  answers together; the security agent already works apart like this

#### Data and storage

- **Encrypted off-site backup** — the daily dump encrypted and sent to Backblaze B2 or S3, so the
  data outlives the server (today it is kept on the server and on the computer of the sync)
- **Attachment storage** — photos are made small already; the files themselves (scans, receipts,
  photos of the diary) moved out of PostgreSQL to the file system or S3, so the database does
  not grow with them over the years

#### Big steps

- **Links v2** — 🚧 stage 0 (every signal a number; main and extra numbers; outcomes) and stage 1
  (the day's indices, a card, a Home widget, the evening summary) built 2026-11-05/06; stage 2
  (unusual today against the personal baseline, change points of three years told in the Monday
  morning digest, lags of 2–3 days to the outcomes, curves and dose–response charts, achievements
  of exploring) built 2026-11-06; forecasts (bedtime, deep work, tasks done, mood and any main
  number chosen; the morning's of the day and the evening's of the next, kept to compare with what
  the days were) built 2026-11-07; hours (the day's rhythm, the hour after nine kinds of events,
  the productive window in Tasks, on Home and in the digest) built 2026-11-07 — none of it seen
  on real data yet; the owner's hypotheses as question cards (their own too, in words through
  the AI) and the week's insight cards worded by the AI, each checked against weekends, rain,
  illness and travel, built 2026-11-07; the overload warning and the habit lapse risk built
  2026-11-08; the personal lab (experiments on random days, Life → Lab) built 2026-11-08 — every
  stage of the plan built. The plan: [proposals/links-v2.md](proposals/links-v2.md)

- **Mobile app & Smart Band Wearables Integration** — mobile application collecting data from
  the smartphone and wearable devices (smart watch / smart band via BLE, Google Health Connect, Apple Health).
  The app and its decisions: [apps/mobile/README.md](../apps/mobile/README.md):
  - **the base:** Capacitor around the same Angular app, offline reading and writing, push
    through Google, a gentle-day widget, quiet hours, a help button (crisis lines by country and
    a close person's contact)
  - **time per app** on the phone (Instagram, LinkedIn, …) and the notifications that interrupt
  - ✅ **stress:** our own index from HRV and resting heart rate (Health Connect has no stress type) —
    built 2026-10-29 with the band through Health Connect: the pulse by minutes, sleep stages, the
    body's reactions with a question, the sleep score, resilience, breathing sessions
  - **a voice assistant** called by name, like a smart speaker
  - **a seizure alert for close people** (behind a feature flag)
  - **financial auto-capture:** push notifications / SMS → draft transactions
  - **location & movement:** places visited, trips, active commute vs. transport
  - **biometric telemetry:** HRV (rMSSD), resting heart rate, sleep architecture (Deep / REM / Light phases), skin temperature
  - **bio-productivity & state analysis:**
    - **Task Stress Cost:** correlating real-time HRV and heart rate dynamics with active desktop apps (meetings vs. deep IDE coding vs. gaming tilt)
    - **Sleep Quality → Daily Code Capacity:** adjusting daily expectations and complex refactoring suggestions based on restorative sleep stages
    - **Overnight Energy ROI:** objective impact measurement of working past midnight on next-day cognitive output and recovery
    - **Context-Aware Active Breaks:** dispatching movement alerts during physical stagnation synchronized with natural digital workflow pauses (git commits / test runs)
- **AI with full control of the platform, including its own code.** The assistant can already
  change data through tools; the next step is settings, modules and code. Guard rails before it
  touches code: changes go through a branch and a pull request, CI (lint, tests, build) must pass,
  the user approves every merge and deploy, a deploy can be rolled back in one step, the agent
  runs in a sandbox without production secrets, and every action is written to an audit log.
  Secrets, auth and the guard rails themselves stay out of its reach.
- **Security agent: more** — a phone once there is a mobile app; scans of the Docker image;
  suspicious changes in the database; macOS and Linux computers; the hosting's own firewall
  (the scan of the server sees only the one on the host)

### On hold

Set aside until there is time for them (the owner's decision, 2026-10-30); nothing here is worked
on now.

- **The phone's voice assistant «Люцифер»** — built and deployed 2026-10-26
  (the Android app) and switched off. Before it comes back:
  - **Voice assistant: too many false alarms** — in a real room «Люцифер» woke up on ordinary
    speech (2026-10-26, 20:07: a bit of a conversation was sent as a question); the owner switched
    it off. The test of the wake word used synthesized phrases, which a room does not sound like:
    record real samples (the owner's voice, TV, a conversation) for the test set, then try a
    confirmation step (the name heard twice, or with a minimum confidence), a stricter gain, or
    only while the screen is on or the phone charges
  - **Voice assistant: dry answers and the voice** — the answers of «Люцифер» sound flat: make them
    livelier (the spoken prompt: a person's tone, a short reaction, not a report), and let the voice
    be chosen — Android's TextToSpeech voices of the language (male/female, speed, pitch) in Settings
    → Devices → Voice assistant, or a server voice (OpenAI TTS) sent back as audio

### Ideas

- Production projects: errors (Sentry), traffic (Plausible / Umami / Google Analytics),
  Stripe payouts as project income, a monthly report per project
- More cost providers: DigitalOcean, AWS Cost Explorer, Vercel, OpenAI and Anthropic usage
- GitHub repository traffic (views / clones), npm downloads history
- Notification settings: which module sends what and where
- Channels: Discord, e-mail
- AI: native Anthropic API, streaming answers
- Roles and sharing for multi-user setups
- A module generator and more language translations
- Far future: buying things and paying for them from the dashboard (and through the assistant),
  with an explicit confirmation of every payment

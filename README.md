# Personal Dashboard

[![CI](https://github.com/romanrostislavovich/personal-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/romanrostislavovich/personal-dashboard/actions/workflows/ci.yml)
[![Security](https://github.com/romanrostislavovich/personal-dashboard/actions/workflows/security.yml/badge.svg)](https://github.com/romanrostislavovich/personal-dashboard/actions/workflows/security.yml)
[![Release](https://img.shields.io/github/v/release/romanrostislavovich/personal-dashboard)](https://github.com/romanrostislavovich/personal-dashboard/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**A self-hosted, data-dense personal command center and telemetry ecosystem.**

_Track your digital footprint, monitor infrastructure, analyze habits, and maintain absolute data sovereignty._

---

## 🌟 Overview

**Personal Dashboard** is an opinionated, local-first ecosystem designed to consolidate fragmented
aspects of daily life into a single, high-density interface. Moving away from cloud-dependent
tracking apps, this project gives full ownership over personal telemetry, productivity metrics,
financial flows, and system health.

Built with a modular philosophy, it bridges desktop telemetry (Windows), mobile sensor data
(Android), local automation, and AI-assisted insights.

The interface is in English and Russian.

![A 40-second tour: links between every daily number, achievements, the home page, search across every section, finance, activity, development, monitoring and music](docs/images/demo.gif)

<p align="center">
  <a href="docs/desktop.md"><img alt="Desktop app: Windows, macOS, Linux" src="https://img.shields.io/badge/Desktop-Windows%20·%20macOS%20·%20Linux-0078D4?style=for-the-badge&logo=electron&logoColor=white"></a>
  <a href="apps/mobile/README.md"><img alt="Android app" src="https://img.shields.io/badge/Android-app-3DDC84?style=for-the-badge&logo=android&logoColor=white"></a>
  <a href="apps/extension/README.md"><img alt="Browser extension for Chrome" src="https://img.shields.io/badge/Browser-extension-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white"></a>
</p>
<p align="center">
  <a href="#run-it"><img alt="Web and an installable PWA" src="https://img.shields.io/badge/Web-PWA-5A0FC8?logo=pwa&logoColor=white"></a>
  <a href="#highlights"><img alt="Telegram bot" src="https://img.shields.io/badge/Telegram-bot-26A5E4?logo=telegram&logoColor=white"></a>
</p>

> **Status:** a personal project, used every day by its author. It works and is tested, but
> before 1.0 an update may need attention — read the [changelog](CHANGELOG.md) first.

## Sections

|                     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 💰 **Finance**      | wallets, main currency, budgets, subscriptions, net worth, your bank directly, a wishlist (prices watched, an Excel list for gifts)                                                                                                                                                                                                                                                                                                                                                                                    |
| 📔 **Diary**        | Markdown per day, mood, an evening check-in (energy, anxiety), tags, photos, year heatmap, "on this day"                                                                                                                                                                                                                                                                                                                                                                                                               |
| 🧠 **Psychology**   | mood patterns, check-ups, life events, a gentle day for hard days, a brief for an appointment                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 🌱 **Habits**       | quitting alcohol, smoking or your own, building the gym or your own: runs, an evening question in Telegram                                                                                                                                                                                                                                                                                                                                                                                                             |
| 🔑 **Passwords**    | a password vault like 1Password: encrypted on the device with a master password, the server keeps only ciphertext                                                                                                                                                                                                                                                                                                                                                                                                      |
| 🩺 **Health**       | one medical history across countries: visits, ICD diagnoses, medications, documents, vaccinations, an emergency card and a summary for a doctor; a band through Health Connect and Google Health: the pulse by minutes, sleep stages, HRV, a stress index, body reactions; the live pulse over Bluetooth with an alarm you cannot miss                                                                                                                                                                                 |
| 🎬 **Movies**       | films and shows watched (noticed by the browser extension), ratings and notes (Telegram asks "how was it?" an hour after a film), a list to watch with TMDB search                                                                                                                                                                                                                                                                                                                                                     |
| ✅ **Tasks**        | TODO list with short / normal / long-running tasks, steps ("Move" → "Pack", "End the lease"; done by itself with the last one), repeating tasks, reminders at your local time ("Done" also stops a repeating one)                                                                                                                                                                                                                                                                                                      |
| 👨‍💻 **Development**  | repositories, stars, releases, npm downloads, contribution streaks, coding time                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 🎧 **Music**        | listening history from Last.fm or ListenBrainz (you choose), tops with genres (Last.fm tags), now playing, your own tracks' stats                                                                                                                                                                                                                                                                                                                                                                                      |
| 🎮 **Games**        | Steam library, Dota 2 matches, WoW characters put on the page by a Battle.net sign-in, WoW Forever too (gear, Mythic+, raids, PvP, alt and level-cap achievements), Xbox gamerscore and achievements                                                                                                                                                                                                                                                                                                                   |
| ⏱️ **Activity**     | time at the computer per program, project and day, Pomodoro, work contexts, how the day goes (deep work, draining time, the restless phone)                                                                                                                                                                                                                                                                                                                                                                            |
| 📡 **Monitoring**   | uptime every 5 minutes, response time, SSL expiry, down / up alerts                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 🌤️ **Weather**      | today and the week ahead, what to wear — tuned to how you take the cold                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 🎂 **Birthdays**    | countdowns and reminders                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 🚀 **Projects**     | your sites and services — finance, monitoring and AI refer to them                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 📖 **Life**         | one feed of any day across every section, a daily chronicle, a "Wrapped" of the month or the year, Links between every daily number                                                                                                                                                                                                                                                                                                                                                                                    |
| 🤖 **AI**           | a chat over all your data that can act — add, change, remind — with DeepSeek, OpenAI, Ollama or any OpenAI-compatible model                                                                                                                                                                                                                                                                                                                                                                                            |
| ✍️ **Writing**      | spelling and grammar by LanguageTool on your own server and rewrites by the AI — on its page, in the browser extension and the desktop app                                                                                                                                                                                                                                                                                                                                                                             |
| 🛡️ **Security**     | what the security agent found on the dashboard, the server, your computers, the phone and the repositories — the worst first, with what to do                                                                                                                                                                                                                                                                                                                                                                          |
| 🔐 **VPN**          | your own AmneziaWG on the server: devices with QR codes, switched on and off from the desktop and phone apps or the assistant, "no internet while the VPN is down", who is online, traffic by day, a new network told about, sites like Preply through Cloudflare WARP                                                                                                                                                                                                                                                 |
| 🖼️ **Screenshots**  | the desktop app's screenshots, the same folder on every computer and on the server                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 🏆 **Achievements** | ~260 across every section, a sixth of them secret until earned, an archive of retired ones, XP and a player level; quests — 3 for the day and 2 for the week from your own usual numbers, picked by the assistant or the rules, rest-only when overloaded, paused on a gentle day, skip any; the level gives titles, accent colours and a badge at the avatar, a done quest adds game minutes (10 / 20, up to 30 a day); a new level and today's quests in the morning digest, the day's quests in the evening summary |

Every section is a module: hide what you do not use, or [write your own](docs/architecture.md) —
`npx nx g @pd/tools:module` makes a working one in one command.

## Integrations

- **AI:**
  ![DeepSeek](https://img.shields.io/badge/DeepSeek-4D6BFE?logo=deepseek&logoColor=white)
  ![OpenAI](https://img.shields.io/badge/OpenAI-412991)
  ![Ollama](https://img.shields.io/badge/Ollama-000000?logo=ollama&logoColor=white)
  ![OpenAI-compatible API](https://img.shields.io/badge/OpenAI--compatible%20API-6E6E6E)
- **Messaging:**
  ![Telegram](https://img.shields.io/badge/Telegram-26A5E4?logo=telegram&logoColor=white)
  ![Firebase push](https://img.shields.io/badge/Firebase%20push-DD2C00?logo=firebase&logoColor=white)
- **Code:**
  ![GitHub](https://img.shields.io/badge/GitHub-181717?logo=github&logoColor=white)
  ![GitLab](https://img.shields.io/badge/GitLab-FC6D26?logo=gitlab&logoColor=white)
  ![Bitbucket](https://img.shields.io/badge/Bitbucket-0052CC?logo=bitbucket&logoColor=white)
  ![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=white)
  ![WakaTime](https://img.shields.io/badge/WakaTime-000000?logo=wakatime&logoColor=white)
- **Music:**
  ![Last.fm](https://img.shields.io/badge/Last.fm-D51007?logo=lastdotfm&logoColor=white)
  ![ListenBrainz](https://img.shields.io/badge/ListenBrainz-353070?logo=musicbrainz&logoColor=white)
  ![Spotify](https://img.shields.io/badge/Spotify-1DB954?logo=spotify&logoColor=white)
  ![SoundCloud](https://img.shields.io/badge/SoundCloud-FF5500?logo=soundcloud&logoColor=white)
- **Games:**
  ![Steam](https://img.shields.io/badge/Steam-000000?logo=steam&logoColor=white)
  ![Dota 2](https://img.shields.io/badge/Dota%202-BF2E1A?logo=dota2&logoColor=white)
  ![World of Warcraft](https://img.shields.io/badge/World%20of%20Warcraft-148EFF?logo=battledotnet&logoColor=white)
  ![Xbox](https://img.shields.io/badge/Xbox-107C10)
- **Money:**
  ![Enable Banking](https://img.shields.io/badge/Enable%20Banking-2E7D32)
  ![ECB rates](https://img.shields.io/badge/ECB%20rates-003299)
  ![Hetzner Cloud](https://img.shields.io/badge/Hetzner%20Cloud-D50C2D?logo=hetzner&logoColor=white)
  ![DeepSeek costs](https://img.shields.io/badge/DeepSeek%20costs-4D6BFE?logo=deepseek&logoColor=white)
  ![Bank statements PDF · Excel · CSV](https://img.shields.io/badge/Bank%20statements%20PDF%20·%20Excel%20·%20CSV-6E6E6E)
- **Places:**
  ![OpenStreetMap](https://img.shields.io/badge/OpenStreetMap-7EBC6F?logo=openstreetmap&logoColor=white)
  ![Google Maps](https://img.shields.io/badge/Google%20Maps-4285F4?logo=googlemaps&logoColor=white)
  ![Google Places](https://img.shields.io/badge/Google%20Places-4285F4?logo=googlemaps&logoColor=white)
- **Health and films:**
  ![Google Health](<https://img.shields.io/badge/Google%20Health%20(Fitbit)-4285F4?logo=fitbit&logoColor=white>)
  ![Health Connect](https://img.shields.io/badge/Health%20Connect-34A853?logo=android&logoColor=white)
  ![TMDB](https://img.shields.io/badge/TMDB-01B4E4?logo=themoviedatabase&logoColor=white)
- **Other:**
  ![Open-Meteo weather](https://img.shields.io/badge/Open--Meteo%20weather-FF8C00)
  ![LanguageTool](https://img.shields.io/badge/LanguageTool-45A1FC?logo=languagetool&logoColor=white)
  ![AmneziaWG](https://img.shields.io/badge/AmneziaWG-1C1C1C?logo=wireguard&logoColor=white)

Everything is connected in Settings → Integrations, each with a step-by-step guide —
see [docs/integrations.md](docs/integrations.md).

## Run it

One Docker image (amd64 / arm64), PostgreSQL next to it:

```bash
cp .env.example .env          # set JWT_SECRET, ENCRYPTION_KEY, ADMIN_EMAIL, ADMIN_PASSWORD
docker compose up -d --build  # → http://localhost:3300
```

Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`: the user is created on the first start, database
migrations run by themselves.

**Just looking?** Add `DEMO_MODE=true` to `.env` before the first start: the login page gets a
"Try the demo" button that opens a made-up account with every section filled — nothing to
connect. Its data is made anew every night; do not use it together with your own.

Put HTTPS in front of it (Caddy, Traefik, nginx) and set `PUBLIC_URL`. A ready server setup with
Caddy, daily backups and one-command updates: [docs/deploy.md](docs/deploy.md). Prebuilt image:
`ghcr.io/romanrostislavovich/personal-dashboard`.

Desktop installers are in [Releases](https://github.com/romanrostislavovich/personal-dashboard/releases)
— [docs/desktop.md](docs/desktop.md). The password vault in Chrome (fills, saves, generates):
[apps/extension](apps/extension/README.md). Run a local copy that works offline and syncs with the
server: [docs/sync.md](docs/sync.md). Use your data from Claude Desktop, Claude Code or Cursor
(MCP): [docs/mcp.md](docs/mcp.md).

## Development

```bash
npm install && cp .env.example .env
npm run db:up                 # PostgreSQL in Docker
npm run dev                   # API on :3300 + web on http://localhost:4200
```

Nx · Angular · NestJS · PostgreSQL + Drizzle · pg-boss · grammY · Electron. How it fits together:
[docs/architecture.md](docs/architecture.md) · what is done, partial and next: [docs/roadmap.md](docs/roadmap.md) ·
how to help: [CONTRIBUTING.md](CONTRIBUTING.md) · security reports: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)

Personal Dashboard is an independent project. It is not affiliated with, endorsed or sponsored
by GitHub, GitLab, Atlassian, WakaTime, Valve, Blizzard, Microsoft, Google, Spotify, Last.fm,
ListenBrainz, SoundCloud, TMDB, OpenAI, DeepSeek, Telegram, Hetzner or any other service it connects to; their
names, trademarks and APIs belong to their owners. You connect your own accounts with your own keys and are
responsible for following the terms of each service — including the shops whose pages the
wishlist reads once a day to learn a price.

<a href="https://www.themoviedb.org"><img alt="TMDB" height="12" src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg"></a>
This product uses the TMDB API but is not endorsed or certified by TMDB.

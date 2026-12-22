# The year 2026 — one-off, delete on 2027-01-05

The year as slides to share (`/life/year-2026`). No table, no setting, no migration. To remove:

1. Delete this folder and `docs/design/year-2026/`.
2. Delete `libs/shared/contracts/src/lib/year-2026.ts`,
   `libs/client/core/src/lib/modules/year-2026.ts` and
   `libs/modules/music/api/src/lib/music-year-2026.controller.ts`.
3. Find what mentions them and delete those lines: `git grep -niE "year-?2026"` — the two
   `index.ts`, `music.module.ts`, `life.module.ts` (the route and the command), `summary.page.ts`
   (the link) and `year2026` in `i18n/en.json` and `ru.json` of Life.
4. `npm uninstall @capacitor/share mediabunny` and the fonts named in `slides.ts` (check
   with `git grep` that nothing else took them), then `npx cap sync android` in `apps/mobile`.
5. Lint and types of life-web, music-api, contracts and client-core; the build; a deploy.

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Read and search what is said in a recording, and play from the line that was found. The player offers it if the archive holds a text with times, as for most old radio shows, and loads it only when somebody opens it (#239).
- A sleep timer for reading aloud, next to voice and speed. It lets the sentence end, keeps the place, and is the same timer as in the player (#238).
- Go on with reading aloud at the paragraph where it ended, also after closing the app. The place belongs to exactly this text, is part of the backup, and can be forgotten with one press (#238).
- Read a finished story of the Storyteller aloud, in the language it was written in. The app remembers that language with the story, also in the backup; for older stories it asks for a voice (#238).
- Read books aloud in the Scriptorium and in the reader for books without scanned pages, from the selected words or from the first line in sight, with the voices of the device only. The sentence that is read is marked, paragraphs can be skipped, speed and voice are remembered, and music or a film stops for it. Without a voice for the language of the book the app says so, and sends the text to nobody (#238).
- Add up to three finds from the library to an idea in the Storyteller. Only title, creator, kind and year go to the AI provider, and the finds stand below the story, marked as real next to a text that is made up (#144).
- Finds made by war offices or listed under propaganda or racism come with a note that puts them in context, and never stand in "Added on this day" (#186).
- Show every part of a film find, such as the episodes of a series, with its length and folder. After the end of a part the next one is offered, and starts by itself only if the settings say so (#181).
- Offer the subtitles of films, also those that the archive made automatically, and the size of the picture if there are several. The same film in two qualities counts as one film (#181).
- Add the shelf “Go on” at the top of the start page, with the books, series and recordings that were begun, how far that is, and a button to take one off. It is only there, and only loaded, if something was begun (#183).
- Show recordings and films on the lock screen with title, creator and cover, and answer its buttons and those of a headset: play, pause, next, previous, 15 seconds back, 30 seconds on. The player also notices when a call stops the sound (#183).
- Open the whole app without a connection after one visit. The rest of the app is stored in the background, a notice says when a new version is ready, and an open tab keeps the files of its own version. With a weak connection the app no longer waits (#219).
- Keep covers on the device, so that they show without a connection and are not loaded again at every visit (#182).
- Choose the speed of a recording, from 0.75 to 2 with voices as high as before, and a sleep timer that fades out after 15 to 60 minutes or stops at the end of the part. The speed is remembered for spoken word and never applied to music (#183).
- Remember the place in every recording and film, also after closing the app, and go on there. Books and series open with the part that was on, and seen parts stay marked. The places are only on the device and part of the backup (#183).
- Add the shelf “Free at last” for Public Domain Day: nine works that are free in the United States and in Germany, each checked by hand, with the reason for both countries, and a list of what is missing and why. It stands on the start page through January 2027 and then in Books (#184).
- Add the Books lending discovery filter (`collection:inlibrary`), validated single Open Library edition links (`OL…M`), safe provider handoff panels (`BookLendingPanel`, `BooksLendingLinks`), restricted file/OCR/AI guards, explicit public metadata refresh, abortable Scriptorium document switching, and updated DE/EN LCP borrowing help (#143).
- Add scoped Books discovery filters (title/author search, language, publication year range, sort, and clear reset) and an explicit “Add to Scriptorium” handoff with factual file availability preview and duplicate protection (#128).
- Add a dedicated **Books** discovery view (`?view=books`) with a daily book pick, curated book shelves, synchronized navigation/command-palette/backup registries, and a localized `BookReaderModal` with a direct link to the original on archive.org while keeping Scriptorium independent (#128).
- Follow the system/browser language automatically (`System`) with live `languagechange` switching between German and English, while keeping manual overrides and backups intact.
- Connect the Files tab in item details to the Download Manager for bounded files (up to 8 MiB) with progress, cancel, retry, byte-length verification, and direct-link fallback for large or unknown-size files (#118).
- Connect a manual OpenRouter key in AI settings, verify access, and explicitly select an eligible free model. The AI Archive records the selected and reported model when available (#127).
- Sign in with an OpenRouter account and return to the previous app view. The authorized access key is checked separately and stays in memory (#119).

### Changed

- A key card lies next to a running game, with the keys of its system or console where they are the same in every game, and a field for your best result. The result is kept in the library (#122).
- Every public profile has an address of its own, to share, to bookmark, or to open in a new tab. No email address ever stands in it (#144).
- The page of a profile has a tab “About”, with what a collection says about itself and similar profiles, and lists the collections within a collection, such as the 9,370 within the Live Music Archive (#144).
- Browse the Uploader Hub by pictures: profiles and collections show their own sign from the archive, or a symbol where there is none. Profiles and collections have a tab each, the categories stand there with their numbers, whom somebody follows is one of them, and the 67 collections are a list instead of one field (#144).
- Add thirteen profiles to the Uploader Hub, each looked up in the archive. Music, video and software had none at all. “The LEGO Archive” is gone, because the archive finds nothing under that name any more. The collection `toronto` is now called “Canadian Libraries”, as in the archive (#144).
- Similar finds now have something in common: a row by the same creator and a row on the same topic, which names the topics. Before, every find of a collection had the same ten neighbours. A shelf that was left no longer keeps loading (#185).
- Suggest finds only from collections that somebody looks after. The start page, “New in the archive”, trails and For You leave out open uploads, copies named after releases and finds that cannot be opened. The search stays complete (#179).
- Bring the **Scriptorium** workspace (`ScriptoriumHub`, `WorksetListItem`, `WorkspacePanel`, `DocumentListItem`, `AddDocumentModal`, `DocumentReader`, `DocumentSearchBar`, `AnalysisToolbar`, and `AskAIModal`) onto the cassette design tokens across light, dark, and sepia themes, switch all German copy to informal “Du”, localize workset deletion confirmation, remove nested interactive buttons and hover-only touch actions, and route document search through a TanStack Query hook (#117).

### Fixed

- Subtitles that the archive made from others no longer stand twice in the choice for a film (#239).
- The Tab key stays in a dialog that ends with buttons it does not stop at (#239).
- A dialog takes the focus back if the button that had it goes away, such as “Try again” once that worked (#239).
- The panels of the player open at the next try if they did not load the first time (#239).
- Reading aloud says so when the browser refuses at once or a voice falls silent without a word, and can be tried again. A voice that is only installed later no longer begins by itself (#238).
- Every name in the bottom bar is whole again on phones up to 360 px wide, and dialogs leave more room for their content on a phone held sideways.
- Saved games did not start any more after a backup was restored, because the backup left out their machine (#122).
- “Back” on the page of a profile led to the start page if another profile was opened before. It now leads to where the first one was opened (#144).
- Descriptions no longer break in the middle of a sentence, their lists stay whole, and links without a text are left out.
- Open finds whose title, date, license or uploader is missing or a list. One odd field had hidden the whole find. A find without a title is shown with its identifier (#120).
- Show every kind of find in "Added on this day". The recordings have the most views and had left no room for films, books, games and pictures.
- Play only one sound at a time. Recordings in the details of a find run in the player of the app and go on when the details are closed. A film and the player stop each other, and a game stops the player. The player has a volume control for the mouse (#180).
- Draw a sleeve instead of the temple that the archive sends for some finds without a picture (#184).
- Open books that only have text, such as the ones of Project Gutenberg, as readable text with a search. The reader of the archive stayed empty for them. Pictures that lie next to the text have a button of their own (#184).
- Read older text files that are not UTF-8 with all their umlauts, in the book reader and in the Scriptorium (#184).
- Harden the persistent Audio Player and media file selection: preserve nested subfolder paths in audio/video URLs, queue ordered multi-track albums, isolate stale async requests and `AbortError` track switches, make the timeline slider and touch playlist controls accessible across light, dark, and sepia themes, and align the player bar with the sidebar and mobile bottom bar (#118).
- OpenRouter rechecks catalog pricing before generation and stops when the catalog reports an error or lists a model ID more than once (#119).
- Restoring a backup or resetting settings cancels in-flight AI work and clears ephemeral OpenRouter connections and pending sign-in attempts without affecting active sessions on failed imports (#119, #41).
- Resetting the app and updating its service worker preserve unrelated apps’ offline caches on the shared Pages origin (#41).

### Security

- Keep private AI requests and OAuth callbacks out of service-worker caches, cancel stale AI requests, and avoid automatic inference retries (#126).

## [1.4.0] - 2026-12-26

The app has its own identity now: a lovingly sorted crate of finds, with the curious cassette as its
logo. Most areas are rebuilt, and the classics in the Rec Room run right in the app.

### Added

- **Logo and design system:** the cassette as logo and app icon, own colors for light, dark and sepia,
  two free fonts shipped with the app, one icon family, and the rules in `DESIGN.md` (#100, #103).
- **Rec Room:** shelves of playable games by system, search without AI, a game window that scales to
  the screen, and honest notes on keys and gamepads (#109).
- **Search:** new results and filters that also work on a phone (#106).
- **Library:** shelves, collections that can be filled and opened, and a real place for AI texts (#114).
- **AI archive and my archive:** search in names, tags, sources and notes; filters that work (#115).

### Changed

- New menus, home view, detail view and hubs for films, audio and images (#104, #108, #113).
- All AI features use one common layer, so that more providers can follow. Only Gemini is available
  in this version (#97, #102).
- Animations use CSS instead of a library. The app is about 50 KB smaller (#110).
- License of project-owned source code and documentation changed from MIT to Apache-2.0. Earlier MIT
  grants remain unchanged; third-party dependencies, fonts, and Internet Archive content retain their
  own licenses and rights (#86).

### Fixed

- **Book texts** can be loaded again, for reading and for AI features (#116).
- **After an update** an open app loads the new version by itself instead of showing an error (#112).
- Good answers are no longer reported as "offline" when the device cannot store them (#116).
- The content of every dialog can be reached on every screen (#99).
- Lists keep what is loaded when the next page fails (#111).
- Live concerts, "Film Noir" and "Contemporary Music" show finds again (#107, #113).
- The web archive shows real dates and accepts full addresses (#105).
- Errors of the archive are explained in your language instead of technical English (#124).
- Storyteller fits on a phone, and the first start uses the language of the browser (#94).

### Security

- Patched advisories in dependencies, escaped search queries, and exact verified deployments
  (#50, #62, #63, #95).

### Known limits

- Scriptorium, web archive, storyteller, uploader pages, For You, settings, help and the audio player
  still have their old look (#117, #118).
- OpenRouter, OpenAI, Anthropic and Ollama are not available yet (#119).

## [1.3.19] - 2026-10-03

### Added

- **H2:** Unit tests for `useItemDetail` (default tab logic, lazy plain-text fetch, metadata errors).

## [1.3.18] - 2026-10-03

### Added

- **H2:** Unit tests for `ItemDetailModal` (metadata load, error/retry, favorites + toast, files tab, Escape close delay).

## [1.3.17] - 2026-10-03

### Added

- **H2:** Unit tests for `InstallModal` (dialog a11y, desktop fallback, install prompt flow, Escape) and `useModalFocusTrap` (Escape, Tab wrap).

## [1.3.16] - 2026-10-03

### Changed

- **Dependencies (patch/minor, Dependabot-aligned):** React/React DOM 19.3, TanStack Query 5.104, Zod 4.6, uuid 14.0.2, lucide-react 1.51, Vite 8.3, Playwright 1.63, Biome 2.5.15, and related dev tooling.
- **Biome:** Migrated `biome.json` schema to 2.5.15.
- **Bundle budgets:** vendor 70 KB / total 530 KB brotli after dependency refresh.

### Notes

- Closed Dependabot PR [#17](https://github.com/qnbs/Internet-Archive-Explorer/pull/17) (dompurify 3.4.12) is superseded — `main` already on dompurify 3.4.16+. No open Dependabot PRs at release time.
- Semver-major holds deferred per `.github/dependabot.yml` (e.g. `@google/genai` 2.x, `@types/uuid` 11).

## [1.3.15] - 2026-10-03

### Added

- **H2:** Unit tests for `useCommands` (navigation, theme, language toggles).

## [1.3.14] - 2026-10-03

### Added

- **H2:** Unit tests for `useLibraryBackgroundSync` (debounce, Background Sync registration) and `CommandPalette` (Escape, library navigation, dialog a11y).
- Vitest setup stubs for `ResizeObserver` / `scrollIntoView` (cmdk in jsdom).

### Changed

- **CONTRIBUTING.md:** Document `pnpm.auditConfig.ignoreCves` policy (dev-only CVEs + changelog requirement).

## [1.3.13] - 2026-10-03

### Added

- **H2:** Unit tests for `PwaWorkerBridge` (SW message → toast) and `useOnlineStatus` unmount cleanup.

## [1.3.12] - 2026-10-03

### Changed

- **Typography:** Self-host **Inter Variable** (latin + latin-ext subset via `@fontsource-variable/inter`; no Google Fonts CDN); tightened CSP (`style-src` / `font-src` / `connect-src`).

### Added

- Unit tests: `useExplorerSearch` offline/cache paths; `index.html` CSP guard (no Google Fonts).

## [1.3.11] - 2026-10-03

### Added

- **`CacheManager` unit tests** (H2 coverage).
- **`AGENTS.md`:** Git push troubleshooting when Cloud Agent tokens expire.

## [1.3.10] - 2026-10-03

### Changed

- **Service worker (v13):** Drop Google Fonts from install precache; fonts load via `index.html` only (AUDIT M7).

### Added

- Unit tests: SW precache policy, `OfflineHubBanner`, `CacheAgeIndicator` (H2 coverage).

## [1.3.9] - 2026-10-03

### Added

- Branded PWA icons captured from `public/pwa-icon-source.html`; CI `check:pwa-icons`; `generate-pwa-assets` preserves committed icon PNGs.

## [1.3.8] - 2026-10-03

### Changed

- **Security audit:** Documented CI ignore for transitive `braces` CVE-2026-93687 (dev-only via Tailwind; no upstream patch yet).
- **Service worker (v12):** Exposes `X-SW-Cache-Time` to the page via `Access-Control-Expose-Headers` so cache-age UI reflects SW-served Archive responses.
- **Offline banner:** Shows cache age when a cached Archive response timestamp is known.

## [1.3.7] - 2026-10-02

### Added

- **PWA marketing screenshots:** Playwright capture script (`pnpm run capture:pwa-screenshots`) and CI size check (`check:pwa-screenshots`) so manifest screenshots are real UI captures, not gradient placeholders.

### Changed

- **`generate-pwa-assets`:** Skips overwriting existing screenshot PNGs unless `FORCE_PWA_PLACEHOLDERS=1`.

## [1.3.6] - 2026-10-02

### Changed

- **Images Hub** hero and gallery cards; **Rec Room** carousels — IndexedDB offline lists via `useArchivalItems` (custom sorts), cache-age badges, expanded hub offline banner.

## [1.3.5] - 2026-10-02

### Changed

- **Videothek / Audiothek:** carousel lists use `useArchivalItems` with IndexedDB offline fallback, cache-age badges, and dedicated offline banner copy.

## [1.3.4] - 2026-10-02

### Added

- IndexedDB **hub trending** cache for Explore and For You (migrates legacy `localStorage` keys).
- Settings cache panel shows saved hub carousel count.

### Changed

- Offline hub views show **cache age** for last saved trending lists; explorer search serves IndexedDB results when offline without background refresh.

## [1.3.3] - 2026-10-02

### Changed

- Split monolithic `types.ts` into domain modules under `types/` (root `types.ts` remains the `@/types` re-export hub).
- Rec Room **Game Finder:** AI/search logic moved to `hooks/useGameFinder.ts`.
- CodeQL workflow uses `github/codeql-action` v4.

## [1.3.2] - 2026-10-02

### Added

- **IndexedDB user persist:** Library items, user collections, Scriptorium worksets, AI Archive entries, and the download queue migrate from `localStorage` into `archive-explorer-persist` on startup (`hydratePersistStorage` before React mount).
- **Tests:** `tests/unit/persistStorage.test.ts` for migration and read/write helpers.

### Changed

- **`safeAtomWithStorage`:** Large keys automatically use IndexedDB-backed sync storage (memory + IDB, localStorage fallback on IDB errors).
- **Backup import/export:** `dataService` reads/writes through `readPersistedRaw` / `writePersistedRaw`.
- **Error boundary hard reset:** Clears the IndexedDB persist store in addition to app `localStorage` keys.

## [1.3.1] - 2026-10-02

### Fixed

- **CSP / WebKit:** Removed `upgrade-insecure-requests` from the meta CSP so `http://127.0.0.1` preview and WebKit E2E can load same-origin scripts (GitHub Pages is already HTTPS-only).

### Added

- Parallel CI jobs with a single **CI Gate**; GitHub Pages deploy runs only after successful CI on `main`.
- Cross-browser `@smoke` Playwright projects (Firefox, WebKit, mobile Chrome).
- Backup schema v2 with Zod validation, size limits, snapshot rollback, and expanded export keys.
- Regression tests for Scriptorium plain-text XSS, backup import, OAuth URL cleanup, and literal search.

### Changed

- Scriptorium document reader renders Archive plain text as React text nodes (no `dangerouslySetInnerHTML`).
- Document search uses literal case-insensitive matching instead of arbitrary regex.
- TanStack Query `AbortSignal` propagation through archive hooks; modal URL metadata fetch cancellation.
- Google OAuth redirect URI derived from current origin/base path; app query params preserved after callback.
- Service worker uses exact archive.org host allowlist (cache v11).
- Dependabot monitors `github-actions` in addition to npm.

### Fixed

- Meta CSP: removed non-enforceable `frame-ancestors` and unused CDN origin.
- Removed stale `public/importmap.json`.
- Dependency convergence: DOMPurify 3.4.16+, PostCSS 8.5.23+, react-router 7.18.2+, protobufjs 7.6.5+, Vitest 4.1.11+.

## [1.3.0] - 2026-07-12

### Added

- **Deployment pruning:** `.github/workflows/prune-deployments.yml` for manual cleanup and automatic post-deploy pruning in `.github/workflows/deploy-pages.yml`. Keeps the last 3 GitHub deployments and removes inactive older entries.
- **Thumbnail utility:** `utils/imageUtils.ts` now exports `getArchiveThumbnailUrl(identifier)` which prefers the stable `__ia_thumb.jpg` file and falls back to `archive.org/services/get-item-image.php`.

### Changed

- **Thumbnail strategy:** Core cards (`CarouselItemCard`, `ItemCard`, `RecRoomItemCard`, `AudioCard`, `AudioPlayer`, `PlaylistPanel`, library/favorites/AI-archive cards, `ItemDetailSidebar`) now load `__ia_thumb.jpg` first to reduce Opaque Response Blocking (ORB) failures on cross-origin image requests.
- **pnpm configuration:** Dependency overrides moved from `package.json` to `pnpm-workspace.yaml` because pnpm v10+ no longer reads the `pnpm` field in `package.json`. All existing overrides (`protobufjs`, `ws`, `esbuild`, `@babel/core`, `rimraf`, `glob`, `inflight`) are preserved.

### Fixed

- **Stale app shell:** Bumped service worker `CACHE_VERSION` to **v10** so GitHub Pages clients receive the new app shell and bundled chunks instead of stale `index.html` referencing deleted chunks.
- **Live demo content fetch:** Rec Room, Settings, and other dynamic views now load correctly after the stale-cache bust.
- **Audiothek accessibility:** `AudioCard` text now uses `text-gray-900 dark:text-white` and `text-gray-600 dark:text-gray-400`, fixing serious `color-contrast` axe violations in light mode.
- **Deployment pruning reliability:** Pruning deactivates deployments before deletion and tolerates 404s from concurrent cleanup runs.

## [1.2.0] - 2026-07-12

### Added

- **Fetching resilience:** `utils/fetchWithRetry.ts` now uses exponential backoff with jitter, higher default backoff (1s), and a 60s cap for `Retry-After` handling.
- **Concurrency cap:** `utils/requestQueue.ts` limits in-flight archive.org requests; `hooks/useUploaderStats.ts` batches count queries.
- **TanStack Query resilience:** IA query defaults now use `retry: 0` because the service layer already retries.
- **Toast bridge:** `resolveToastMessage()`; `toastAtom` supports `i18nKey` for store-layer toasts.
- **i18n:** `common:skipToMain`; Scriptorium/Audiothek toast keys; `settings:languageUpdated`.
- **Tests:** `tests/unit/resolveToastMessage.test.ts`.
- **Phase 3b navigation:** `settingsFocusSectionAtom` — one-shot Settings focus (e.g. GeminiKeyPrompt → AI section).
- **Tests:** `tests/unit/settingsNavigation.test.ts`.
- **Phase 3 resilience:** `HubErrorBoundary` for inline hub recovery; i18n `ErrorBoundaryFallback`; `GeminiKeyPrompt` CTA across AI surfaces.
- **Utils:** `formatGeminiError()` for consistent Gemini error messages in UI.
- **BYOK (Gemini):** `services/geminiApiKeyStorage.ts`, Jotai `geminiApiKeyAtom`, accessible Settings UI with i18n (EN/DE), legacy localStorage migration.
- **Tests:** `tests/unit/geminiApiKeyStorage.test.ts`.
- **CI artifacts:** Coverage HTML, Playwright report, Lighthouse, bundle report uploads; `concurrency` cancel-in-progress.

### Changed

- **Toast:** Library/Explorer/Scriptorium components use `useToast()` directly; Jotai stores use i18n keys via `toastAtom`.
- **Skip-link:** Localized via `common:skipToMain` (EN/DE).
- **App:** Per-view `HubErrorBoundary` (`key={activeView}`) — hub errors no longer block other views.
- **GeminiKeyPrompt:** Opens Settings with AI section pre-selected via focus atom.
- **Gemini service:** `generateContentHelper` preserves `GeminiServiceError`; maps rate limit, quota, network to i18n keys.
- **ErrorBoundary:** Retry without full reload; bilingual fallback copy (EN/DE).
- **AI components:** AIToolsTab, AIInsightPanel, MagicOrganizeModal, AskAIModal show BYOK prompt when no key.
- **Gemini:** Production AI flows use runtime BYOK only; `VITE_API_KEY` relegated to optional dev fallback (`VITE_ALLOW_BUILD_TIME_GEMINI_KEY=true`).
- **CI:** Unit tests run with coverage thresholds; Playwright HTML/JSON reporters; cloud-first policy documented in README/AGENTS/CONTRIBUTING.
- **Docs:** README, `.env.example`, DEPLOYMENT — BYOK-first security model.

### Fixed

- **Vercel workflow (main):** Secrets gate via step output instead of `if: secrets.*` (Actions validation error).
- **Pages Smoke:** Checks PWA `./manifest.json` instead of the non-existent Vite `assets/manifest-*.json`.
- **PWA cache:** Service Worker `CACHE_VERSION` **v9** after fetching-resilience deploy.

## [1.1.0] - 2026-07-12

### Added

- **AGENTS.md:** Consolidated Cursor Cloud agent guide (dev server, CI gate, esbuild, smoke).
- **Coverage:** `@vitest/coverage-v8`, `pnpm run test:unit:coverage`, thresholds in `vitest.config.ts`.
- **Tests:** `tests/unit/logger.test.ts`.

### Changed

- **Biome:** `useExhaustiveDependencies` upgraded from warn to **error** (tests still exempt).
- **CI / Pages smoke:** Verify `dist/icons/*`, manifest PNG references; live smoke for manifest + icons.
- **PWA:** `sw-register.js` unregisters all SW on dev/preview hosts; disables on `*.vercel.app`.
- **Docs:** README/CONTRIBUTING deployment sections; agent quality gates in `.cursor/rules/`.

### Fixed

- **Security / CI audit:** `pnpm audit --audit-level=moderate` green — Vitest **≥4.1**, pnpm overrides for patched `protobufjs` **≥7.5.8** and `ws` **≥8.20.1**.
- **Dependencies:** `jotai`, `@google/genai`, and **`uuid`** moved to **production** `dependencies` (runtime PWA bundle correctly classified).
- **a11y / axe E2E (June 2026):** Contrast on Uploader Hub, For You, Web Archive, ContentCarousel; `prefers-reduced-motion` in axe tests; no inline `opacity: 0` on animated cards.
- **CI / axe E2E:** Contrast fixes on Scriptorium Hub, AI Archive (empty state), My Archive (Connect), SideMenu navigation, and Command Palette rows — prevents **serious color-contrast** issues on all hubs audited in `a11y.spec.ts` under production `vite preview`.
- **Dependabot:** Configuration moved to **`.github/dependabot.yml`** (previously `.github/workflows/dependabot.yml`, which caused unnecessary workflow failures).

## [1.0.2] - 2026-06-15

### Added

- **PWA assets:** Local PNG icons and screenshots under `public/icons/` and `public/screenshots/`; generator `scripts/generate-pwa-assets.mjs` (`pnpm run generate:pwa-assets`).
- **Tests:** `tests/unit/archiveSchemas.test.ts` — Zod schema regression tests for Archive, Wayback, and Gemini payloads.
- **SEO:** JSON-LD `featureList` / `hasPart`; Open Graph with local `icon-512.png`.

### Changed

- **Lighthouse CI:** Accessibility minimum score **0.95** (`lighthouserc.json`).
- **Manifest:** Primary local PNG icons/screenshots instead of remote URLs.
- **Uploader Hub:** Fixed **nested-interactive** (profile card: no `article role="button"` with child buttons) and **contrast** (sidebar headings/chips readable in light/dark).
- **Live demo / IA fetches:** Service Worker (`public/sw.js`) previously used only **15s** network timeout for JSON/API — slower than typical `advancedsearch`/`metadata` responses → artificial aborts and 503 offline JSON. Now **API timeout 30s**, cache `v7`; `archiveService` **32s** client timeout; `fetchWithRetry` with **408** retry and **`Retry-After`** on **429**; TanStack **no retry** for `ArchiveServiceError` with `retryable: false` (validation / 4xx).
- **Download trim:** Loop condition changed to `length > cap` instead of `>=` (no over-trimming when queue is full).
- **Help Center:** Placeholder text "Thema wählen" now uses **`text-gray-600 dark:text-gray-300`** instead of `text-gray-400` — **WCAG 2.2 contrast** (axe `color-contrast` with `CI=true` / `vite preview`).
- **Deep-link `?view=`:** Under React Strict Mode, the query parameter was not preserved: after `replaceState` (query removed), the second effect run reset the view to the stored default. Now **`activeViewAtom`** uses **`getInitialActiveView()`** (URL before `localStorage`), and the URL effect in **`App.tsx`** only cleans the address bar. Smoke test "Uploader Hub shows contributors" is stable.

## [1.0.1] - 2026-05-24

### Changed

- **README:** Documented GitHub Pages **Source = GitHub Actions**; local CI gate; `.github/workflows/pages-smoke.yml` with diagnostics when live HTML contains `./index.tsx`.
- **AUDIT.md, README.md, CONTRIBUTING.md:** Updated stack (Vite 8, TypeScript 6), CI parity (`ANALYZE=true` before bundle check and E2E), backlog vs. completed (SW LRU, Deep-Link, CONTRIBUTING).
- **E2E `a11y.spec.ts`:** Added **Storyteller** + **Help** (after landmark fix); nested `<main>` in `HelpContent` → `section role="region"` + i18n `help:contentRegion`.
- **Unit tests:** Consolidated under `tests/unit/` (Vitest only this directory); `tsconfig` excludes `vitest.config.ts` from `tsc` check (Vite 8 / Vitest plugin type conflict).
- **Biome:** Extended configuration (artifact ignores, test override, `lint:ci`/`check` scripts), cleaned up hook warnings, CI uses `biome ci`.
- **Cursor Pro+ index issue:** CLAUDE.md visible again + updated to current pnpm/Cursor state.
- **Cursor Pro+ integration:** `.vscode/settings.json` optimized, ESLint conflicts eliminated, Biome as a drop-in replacement for the previous ESLint experience.
- **Security hardening:** `pnpm audit fix` + CI fails on moderate+ vulnerabilities + optimized pnpm cache in GitHub Actions.
- **Package manager:** Migrated from npm to pnpm (faster installs, better CI, less disk usage).
- **Build:** Optimized Vite build with vendor/ui/query chunk splitting for better caching.
- **Cleanup:** Removed unused `loadEnv` call in `vite.config.js`.
- **Locales:** Fixed empty root locale files (`de.json`, `en.json`) to contain valid JSON.
- **DevContainer:** Reduced Docker image by ~200MB (removed WebKit/Firefox/GStreamer deps).
- **DevContainer:** `postCreate.sh` uses `pnpm install --frozen-lockfile` for reproducibility.
- **DevContainer:** Only installs Playwright Chromium (the only browser used in tests).
- **Playwright config:** Added explicit `projects` block with chromium device.

### Added

- **Download queue limit** (`DOWNLOAD_QUEUE_MAX_ITEMS`, default 120) with trim before new entries; unit tests `tests/unit/downloads.test.ts`.
- **PWA:** `public/manifest.json` with additional **`screenshots`** (wide); build checks `dist/manifest.json` in CI.
- **Lighthouse CI:** `lighthouserc.json` + step in `.github/workflows/ci.yml` (`@lhci/cli` after E2E).
- **Cursor:** `.cursor/rules/internet-archive-explorer.mdc` (`alwaysApply`) for repo-wide agent hints.
- **Gitignore:** `graphify-out/cache/` (only CLI cache; no large JSON blobs committed).
- **Vitest suite in `tests/unit/`:** `sanitizeHtml`, `fetchWithTimeout`, `fetchWithRetry`, `useDebounce`, `safeJotaiSyncStorage`, `archiveService` (fetch mock, Zod retries, metadata cache), `useLanguage` (Jotai store + translation mock).
- **PWA perfected:** Cache limits, offline-first behavior, improved update flow.
- **WCAG 2.2 AA compliance:** Focus-visible, target size 24×24, aria-live/busy, forced colors.
- **Zod schemas:** Added for archiveService + geminiService (runtime validation, type safety, error handling).
- **Comprehensive project audit documentation (`AUDIT.md`).**
- **This changelog file.**
- **Expanded Copilot instructions** with architecture docs, patterns, and guidelines.

## [1.0.0] - 2026-04-14

### Added

- React 19 + TypeScript 5 + Vite 7 foundation
- Progressive Web App (PWA) with service worker and offline support
- Bilingual interface (English / German) with 34 i18n namespace files per language
- **Explorer Hub** — global search with filters, trending items, and AI daily insights
- **Videothek** — curated film collections with hero section and carousels
- **Audiothek** — audio hub with player, playlists, and category grid
- **Images Hub** — curated image galleries with detail modal and zoom/rotate viewer
- **Rec Room** — retro game browser with emulator modal and game finder
- **Scriptorium** — document workspace with PDF/text viewer, AI analysis, and search/replace
- **Storyteller** — AI-powered story generation from archive items
- **Web Archive** — Wayback Machine URL lookup with snapshot history
- **My Archive** — personal profile connection with upload browsing
- **For You** — personalized recommendations based on library activity
- **AI Archive** — history of all AI-generated content with filtering and detail view
- **Uploader Hub** — browse and discover archive uploaders with profile pages
- **Library** — personal favorites, tags, collections, notes, drag-to-reorder, bulk actions
- **Help Center** — searchable documentation with category sidebar
- **Settings** — theme (light/dark/sepia/system), density, font size, accessibility, data export/import
- Command palette (Ctrl+K) with navigation, sharing, and AI commands
- Jotai-based state management with 14 atom stores and safe localStorage persistence
- TanStack Query v5 for all data fetching with infinite scroll support
- Framer Motion animations throughout the UI
- Tailwind CSS with Internet Archive color palette and glass morphism effects
- DOMPurify-based HTML sanitization for XSS protection
- Content Security Policy (CSP) in index.html
- OAuth 2.0 with PKCE for Google authentication
- Gemini AI integration (API key + OAuth) for insights, analysis, and content generation
- Playwright E2E tests with axe-core accessibility audits (WCAG 2.1 AA)
- CI/CD with GitHub Actions (build verification, E2E tests, GitHub Pages deployment)
- Responsive design with mobile bottom navigation and desktop sidebar

### Security

- Content Security Policy headers configured
- OAuth Authorization Code + PKCE flow (no client secret in frontend)
- DOMPurify sanitization for all user-generated HTML content
- Session-scoped token storage with expiration validation
- No hardcoded secrets in source code

[Unreleased]: https://github.com/qnbs/Internet-Archive-Explorer/compare/v1.4.0...HEAD
[1.3.0]: https://github.com/qnbs/Internet-Archive-Explorer/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/qnbs/Internet-Archive-Explorer/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/qnbs/Internet-Archive-Explorer/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/qnbs/Internet-Archive-Explorer/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/qnbs/Internet-Archive-Explorer/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/qnbs/Internet-Archive-Explorer/releases/tag/v1.0.0

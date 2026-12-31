# AGENTS.md — Internet Archive Explorer

Quick reference for AI coding agents working on this project. Expected tools: **pnpm**, **Biome**, **Vite**, **Vitest**, **Playwright**. Detailed rules and current development status are in **CLAUDE.md** and **CONTRIBUTING.md**; deployment details are in **docs/DEPLOYMENT.md**.

## 0. Current Work (order set by the owner, 29 December 2026)

Overview and status: issue #40, details of the new part: epic #178. Work in this order, one small pull request at a time. After a merge, look at the live site, close the issue with evidence, tick it in the epic and go on with the next point.

1. **First, what people see or hear:** #179 trusted sources, #184 public domain day, #180 one sound at a time, #181 series, #183 keep the place, #219 the app without a connection together with #182 covers in the worker (same file, raise `CACHE_VERSION` only once), the metadata fault in #120, #185 real similarity.
2. **The rest of wave 2:** #117, #144 (07), then the catalog (#186), the Rec Room (#122: 3, 4, 5 with #189, then #190), search inside books (#187).
3. **Wave 3, AI with your own key:** #119, #47.
4. **Wave 3b, content:** #191, #192, #193, #194, #188, #195, #198, #199, #196, #197.
5. **Wave 4, checking everything:** #129 to #131, #41, #42, #49, also the new rooms.
6. **Wave 5, closing:** #121, #123, #44, #66 to #69, and version 1.5.0 as a pull request. Everything in the epic belongs to it.
7. **Version 1.6.0:** #205, beginning with #206 and #207, with the first desktop version. #207 has to stand before #78 begins. The web app and the desktop app are equals.

Decided: the first visit to the start page stays within 288 KB. The total budget may grow to 500 KB, with a reason in the pull request; beyond that, ask the owner with numbers.

**How the owner wants it**

- Everything on GitHub (issues, pull requests, commit messages, code reviews, and automated review comments) is in English.
- Small pull requests, each with before and after pictures. For bugs: a failing test first, then the fix.
- Look at the app in a browser: 390x844, 390x664, 844x390, 1280x720, light, dark and sepia, German and English, with very long titles and missing covers.
- Run `cs delta origin/main` (CodeScene CLI) before each commit.
- Answer every review note, also the ones CodeAnt lists as "Nitpicks" in a normal comment. They are not threads and easy to miss.
- Merge by squash when all required checks of the last commit are green and no thread is open. No extra approval needed.
- Finds chosen by hand are looked at one by one: content, rights, whether children may see them, whether they play. Never choose by views. Trust levels are in `utils/trust.ts`; open collections never feed the start page, "New" or For You.
- What only a real phone can show is not claimed. Collect it in #121.
- After every fifth merge and at the end of a session: a short status in #40.
- Ask first: tags, releases, repository settings, paid services, deleting data or branches, removing any function or area, other hosts than `iiif.archive.org` and `be-api.us.archive.org`. The desktop app (#74 to #85) comes with 1.6.0 and is not up yet.
- Keys come only from the user inside the app, never in code, tests, logs or chat.
- The app is independent of the Internet Archive. Name, logo and texts keep that clear.
- Go easy on archive.org: tests use mocked answers (`tests/e2e/support/archiveFixtures.ts`).
- The owner's computer is weak: one heavy command at a time, full test runs only in GitHub Actions.

**Good to know**

- Texts and files of a find come from `https://archive.org/cors/<id>/<file>`. `/stream/` and `/download/` do not work from the browser.
- `downloads` in archive.org answers means views.
- Pictures for pull requests live on the branch `design/pictures`, never in `main`, because they show covers from the archive.

### Review guidelines

- Write all GitHub pull request reviews, inline review comments, and summaries strictly in English.

## 1. Project Overview

**Internet Archive Explorer** is a client-only **React 19 + TypeScript 6 + Vite 8** single-page application (SPA). It runs as an installable **Progressive Web App (PWA)** with English and German interfaces and is delivered on **GitHub Pages** under the base path `/Internet-Archive-Explorer/`. Deploys run automatically on every push to `main`.

### Core Features

- Global search with filters and detail modals against archive.org
- Content hubs: Videothek, Audiothek, Images Hub, Rec Room, Web Archive, Storyteller
- Personal library with favorites, tags, collections, notes, and bulk actions
- Scriptorium workspace with document workflows and optional AI helpers
- AI Archive for generated summaries / insights
- Optional Gemini integration as **Bring Your Own Key** (BYOK) in App Settings
- Uploader Hub with curated contributor profiles

### Architecture at a Glance

- **No backend.** All data comes directly from public APIs at `archive.org` and `web.archive.org`. Optional calls go to `generativelanguage.googleapis.com` / `oauth2.googleapis.com`.
- **Routing:** View switching via the Jotai atom `activeViewAtom` in `store/app.ts`, not file-based routing. React Router DOM is installed, but Jotai drives navigation.
- **State Layers:**
  - Server state: TanStack Query v5 (`useQuery` / `useInfiniteQuery`)
  - Global persistent state: Jotai + `safeAtomWithStorage` (`store/safeStorage.ts`)
  - Feature state: Jotai atoms (e.g. Audio Player, Downloads, Search, AI Archive)
  - Local UI state: `useState`

## 2. Technology Stack

| Area | Choice | Configuration |
|------|--------|---------------|
| Runtime | Node.js 22+ | recommended with Corepack |
| Package Manager | pnpm 10.6.1 | `packageManager` in `package.json`; lockfile `pnpm-lock.yaml` |
| Framework | React 19.1.1 | JSX transform `react-jsx` |
| Language | TypeScript 6.0.2 | `tsconfig.json`: `strict`, `noUnusedLocals`, `noUnusedParameters` |
| Build Tool | Vite 8.1.2 | `vite.config.js` |
| State | Jotai 2.14.0 | `store/` |
| Server State | TanStack Query 5.90.21 | `index.tsx`, `hooks/useInfiniteArchive.ts` |
| Styling | Tailwind CSS 3.4.19 | `tailwind.config.js`, `postcss.config.js` |
| Animation | CSS (`index.css`, Tailwind) | no animation library since 1.4.0 |
| Icons | own family, lucide-react 1.51.0 | See `components/icons/` and DESIGN.md |
| Linter / Formatter | Biome 2.4.13 | `biome.json` — **only** Biome, no ESLint/Prettier |
| Unit Tests | Vitest 4.1.0 | `vitest.config.ts`, `@vitest/coverage-v8` |
| E2E Tests | Playwright 1.52.0 | `playwright.config.ts`, `@axe-core/playwright` |
| Runtime Validation | Zod 4.4.1 | `types/archiveSchemas.ts` |
| AI | REST with your own key, no SDK | `services/ai/` (provider), `services/aiService.ts` (tasks) |
| XSS Protection | DOMPurify | `utils/sanitizer.ts` |

## 3. Project Structure

```text
/
├── App.tsx                 # Root component: view switch, layout, PWA logic
├── index.tsx               # React root, QueryClient setup
├── index.html              # HTML template, CSP, SEO, PWA links
├── types.ts                # Re-exports the types in types/, which are split by domain
├── types/archiveSchemas.ts # Zod schemas for Archive.org and Gemini JSON
├── package.json            # Scripts and dependencies
├── vite.config.js          # Vite + bundle analyzer, base path, manual chunks
├── vitest.config.ts        # Unit test config (jsdom, serial, coverage)
├── playwright.config.ts    # E2E config (Chromium, baseURL on port 4173)
├── biome.json              # Linter / formatter rules
├── tailwind.config.js      # Theme tokens, values in styles/tokens.css
├── postcss.config.js       # Tailwind + autoprefixer
├── lighthouserc.json       # Lighthouse CI (Accessibility ≥ 0.95)
├── vercel.json             # SPA rewrites, cache headers (reference, not auto-deployed)
│
├── components/             # React components, grouped by feature
│   ├── ui/                 # Primitives (Button, Card, Modal, ThemeToggle)
│   ├── ai-archive/         # AI-Archive components
│   ├── audiothek/          # Audio player, cards, hero
│   ├── favorites/          # Favorites widgets
│   ├── help/               # Help view
│   ├── library/            # Library (lists, cards, dashboard, modals)
│   ├── modals/             # Install modal
│   ├── pwa/                # Offline banner, worker bridge
│   ├── recroom/            # Games hub
│   ├── scriptorium/        # Document workspace
│   ├── settings/           # Settings components
│   ├── uploader/           # Uploader profile / tabs
│   └── videothek/          # Video hub
│
├── contexts/               # React Contexts (Toast, HelpView, ItemDetail)
├── hooks/                  # Reusable hooks (data fetching, UI, navigation)
├── pages/                  # 17 View components, lazy-loaded in App.tsx
├── services/               # API and storage services
├── store/                  # Jotai atoms (per feature), central exports in index.ts
├── utils/                  # Helpers (fetch, sanitizer, logger, formatter)
├── locales/                # i18n namespaces (en/, de/); synced to public/locales/
├── public/                 # Static assets (PWA manifest, service worker, icons)
├── scripts/                # Build / sync / check scripts
├── tests/                  # Unit tests and E2E tests
├── docs/                   # Deployment, branch protection, release process
└── .github/workflows/      # CI, Pages deploy, Pages smoke
```

## 4. Build, Dev, and Test Commands

### Installation

```bash
# Corepack enables the pinned pnpm version from package.json
pnpm install --frozen-lockfile
```

If Corepack cannot load pnpm (TLS / `ECONNRESET`):

```bash
mkdir -p ~/.local/bin
gh release download v10.6.1 -R pnpm/pnpm -p 'pnpm-linux-x64' -D ~/.local/bin --clobber
mv ~/.local/bin/pnpm-linux-x64 ~/.local/bin/pnpm && chmod +x ~/.local/bin/pnpm
export PATH="$HOME/.local/bin:$PATH"
export COREPACK_ENABLE_AUTO_PIN=0
```

pnpm 10 may block `esbuild` postinstall. If the binary is missing:

```bash
pnpm rebuild esbuild
```

Dependency overrides live in `pnpm-workspace.yaml` because pnpm v10+ no longer reads the `pnpm` field in `package.json`.

### Git push (Cloud Agent / stale credentials)

If `git push` fails with *Invalid username or token* while `gh auth status` shows a logged-in account, refresh Git’s credential helper and drop any expired embedded token from the remote URL:

```bash
gh auth setup-git
git remote set-url origin https://github.com/<owner>/<repo>.git
git push -u origin <branch>
```

Use `https://github.com/...` (no `x-access-token:` in the URL); `gh` supplies fresh credentials on push.

### Development

```bash
pnpm run dev                         # http://localhost:5173
```

GitHub parity locally:

```bash
pnpm run dev --host 0.0.0.0 --port 5173   # http://127.0.0.1:5173/Internet-Archive-Explorer/
VITE_BASE_PATH=/ pnpm run dev --host 0.0.0.0 --port 5173   # root path
```

### Build

```bash
pnpm run build                       # production build; prebuild sync:locales
pnpm run build:analyze               # ANALYZE=true vite build
pnpm run preview                     # Vite preview (port 4173)
```

### Code Quality

```bash
pnpm run lint                        # biome check .
pnpm run lint:ci                     # biome ci (same as CI)
pnpm run lint:fix                    # biome check --write .
pnpm run format                      # biome format --write .
pnpm run format:check                # biome format .
pnpm run check                       # biome ci + tsc --noEmit + vitest run
```

### i18n

```bash
pnpm run sync:locales                # locales/ -> public/locales/ + fill DE gaps with placeholders
pnpm run check:i18n                  # CI mode: fail if DE is missing keys
```

### Tests

```bash
pnpm run test:unit                   # Vitest (serial, single worker)
pnpm run test:unit:coverage          # with coverage thresholds from vitest.config.ts
pnpm run test:unit:watch             # watch mode
pnpm run test:e2e                    # Playwright (local: Vite dev server; CI: vite preview)
```

Install Playwright browsers once:

```bash
pnpm exec playwright install --with-deps chromium
```

### Bundle Size

```bash
ANALYZE=true VITE_BASE_PATH=/Internet-Archive-Explorer/ pnpm run build
pnpm run check:bundle-size           # budgets from .github/bundle-budgets.json
```

### Security

```bash
pnpm audit --audit-level=moderate
pnpm run audit                       # same command
pnpm run audit:fix                   # pnpm audit fix --audit-level=moderate
```

### Full Local Gate (CI parity)

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium
pnpm run lint:ci
pnpm run check:i18n
pnpm exec tsc --noEmit
pnpm run test:unit:coverage
ANALYZE=true VITE_BASE_PATH=/Internet-Archive-Explorer/ pnpm run build
pnpm run check:bundle-size
CI=true PLAYWRIGHT_BASE_PATH=/Internet-Archive-Explorer/ pnpm run test:e2e
```

## 5. Code Style and Conventions

### Linter / Formatter

- **Only Biome** (`biome.json`). No ESLint, no Prettier, no new ESLint rules or plugins.
- Formatter: 2 spaces, LF, max 100 chars, single quotes, trailing commas, semicolons.
- Strict linter rules (all `error`):
  - `suspicious.noExplicitAny`
  - `correctness.useExhaustiveDependencies`
  - `correctness.useHookAtTopLevel`
  - `correctness.noUnusedVariables`
- Exception: in `tests/**/*.ts` and `tests/**/*.tsx`, `useExhaustiveDependencies` is disabled.

### Imports

- Path alias `@/` resolves to project root (`vite.config.js` + `tsconfig.json`).
- `biome assist` organizes imports automatically on save (`source.organizeImports.biome`).

### State Management

- **Never cache API data in Jotai atoms** — that is TanStack Query's job.
- Persisted atoms only via `safeAtomWithStorage` (`store/safeStorage.ts`), not raw `atomWithStorage`.
- OAuth tokens only in `sessionStorage`; user settings via `safeAtomWithStorage` in `localStorage`.
- Derived state with `selectAtom` or pure read-only derived atoms, not with effects.

### Data Fetching

- `services/archiveService.ts` is the single place for Internet-Archive API calls (retry + exponential backoff + concurrency cap + Zod validation).
- Services are consumed only through TanStack Query hooks in `hooks/`, never directly from components.
- Standard timeouts: `archiveService.REQUEST_TIMEOUT_MS` (32s) > Service Worker `API_NETWORK_TIMEOUT_MS` (30s) so the service layer never outlives the SW fallback window.

### UI/UX

- User-facing strings always via `useLanguage()` with namespace keys (`t('namespace:key.subkey')`).
- Colors via the Tailwind tokens of `DESIGN.md`; no raw hex values.
- Icons: own icon family in `components/icons/` for media, areas and navigation (see DESIGN.md); `lucide-react` for everything else.
- Animations always with `motion-reduce:` variant or `@media (prefers-reduced-motion: reduce)`.
- Target size for controls: 24×24 px (E2E check).
- HTML content always passes through `utils/sanitizer.ts` (`DOMPurify`).

### i18n Conventions

- Every new namespace must be registered in `store/i18n.ts` (`NAMESPACES`).
- Both languages (`locales/en/*.json` and `locales/de/*.json`) must exist.
- Build synchronizes locales via `pnpm run sync:locales`.

### Feature Checklist

When adding a new feature, touch all of the following:

1. `pages/NewFeatureView.tsx`
2. `components/newfeature/` for subcomponents
3. `store/newfeature.ts` (and export in `store/index.ts`)
4. `hooks/useNewFeature.ts`
5. `locales/en/newFeature.json` + `locales/de/newFeature.json`
6. Register namespace in `store/i18n.ts`
7. Navigation in `components/navigation/areas.ts` (all menus read from it)
8. View case in `App.tsx`
9. E2E test stub in `tests/e2e/`

## 6. Testing Strategy

### Unit Tests

- Location: `tests/unit/**/*.test.{ts,tsx}`
- Framework: Vitest with `jsdom`, `@testing-library/react`
- Config: `pool: 'forks'`, `maxWorkers: 1`, `fileParallelism: false` (weak dev hardware / CI friendly)
- Coverage provider: v8
- Covered areas: `services/`, `utils/`, `store/`, `hooks/`
- Specific coverage thresholds for:
  - `services/archiveService.ts`
  - `utils/fetchWithRetry.ts`
  - `store/safeStorage.ts`
  - `store/downloads.ts`
  - `services/geminiApiKeyStorage.ts`

### E2E Tests

- Location: `tests/e2e/*.spec.ts`
- Framework: Playwright with Chromium
- `playwright.config.ts`:
  - `baseURL` on port 4173
  - `fullyParallel: false`, `workers: 1`, `retries: 1`
  - WebServer: with `CI=true` uses `vite preview` (build required first); locally reuses an existing dev server on :4173
- `smoke.spec.ts`: navigation, API-key storage, uploader hub
- `a11y.spec.ts`: axe scans on 15+ views including `wcag22aa`, skip link, focus trap, forced colors, minimum target size

### CI Gate

GitHub Actions `.github/workflows/ci.yml` runs:

1. `pnpm install --frozen-lockfile`
2. `pnpm audit --audit-level=moderate`
3. `pnpm run lint:ci`
4. `pnpm run check:i18n`
5. `pnpm exec tsc --noEmit`
6. `pnpm run test:unit:coverage`
7. `ANALYZE=true VITE_BASE_PATH=/<repo>/ pnpm run build`
8. Verify `dist/index.html`, `dist/sw.js`, `dist/.nojekyll`, `dist/locales/...`, `dist/manifest.json`, icons, screenshots
9. `pnpm run check:bundle-size`
10. Playwright E2E with `CI=true`
11. Lighthouse CI (Accessibility ≥ 0.95)

## 7. Security

- **No OAuth client secret in the frontend.** OAuth uses Authorization Code + PKCE.
- **Gemini BYOK:** API keys are entered in the app and held only in browser `sessionStorage`. They are **not** embedded in the shipped bundle.
- There is no `VITE_API_KEY` for production builds. Optional dev fallback only with `VITE_ALLOW_BUILD_TIME_GEMINI_KEY=true`.
- Secrets belong in `.env.local` (git-ignored); template: `.env.example`.
- CSP is set as a `<meta http-equiv="Content-Security-Policy">` tag in `index.html` (no server header possible with static hosting).
- HTML from external sources is sanitized with `DOMPurify` (`utils/sanitizer.ts`).
- `pnpm audit --audit-level=moderate` runs in `postinstall` and blocks CI on moderate+ vulnerabilities.

### Licensing and third-party material

- The project-owned source code and documentation are licensed under Apache-2.0. MIT grants for
  earlier MIT-licensed revisions remain unchanged; never rewrite history or describe the change as
  retroactive.
- Do not apply the project license to dependencies, bundled fonts, Internet Archive items/media, or
  screenshots that contain Archive content. Each retains its own rights and license.
- Before distributing a dependency, preserve evidence for its exact version, SPDX expression,
  source, copyright/attribution, and license text. Missing metadata or license files are unresolved
  evidence; never infer a permissive license or invent a notice.
- Keep `LICENSE`, `package.json` SPDX metadata, README scope, and third-party notices consistent.
  `THIRD_PARTY_NOTICES.md` is generated from the resolved production dependency graph; preserve
  its per-package license texts and explicit unresolved entries. Run
  `pnpm run check:third-party-notices` after dependency changes. Do not invent missing attribution.
  Add a `NOTICE` file only when a verified project or upstream attribution obligation requires it.
- Keep `public/ASSET_PROVENANCE.json` aligned with material media emitted in the web/PWA build and
  assets referenced by the PWA manifest. Record unresolved rights explicitly; file presence is not
  proof of ownership. After building, run `pnpm run check:asset-provenance` to detect new, missing,
  changed, or no-longer-distributed media, plus package lock-integrity and manifest-reference drift.
  For npm-sourced assets, record the exact package file path and its SHA-256 alongside the package
  version and lockfile integrity so emitted bytes can be checked against the installed source file.

### Dependabot

- Config: `.github/dependabot.yml` (npm + GitHub Actions; **semver-major ignored** for npm).
- **Each open Dependabot PR:** inventory in the PR description, run full CI gate, merge when green; close as obsolete if `main` already exceeds the proposed version.
- Documented audit CVE ignores: `package.json` → `pnpm.auditConfig.ignoreCves` (see `CONTRIBUTING.md`).

## 8. Deployment

### GitHub Pages (primary)

- Trigger: push to `main` or manual → `.github/workflows/deploy-pages.yml`
- Build with `VITE_BASE_PATH=/<repo-name>/`
- `dist/` is published via `actions/deploy-pages@v4`
- Repository setting: **Settings → Pages → Build and deployment → Source: GitHub Actions** (not "Deploy from a branch")

### Pages Smoke Checks

- `.github/workflows/pages-smoke.yml` runs after a successful deploy
- Checks live: HTML contains bundled JS, `sw.js`, `manifest.json`, icons, locales
- CDN propagation guard: 20 attempts × 15 seconds

### Deployment Pruning

- `.github/workflows/prune-deployments.yml` can be triggered manually to keep only the last N deployments (default 3).
- `.github/workflows/deploy-pages.yml` prunes automatically after every deploy to prevent unbounded GitHub deployment growth.

### Alternative hosting

- The app can be built for root-path hosting with `VITE_BASE_PATH=/`
- `vercel.json` is kept as a reference configuration but is no longer auto-deployed from this repo

### Legacy

```bash
pnpm run deploy   # gh-pages branch — prefer GitHub Actions
```

## 9. Important Files for Agents

| File | Purpose |
|------|---------|
| `CLAUDE.md` | Detailed architecture, state layers, feature checklist, known tech debt |
| `CONTRIBUTING.md` | Local setup, editor config, commit format, PR workflow |
| `docs/DEPLOYMENT.md` | GitHub Pages step-by-step; alternative hosting notes |
| `docs/CODE_GRAPHS.md` | Find code and the tests of a change: `test:affected`, CodeGraph, graphify |
| `docs/branch-protection.md` | Recommended GitHub branch protection |
| `docs/release-process.md` | Semantic-versioning release process |
| `.cursor/rules/internet-archive-explorer.mdc` | Cursor-specific project rules |
| `.vscode/settings.json` | ESLint disabled, Biome as default formatter |
| `.github/bundle-budgets.json` | Brotli size budgets per chunk |
| `.github/release.yml` | Categories for auto-release notes |
| `pnpm-workspace.yaml` | pnpm v10+ dependency overrides |

## 10. Known Tech Debt (do not enlarge)

- **Toast dual system:** Both `store/toast.ts` (Jotai) and `contexts/ToastContext.tsx` (React Context) exist. Do not add a third system; use whichever is already used in the file you are editing.
- **No API base client:** `archiveService.ts` builds URLs directly. Do not replicate this pattern; when touching the service, propose an abstraction.

## 11. Hello-World Smoke

1. Start the dev server and load the app under `/Internet-Archive-Explorer/`.
2. **Explore:** open a card from "On This Day" → check the detail modal.
3. Global search: e.g. `library` → results from archive.org.
4. Optional: sidebar hub (e.g. **Videothek**) — Jotai navigation.

## Cursor Cloud specific instructions

- Start the dev server with `pnpm run dev --host 0.0.0.0 --port 5173` and open `http://127.0.0.1:5173/Internet-Archive-Explorer/`.
- `--host 127.0.0.1` binds IPv6 `::1` only in this VM, so `http://127.0.0.1:5173` is refused. Do not insert an extra `--` before Vite flags: `pnpm run dev -- --host` drops them (`sh -c` treats them as shell arguments).
- Explore, search, and hubs need no secrets. They need network access to `archive.org`. Gemini stays optional (bring-your-own key in the browser); E2E uses fake keys.
- Install Playwright Chromium once with `pnpm exec playwright install --with-deps chromium`.
- `pnpm install` runs `pnpm audit` in `postinstall` with `|| true`. Existing audit findings do not fail the install.

## 12. External APIs

- **Internet Archive** (`https://archive.org`, `https://web.archive.org`) — required for search / hubs
- **Gemini / Google OAuth** (`https://generativelanguage.googleapis.com`, `https://oauth2.googleapis.com`, `https://accounts.google.com`) — optional; E2E uses fake keys

---

*Last updated: December 2026 — always treat the current checkout of `CLAUDE.md`, `CONTRIBUTING.md`, and `docs/DEPLOYMENT.md` as authoritative.*

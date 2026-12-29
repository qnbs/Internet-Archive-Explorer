# Internet Archive Explorer — Notes for AI Assistants & Cursor

This file lives in the **repository root** (`CLAUDE.md`) and describes the expected tooling state. If there is ever a conflict between chat context and the checked-out filesystem, the **current checkout** is authoritative.

---

## Not Obvious From the Code

- **Dependency overrides** live in `pnpm-workspace.yaml`; pnpm v10+ ignores the `pnpm` field in `package.json`.
- **Thumbnails**: use `getArchiveThumbnailUrl()` (`utils/imageUtils.ts`); it prefers `__ia_thumb.jpg` to avoid ORB failures.
- **Archive and Gemini JSON** is validated with Zod `.safeParse()` (`types/archiveSchemas.ts`); error keys live under `common:serviceErrors.*`.

### Commands

Scripts are in `package.json`. `pnpm run test:e2e` with `CI=true` runs against `vite preview`: run `pnpm run build` with the matching `VITE_BASE_PATH` first.

Detailed editor guide (global ESLint config vs. workspace): **CONTRIBUTING.md** → *Cursor Pro+ Setup*. Cloud agent guide: **AGENTS.md**.

### Short Reference for Agents

1. **pnpm only** — no npm/yarn commands in scripts or docs.
2. **Biome only** — lint/format via Biome CLI; **`noExplicitAny`** and **`useExhaustiveDependencies`** are **errors**; `pnpm run lint:ci` must produce no warnings.
3. **PR bots** — address CodeAnt/Socket/review comments in the same PR.
4. **Workspace overrides global** — `.vscode/settings.json` intentionally silences ESLint for this repo.
5. **`graphify-out/`** is generated — excluded from lint in `biome.json`; do not manually maintain.
6. **Deployment** — GitHub Pages primary on every push to `main`; `vercel.json` remains as reference but is no longer auto-deployed — see **docs/DEPLOYMENT.md**.

### Parent / Host CLAUDE.md

If a **parent** `CLAUDE.md` exists elsewhere on the machine (for example `/home/pc/CLAUDE.md`), it may contain workspace-crossing rules (e.g. global graphify settings). This **repo-level `CLAUDE.md`** takes precedence for this project's version and tooling details.

---

## Architecture

### Routing and Views

**Single-page app with view-switching via Jotai atoms** — not file-based routing. `App.tsx` switches on `activeViewAtom` from `store/app.ts` to render one of 17 view components in `pages/`. The `useNavigation` hook wraps view transitions. `store/appHistory.ts` alone writes the address and the steps of the back button.

### State Management

Four distinct layers — do not mix them:

| Layer | Tool | Use for |
|-------|------|---------|
| Server state | TanStack Query v5 `useQuery` / `useInfiniteQuery` | Archive API responses, infinite scroll |
| Global persistent state | Jotai + `safeAtomWithStorage` | Theme, language, library, settings |
| Feature state | Jotai atoms (not persisted) | Audio player, search, downloads, AI archive |
| Local UI state | `useState` | Modals, form inputs, hover |

Key rules:

- **Never cache API data in atoms** — that's TanStack Query's job. All list views use `useInfiniteQuery`.
- **`safeAtomWithStorage`** (in `store/safeStorage.ts`) for all persisted atoms — it degrades gracefully when localStorage is unavailable. Don't use raw `atomWithStorage`.
- **Derived state**: use `selectAtom` or read-only derived atoms (not effects) to avoid unnecessary re-renders.
- **Token storage**: OAuth tokens → `sessionStorage` (not persisted across tabs); user preferences → `localStorage` via `safeAtomWithStorage`.

### Data Fetching Resilience

- `services/archiveService.ts` is the single place for Internet Archive API calls.
- `utils/fetchWithRetry.ts` provides per-request retries with exponential backoff + jitter and `Retry-After` awareness for 429s.
- `utils/requestQueue.ts` caps concurrent archive.org requests to reduce rate-limit pressure.
- TanStack Query IA defaults set `retry: 0` so the service layer remains the source of retry truth and request multiplication is avoided.

### i18n System

Namespace-based runtime loading. Translations live in `locales/{en,de}/{namespace}.json`. The `prebuild` hook via `scripts/sync-locales.mjs` copies them to `public/locales/` and validates that DE has all keys from EN (fills missing keys with placeholders).

- Access via `useLanguage()` hook → `t('namespace:key.subkey')`
- Register new namespaces in the `NAMESPACES` array in `store/i18n.ts`
- `pnpm run check:i18n` exits non-zero if DE is missing keys (used in CI)

### Services

`services/archiveService.ts` — **all** Internet Archive API calls (retry, exponential backoff, concurrency cap, validation). Always consume via TanStack Query hooks in `hooks/`, never call directly from components.

`services/aiService.ts` describes every AI task, `services/ai/` talks to the provider (throttling, errors, answer parsing). Never call a provider from anywhere else. OAuth is PKCE-based via `geminiAuthStorage.ts`; no client secret in frontend.

### PWA / Service Worker

`public/sw.js` multi-strategy caching (network-first navigation, SWR for API/static where configured). **IA JSON/API** uses a longer network timeout than images so slow `advancedsearch`/`metadata` responses are not cut off at 15s. Keep `archiveService` `REQUEST_TIMEOUT_MS` slightly above that value. Bump `CACHE_VERSION` when cache behavior changes. `public/sw-register.js` is loaded from `index.html` with the base path.

### Vite Config and Base Path

`vite.config.js` reads `VITE_BASE_PATH` (defaults to `/Internet-Archive-Explorer/`). `@/` alias resolves to project root. Manual chunks: `react-core`, `query-core`, `ui-kit`, `state-core`, `vendor`.

### Views

New feature or view: use the `new-feature` skill for the full checklist.

Every view must have: proper loading skeletons, error states next to what failed, with a way to try again (a toast only if the failure would otherwise stay invisible), and reduced-motion variants for animations.

**Never break existing hubs:** Videothek, Audiothek, Rec Room, Images Hub, Scriptorium, Library, Web Archive, AI Archive, Storyteller.

### TypeScript

Types that several modules share live in `types/`, split by domain; `types.ts` only re-exports them. Props and types used by one module stay in that module. **`noExplicitAny`** is enforced by Biome. Path aliases are resolved by Vite.

## Key Conventions

- **Icons**: own icon family in `components/icons/` for media, areas and navigation (see DESIGN.md); `lucide-react` for everything else; `components/Icons.tsx` is legacy, do not add to it
- **XSS**: all HTML content → `DOMPurify` via `utils/sanitizer.ts`
- **Animations**: CSS only (`animate-*` classes in `index.css`, Tailwind transitions); always pair with `motion-reduce:`
- **Design**: follow **DESIGN.md**. Colors come from `styles/tokens.css` through Tailwind (`bg-page`, `text-ink`, `border-edge`, `bg-wall`, `bg-label`, `bg-stripe`), never as raw hex. No glass, neon or decorative gradients
- **Accessibility target**: **WCAG 2.2 AA** — semantic HTML, aria labels, focus management, `aria-busy` on loading regions, live regions for dynamic content. E2E a11y checks via `@axe-core/playwright`.
- **Security**: CSP is a `<meta http-equiv>` tag in `index.html` (not a server header) — changes there affect what the browser permits
- **Environment**: secrets in `.env.local` (git-ignored); see `.env.example` for key names

## Known Tech Debt (don't add more)

- **Dual toast system**: both `store/toast.ts` (Jotai atom) and `contexts/ToastContext.tsx` exist — don't add a third approach; use whichever is already used in the file you're editing
- **No API base client**: `archiveService.ts` constructs URLs directly — don't replicate this pattern; note it and propose an abstraction if touching that service

## Working Style

### Clarify before implementing architectural decisions

Hard rules govern which layer owns what (see State Management above). When a task is ambiguous — Jotai atom vs TanStack Query? new atom vs derived atom? hook vs service call? — name the tradeoff explicitly before implementing.

### Match existing patterns exactly

Use the color tokens of DESIGN.md (not raw hex), `safeAtomWithStorage` for persisted atoms (not raw `atomWithStorage`), the `services/ → hooks/ → components/` call chain, and `useLanguage()` for all user-facing strings.

### Verification-first for bugs

Before fixing, identify which command exposes the bug: `pnpm exec tsc --noEmit`, `pnpm run lint:ci`, `pnpm run test:e2e`, or a build check. Name the failure first, then fix.

---

*Last updated: 2026-12-26 — always treat the current checkout of this file, `CONTRIBUTING.md`, and `docs/DEPLOYMENT.md` as authoritative.*

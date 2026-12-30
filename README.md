<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg" />
    <img src="docs/brand/logo-light.svg" alt="Logo: a cassette with two curious eyes" width="160" />
  </picture>
</p>

# Internet Archive Explorer

[![CI](https://github.com/qnbs/Internet-Archive-Explorer/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/qnbs/Internet-Archive-Explorer/actions/workflows/ci.yml)
[![CodeQL](https://github.com/qnbs/Internet-Archive-Explorer/actions/workflows/codeql1.yml/badge.svg?branch=main)](https://github.com/qnbs/Internet-Archive-Explorer/actions/workflows/codeql1.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Ask DeepWiki](https://devin.ai/assets/askdeepwiki.png)](https://deepwiki.com/qnbs/Internet-Archive-Explorer)

An independent, client-side application for discovering, exploring, and organizing material from the [Internet Archive](https://archive.org). It brings search, media hubs, a personal library, and a research workspace together in an installable web app.

**Live app:** [qnbs.github.io/Internet-Archive-Explorer](https://qnbs.github.io/Internet-Archive-Explorer/)

> Internet Archive Explorer is an independent project. It is not affiliated with or endorsed by the Internet Archive.

## What you can do

- Search Archive collections, filter and sort results, and inspect item details.
- Browse dedicated shelves for **Books**, Videothek, Audiothek, Images Hub, Rec Room, For You, Web Archive, Storyteller, and creator/uploader views.
- Filter books by title/author, language, publication year range, and sort order, read them with a direct `archive.org` fallback, or explicitly send a book into a Scriptorium workset.
- Save favorites, tags, collections, and notes in a personal library; organize items with bulk actions.
- Gather documents into Scriptorium worksets for reading, research, and note-taking.
- Keep generated summaries, insights, and stories together in AI Archive.
- Optionally use AI features with your own Gemini or OpenRouter key.
- Open every area without a connection after one visit, with your own data and the covers and answers that were stored. Films, sound and new searches need a connection.
- Use the interface in English or German.

## Architecture

| Area | Implementation |
|---|---|
| UI and build | React 19, TypeScript 6, and Vite 8 |
| Navigation | React Router provides the app base path; Jotai `activeViewAtom` selects the main view |
| State and requests | Jotai for client state; TanStack Query for Archive API data |
| Archive access | Services call public `archive.org` endpoints, validate responses, and apply retry/concurrency controls |
| Browser storage | Preferences and personal data stay in browser storage; IndexedDB and local-storage recovery support persistence, with no project backend or cloud sync |
| Caching | IndexedDB caches selected Archive responses; the service worker stores the whole app, one cache per version, and also Archive answers and covers |
| Optional AI | The browser connects directly to the selected provider, Gemini or OpenRouter |
| Localization | Namespace-based English and German translations |

The app is a single-page application. API data is managed through TanStack Query rather than copied into persistent state atoms. User data is stored locally in the browser; exporting a backup is the user's responsibility.

## Get started

The CI baseline is Node.js 22. Use Corepack and the pnpm version pinned in `package.json` (`pnpm@10.6.1`) for local parity.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm run dev
```

Vite serves the app at `http://localhost:5173/Internet-Archive-Explorer/` by default. To test a root-path deployment:

```bash
VITE_BASE_PATH=/ pnpm run dev --host 127.0.0.1 --port 5173
```

## Optional integrations

Copy `.env.example` to `.env.local` only if you need optional local configuration. Do not commit `.env.local`.

- `VITE_GOOGLE_CLIENT_ID` enables the optional Google sign-in flow.
- `VITE_RECROOM_OPEN_ON_ARCHIVE` controls whether Rec Room games open on Archive.org.
- AI is optional. Configure it in **Settings → AI Features**. Gemini API keys use browser `sessionStorage`.
- To use OpenRouter, select it as the provider. Select **Sign in with OpenRouter** and authorize a key on the OpenRouter site, or enter your own key and select **Check and connect**. Select **Choose a model**, then **Load public catalog**, and pick a free model that supports your task. The app remembers your model choice, and you will need to reconnect the key after reloading. The app checks catalog rates and model capabilities again before sending a prompt.
- The `VITE_ALLOW_BUILD_TIME_GEMINI_KEY` / `VITE_API_KEY` fallback is restricted to explicitly enabled development builds. Do not use it for production builds.

## Validate changes

`pnpm run check` runs Biome, TypeScript, and the unit tests. The main CI workflow also runs the security audit, locale check, coverage-enabled unit tests, production build and bundle budgets, browser/accessibility tests, and Lighthouse CI.

For a subset of CI checks you can run locally:

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium
pnpm run audit
pnpm run lint:ci
pnpm run check:i18n
pnpm exec tsc --noEmit
pnpm run test:unit:coverage
ANALYZE=true VITE_BASE_PATH=/Internet-Archive-Explorer/ pnpm run build
pnpm run check:bundle-size
CI=true PLAYWRIGHT_BASE_PATH=/Internet-Archive-Explorer/ pnpm exec playwright test --project=chromium
pnpm dlx @lhci/cli@0.14.0 autorun --config=./lighthouserc.json
```

When `CI=true`, Playwright serves the built `dist/` output, so build it before running tests. The main browser job runs the full suite in Chromium; a separate CI job runs tagged smoke tests in Firefox, WebKit, and Pixel 7 mobile Chrome. These are targeted smoke checks, not comprehensive browser certification.

To reproduce the cross-browser smoke job locally:

```bash
pnpm exec playwright install --with-deps chromium firefox webkit
CI=true PLAYWRIGHT_BASE_PATH=/Internet-Archive-Explorer/ pnpm exec playwright test --grep @smoke --project=firefox-smoke --project=webkit-smoke --project=mobile-chrome-smoke
```

## PWA, accessibility, and offline use

After the first visit the service worker loads the rest of the app in the background, with the texts of the language in use. From then on the app opens from the device. Each version has a cache of its own that only counts when it is complete, so a page never meets the scripts of another version. A notice says when a new version is ready. With data saving switched on in the browser, only what was used is stored. Archive answers are shown from the cache and refreshed in the background, and covers are kept for 30 days before they are looked up again. Films, sound and downloads always need a connection.

The project targets WCAG 2.2 AA. CI includes automated axe scans and Lighthouse accessibility checks, plus keyboard, focus, and reduced-motion coverage. Automated checks are useful signals, not a guarantee of full accessibility conformance.

## Privacy and security

- The application has no project backend, user account, or cloud library sync. Personal library data and preferences are stored in the browser and can be lost if site data is cleared; use the app's export feature for a backup.
- OpenRouter sign-in uses a five-minute authorization attempt in `sessionStorage`. The app stores a hash of the redeemed attempt in `localStorage` to prevent duplicate redemption across tabs, and prunes expired claims on the next redemption. Your OpenRouter account retains any key you authorize until you revoke it or it expires.
- Archive searches and item requests go to Archive.org services. When you invoke an AI feature, the selected provider receives the prompt and the relevant item content for processing.
- Gemini keys and Google OAuth tokens are held in browser `sessionStorage`. OpenRouter keys stay in memory until the app reloads or you forget the key. These credentials are accessible to code running in the app origin.
- The app uses a Content Security Policy meta tag, DOMPurify for external HTML, and runtime validation for API responses. These controls reduce risk but do not make untrusted content or browser storage inherently safe.

For responsible vulnerability reporting, follow [`.github/SECURITY.md`](.github/SECURITY.md).

## GitHub Pages deployment

The production app is hosted at [qnbs.github.io/Internet-Archive-Explorer](https://qnbs.github.io/Internet-Archive-Explorer/). Repository Pages must use **Settings → Pages → Build and deployment → GitHub Actions**.

After main CI succeeds, the deployment workflow verifies and publishes that CI run's build artifact for the exact current `main` SHA. It checks the artifact digest and provenance and refuses stale artifacts. A separate live smoke workflow verifies the deployed site and its provenance against the CI and deployment runs. Automatic and manual retention are scoped to the `github-pages` deployment environment and keep three deployments by default.

See the [deployment guide](docs/DEPLOYMENT.md) for operational details.

## Contributing and project information

- [Contributing guide](CONTRIBUTING.md)
- [Security policy](.github/SECURITY.md)
- [Copyright and license notice](NOTICE)
- [Third-party notices](THIRD_PARTY_NOTICES.md)
- [Web/PWA asset provenance inventory](public/ASSET_PROVENANCE.json)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Release process](docs/release-process.md)
- [Changelog](CHANGELOG.md)
- [Issues](https://github.com/qnbs/Internet-Archive-Explorer/issues)
- [Releases](https://github.com/qnbs/Internet-Archive-Explorer/releases)

This project's own source code and documentation are licensed under the [Apache License, Version
2.0](LICENSE). This license does not apply to third-party dependencies, fonts, Internet Archive items
or media, or Archive content embedded in screenshots; those retain their respective licenses and
rights. MIT grants for earlier MIT-licensed versions remain unchanged.

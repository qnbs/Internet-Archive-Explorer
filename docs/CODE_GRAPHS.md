# Code graphs

Two tools know how the code of this app hangs together. Both are optional, run on your own computer and are not a dependency of the project.

| | [CodeGraph](https://github.com/colbymchenry/codegraph) | [graphify](https://github.com/Graphify-Labs/graphify) |
|---|---|---|
| Good for | Finding code, its callers and what a change can reach | An overview of the areas and what connects them, documents included |
| Result | `.codegraph/`, only on your computer | `graphify-out/`, in the repository |

## Set up

```bash
npm install -g @colbymchenry/codegraph@1.6.7
uv tool install graphifyy==0.9.139   # with two "y": the package "graphify" is something else
pnpm run graphs:update
```

These are the versions that were tried here. A newer one is fine if `graphs:update` still works; change the numbers here and in `scripts/code-graphs.mjs` then.

Installing or upgrading CodeGraph can write a section about itself into the global instructions of your AI tools (`~/.claude/CLAUDE.md`, `~/.codex/`). Look at those files afterwards.

## Commands

| Command | What it does |
|---|---|
| `pnpm run graphs:update` | Brings both graphs up to date |
| `pnpm run graphs:status` | Tells how many commits the graph in the repository is old |
| `codegraph explore "keepInSight"` | Source, callers and tests of a symbol |
| `codegraph impact claimAtom` | What a change of it can reach |
| `graphify path "StoryText" "useReader"` | How two parts are connected |
| `graphify query "how is a book read aloud"` | The part of the graph around a question |

## The tests of a change

`pnpm run test:affected` runs the unit tests that the changes since `main` can break, `--list` only names them. It needs neither of the two tools: `scripts/importGraph.mjs` follows the imports as TypeScript reads them. CodeGraph 1.6.7 misses what is loaded later with `import()`, and this app loads every area that way.

If a change reaches `tests/setup.ts`, `vitest.config.ts` or the lockfile, every test counts. The command then names them and leaves the run to CI, or to `pnpm run test:unit`.

It compares with `origin/main`. If your clone does not have that, get it with `git fetch origin main:refs/remotes/origin/main`.

It is for quick feedback while working and can miss a test that depends on something else, such as a text file or a style. CI always runs everything.

## Rules

- Commit `GRAPH_REPORT.md`, `graph.json` and `graph.html` in a pull request of their own, at the latest before a release. Never mix them with a change of the code: they are several megabytes and hide it.
- Everything else in `graphify-out/` and all of `.codegraph/` stays on your computer.
- A graph is a map and not a proof. Read the code before you change it.
- `graphify update .` works without AI. Naming the areas or reading pictures with a model (`graphify label`, `/graphify`) sends content to its provider: only do that on purpose.
- The scripts switch off usage data and the question for updates. If you call `codegraph` yourself, set `DO_NOT_TRACK=1`, or run `codegraph telemetry off` once.
- `.graphifyignore` lists what graphify leaves out. CodeGraph follows `.gitignore`.

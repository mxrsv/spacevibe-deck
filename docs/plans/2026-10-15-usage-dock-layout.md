# Usage dock layout

- **Started:** 2026-10-15
- **Status:** built and approved by eye (2026-10-16) on branch `feat/usage-dock-layout`
  (worktree `../../spacevibe-deck-worktrees/usage-dock-layout`), rebased on `main` `aef01d99`,
  **not merged**: waiting for the owner's go.
- **Spec:** [usage details page](../specs/2026-10-14-usage-details-page.md), R1 (the dock stays a
  summary) and R8 (Details adds Totals and Models). DL-16.1, 16.2, 16.7 were rewritten and
  DL-16.9, 16.10 added (Part II patterns).
- **Source:** scout of `pingdotgg/t3code` (MIT) and `superset-sh/superset` (ELv2, ideas only),
  2026-10-15.

## Slices done on the branch

1. Dock leads with remaining allowance, one block per agent, one tile per window; the period
   selector sits right of the Estimated API cost heading.
2. Allowance warms at 30% and reds at 15% with **Low**; figures dim to 60% while a period reloads
   (allowance does not). The pace tick was tried and removed on purpose; do not re-add it.
3. Per-agent cost cards (2 columns) under the hero figure.
4. Details page: Totals (`usage-totals*`) and Models (`usage-models*`) via
   `usage-details-sections.tsx`; `estimateCacheSavingsUsd` in `src/lib/usage-pricing.ts`,
   `bucketsInRange` in `usage-ranges.ts`.
5. Selected period is a badge (12% `--fg` wash, no weight change).
6. Fix: a zero-token model (Claude's `<synthetic>` turns) no longer shows as a `$0.00` Models row;
   found by the E2E run on the owner's real history.
7. Docs: DL-16.9, DL-16.10, spec R8 (committed on the branch).

## Verification (2026-10-16, worktree, machine load ~60 to 110)

- `npx tsc --noEmit` exit 0; `npx oxlint` no errors (warnings only, pre-existing); prettier clean
  on every file changed against `main`.
- `vitest run src/ui/usage src/lib src/styles scripts`: 88 of 90 files pass. `scripts/release-cut.test.ts`
  and `scripts/updater-smoke.test.ts` failed under load in both full runs and passed 50/50 when run
  alone; the branch changes no file under `scripts/`.
- Gallery, six themes (deck-dark, deck-light, tokyo-night, dracula, one-dark, catppuccin-mocha):
  Details page checked at 1500 and 1000px wide (Totals 5 columns, then 3); dock checked with a
  third allowance window (fits three columns). Nothing broke.
- E2E (real Electron via `playwright-core`, isolated `userData`, Terminal pane, no agent): Token
  Usage menu opens the dock; the scan finishes; **Details** opens the page; Totals, Models and
  repository tiles render; Today, 7 days, 30 days and All each change Totals and Models together
  (processed 29.5M, 4B, 8.3B, 13.6B, and processed = cached + uncached + output within rounding);
  Escape closes the page. Back closed it in an earlier pass. The scanner read the owner's real
  `~/.claude` and `~/.codex` (the `HOME` override did not reach the main process); read-only.
- Not run: full `npm test`, `npm run build` was run for E2E only, Windows, a real device.

## Handoff

- Merge only after the owner says go: rebase on `main`, fast-forward `main`, write the
  `CHANGELOG.md` entry on `main`, `git worktree remove`, delete the branch, kill the 5175 server.
  The dirty primary checkout touches `14-dock.css` and dock files, not `12-usage.css`.
- Known limits, not changed: two allowance windows with the same duration (e.g. Claude's per-model
  weekly limit) would both read "Weekly"; a fourth window wraps to a full-width tile; the repo
  tiles' model summary still lists models by share without the zero-token rule.

## Deferred (owner decides; do not start)

Per-day detail when a timeline column is selected; legend rows that hide an agent; the "6.9x"
cache-savings multiplier; Cost by type or speed; whether Claude's per-model limit windows
("Weekly · Fable") are dropped by `currentLimitWindows`; area chart versus stacked columns on
Details.

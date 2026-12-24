# Landing stage sync with Deck 2.10 — plan

Record: Active task plan, started 2026-10-12. No spec: requirements are the owner's conversation
asks (2026-10-12): "the landing app stage no longer looks like the app — explore, list the
problems, then update the landing to match main", then "make the stage look like a working
session in focus, with many workspaces at work, so it markets better".

Checkout: worktree `../../spacevibe-deck-worktrees/landing-sync`, branch `feat/landing-sync`
from `origin/main` `fb54e5c1` (the deployed landing, hero rebuilt in `ceee0e7e`; local `main`
diverges and still carries the older hero). Fourth live worktree — over the three-worktree
limit, made before the owner answered that question; say so in the handoff.

Reference build: released 2.10.0 (`origin/main`). Reference rendering: gallery `?section=chrome`
"Current Electron target shell" with `__TAURI_INTERNALS__` swallowed (real `AgentRail`, strip,
tools row, usage line); values read from computed styles and `src/styles/04a/04c/06/15/20/23/24`.

## Gap inventory (2026-10-12)

- Hero rail is the 1.1 card rail (green frame, `3 active`, folded strips, `Primary` badges);
  the app is the tree: project header + `N need you`, branch label line + `worktree` tag,
  two-line rows (task label / `Agent · sentence`), state badge on the logo corner.
- Frame row `+ New` → sidebar toggle + Deck brand; create row `Worktree · Folder · + Agent`.
- Missing rail foot: tools icon row + one-line usage summary.
- Strip of tab chips → breadcrumb `project › branch › [space] › session` (sidebar mode hides
  marks), needs-you chip, Dev servers chip, More, dock toggle. Files left the strip in 2.10.0;
  the Agent Board is retired.
- Panes: flush grid → rounded cards in a 4px gutter, agent header (logo + sentence), focused
  pane traced in the inverted-row ink. Palette: current `deck-dark` (#0a0a0a / #141414).
- All seven feature panels and their EN/VI copy are 1.1-era (cards, bars, ⌘⇧O board,
  New Agent list, files in the strip, pre-2.4 Settings → Agents).

## Slices

1. **Hero stage** (this session): new renderers in `marketing/stage/` beside the old ones
   (tour panels and the video still import `renderStageRail`/`renderStageStrip`), palette
   scoped to the hero window, beat engine retargeted, busy multi-workspace data. Motion budget
   of 2026-10-10 kept: panes hold a frame, ≤1 working + ≤1 asked row per beat.
2. **Feature panels 01–07** + EN/VI copy: next session; owner to pick panel 02's replacement.
3. Stale assets to check: `og-cover.png` (`scripts/capture-og-cover.mjs`), `demo-loop.*`.

## Verification (slice 1)

- Side-by-side screenshots: gallery shell vs hero at 1440, 1280 and 390 widths.
- `npx vitest run marketing/` and lint on changed files in the worktree.
- Commit on `feat/landing-sync` with `git commit -- <paths>`; no push (a push to `main`
  deploys deck.spacevibe.dev) until the owner's eye review.

## Handoff

**2026-10-12, slice 1 shipped.** The owner approved the rail by eye (`rail-compare.png`) and
asked for the hero alone now, the sections after it later. `origin/main` fast-forwarded
`fb54e5c1..4e73f212`: `7965ce86` (hero) + `4e73f212` (OG cover re-shot with
`scripts/capture-og-cover.mjs`). Landing workflow and Vercel both green on `4e73f212`;
deck.spacevibe.dev renders the tree rail (8 rows, asked row on the still frame) and serves the
new `og-cover.png` byte-identical to the commit. WebKit 1440/390 captures matched Chromium. No
CHANGELOG entry (landing changes carry none, as `ceee0e7e`). Worktree and `feat/landing-sync`
removed. Local `main` still carries the older hero; it reconciles with `origin/main` whenever
that divergence is settled, not by this task.

Slice 2 (the panels) is deferred by the owner and is already another session's work: the
Chapters + widgets redesign on `origin/feat/landing-standout` (`d9224fb5`, pushed, unmerged)
replaces the seven panels and drops the Board, which settles panel 02. `git merge-tree` showed it
merging cleanly over `4e73f212` (textually; not built). Do not redraw the panels here. Its
dead-panel cleanup must keep `stage/appwin.js` and `stage/stage-data.js`: the hero imports
`renderStageAgentMark`, `deepFreeze` and `stagePanes` from them. Still open: `demo-loop.*`
stays in that redesign, and its poster shows the card-era rail directly under the new hero —
re-record or hide is the owner's call.

Slice 2, the demo loop included, is now owned by
[2026-10-12-landing-redesign.md](2026-10-12-landing-redesign.md).

**Earlier, slice 1 built.** Commit `7965ce86` on `feat/landing-sync`. New: `marketing/stage/stage-tree.js`
(renderers), `stage-icons.js` (Phosphor paths at the app's fill/bold weights),
`working-session.js` (fixture), `landing-prototype/styles/appwin-tree.css` (sizes as app px ×
`--u` = 100cqw/1100). The hero no longer mounts the stream engine; panes are static frames
(Claude held mid-run at its last `think`). Beat targets `detach-codex`, `detach-claude`,
`api-claude`; `syncNeeds` recounts project counts and the strip chip after every paint.
`STILL_BEAT` = 3 so a phone (top of the rail only) still shows the question.

Checked: rail side by side with the gallery's real `AgentRail` (offsets/type match by eye);
1440, 1280 and 390 captures; beat sampled at 0.5/5/10.3/14.8/19.5s (counts and chip agree);
`npx vitest run marketing/` 51 passed; prettier clean (oxlint ignores `marketing/`);
`npm run build:landing` ok and every hero image loads from `dist`. `scripts/ipc-contract.test.ts`
fails identically on the primary checkout (pre-existing, not this change).

Version label in the brand row deliberately omitted.

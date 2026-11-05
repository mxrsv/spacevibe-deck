# UI recipes and ratchet — plan

Spec: [docs/specs/2026-11-05-ui-recipes-ratchet.md](../specs/2026-11-05-ui-recipes-ratchet.md) (RCP-1..32,
AC-1..6). Parent: [docs/specs/2026-11-03-ui-composition.md](../specs/2026-11-03-ui-composition.md).

**Visual standard:** the owner approved it by eye on 2026-11-05. It is a multi-file static mock under
[`src/gallery/layout-mocks/ui-recipes/`](../../src/gallery/layout-mocks/ui-recipes/index.html), and it
ships with this track's PR, so the standard lands on `main` beside the code it governs:
- `index.html` plus nine tabs: window, launcher, rail, stage, dock, overlays, settings, notices, rules;
- `tokens.css`, `chrome.css` and `app.js`;
- `DECISIONS.md`, the record of every decision. If the spec is silent, DECISIONS.md decides.

Open `src/gallery/layout-mocks/ui-recipes/index.html` in a browser, with `?theme=dark` or
`?theme=light`. The gallery is never bundled (R7), so the mock costs the app nothing. Decision 5
below already applies to it: its dims are opacity and a colour scrim, with no `filter`.

Status: stages 0–6 and stage 7's build half built (2026-11-05), in draft PR
[mxrsv/spacevibe-deck#98](https://github.com/mxrsv/spacevibe-deck/pull/98); waiting for the
owner's eye review.

## Operating contract

Built in a cloud session on branch `claude/ui-recipes-full`, cut from `mock/ui-recipes` so the mock
stays in the tree for the whole run and lands on `main` with the PR.

- **Work:** one branch for the whole track. Commit each stage below with `git commit -- <paths>` when its checks pass. Push the branch after each stage, and open one draft PR against `main` after stage 0.
- **Merge:** do not merge. The owner merges after the final eye review (stage 7). This repo's rule: a UI change is not merged before the owner's eye approval.
- **No Electron, no Playwright (round 1 only):** never launch Electron or drive the app with Playwright; the owner's rule. Gallery state sheets are the visual evidence. Capture them headless if the sandbox has Chromium; otherwise let [`pr-shots.yml`](../../.github/workflows/pr-shots.yml) take them on the PR. **Round 2 lifts this** for the parity checks only, under the conditions in [Round 2](#round-2-mock-parity-2026-11-05).
- **Stop only for:**
  - a fork under `AGENTS.md` Forks that this plan does not name;
  - a red policy suite you cannot attribute;
  - the final eye review.
- **Named forks, authorized with this plan:** the DL changes the spec's "Design-language changes" table lists as approved. They are DL-1.3, DL-20.5, the new §20 row and weight scales, the new §21 pressed rule, DL-27.3 and DL-14.1. Rewrite each in `docs/DESIGN-LANGUAGE.md` in the commit that ships it.

## Decisions (owner, answered 2026-11-05)

The owner approved all six recommendations. Each is now a named fork, authorized like the ones
above.

1. **DL-1.2:** approved. The braille loop runs on the rail row, the strip tab and the pane header,
   and holds ⠹ under reduced motion.
2. **DL-1.3 / DL-1.6:** approved. Preset popups use `--elev-*` instead of `shadow-md` and `ring-1`,
   the preset's weight 500 goes, and an `RCP-n` value wins over the preset's own.
3. **DL-4.4:** approved. The legacy type ladder gains the 16 rung (`--type-dialog`).
4. **DL-21.7:** approved. A panel footer and the avatar get the 3% resting wash.
5. **Remembered-row dim:** approved. DL forbids `filter`, so the logo dims by opacity 0.5 alone and
   a backdrop dims under a colour scrim; the mock was updated to match.
6. **Unplaced surfaces:** approved. The browser toolbar ships with stage 3; notices, launcher forms
   and the usage page ship with stage 5.

## Stages

| Stage | Covers | Work | Checks |
| --- | --- | --- | --- |
| 0 Tokens and ratchet | RCP-1..23 tokens; RCP-24..29 | **Tokens.** Add the missing tokens to `src/styles/01-tokens.css`, plus `src/lib/derive-colors.ts` for per-theme values, under the spec's names: `--space-*`, `--row-24/32/44`, `--control-h-*`, `--elev-1/2/3`, `--state-pressed-bg`, the status inks, scrollbar and selection.<br>**Ratchet.** Extend `src/styles/composition-rules.test.ts` (CSS) and `scripts/ui-composition-gate.test.ts` (`.tsx`) with every check the spec names. Seed a per-file debt ledger with today's counts, so the suite is green on day one. Add the `ui-scale: <reason>` exception.<br>**Icons.** Type `DeckIcon`'s `size` prop as 16 \| 14 \| 12. | The policy suites pass. A seeded off-scale value of each kind fails, and the same value with `ui-scale:` passes (AC-4). |
| 1 CMP-20 leak | RCP-29 | Move the live classes (`rail-create`, `nt-primary-action`, `dock-panel`, `file-panel`, `file-tree-shell__status`, and any others the move finds) out of the exempt partials `04a–04f`, `14-dock.css` and `19-agent-board.css` into the live surface's stylesheet. | The tests beside the changed files, and the policy suites. |
| 2 Rail | RCP for rail, rows 44, leading mark, braille | The project rail and remembered rows reach the mock's rail tab. Debt for their files goes to 0, and DL-27.3 is rewritten. | Ledger rows for rail files are gone; rail tests pass; gallery sheet. |
| 3 Stage bar and pane header | stage, toolbar, browser toolbar | Tab strip, chips, toolbar and split buttons, pane header and divider. | Same. |
| 4 Dock | dock | Strip, file tabs, breadcrumb band, Changes stack, tree, Usage, History, Files. | Same. |
| 5 Overlays | menus, popovers, tooltips, modals, forms, notices, usage page | Preset popups adopt `--elev-*` (decision 2). | Same. |
| 6 Command Settings | settings | Frame plus row patterns. | Same. |
| 7 Owner eye review | AC-2, AC-3 | **Gallery sheets.** One gallery section per surface from the real components (`src/gallery/force-states.ts`), in graphite and Deck Light, beside the mock. Show every state: rest, hover, focus, selected, selected+focus, pressed, disabled, drag-over, needs you.<br>**Review.** The owner reviews by eye once, then runs the real app once. | The owner's yes. |

**Every stage:**
- run the tests beside the changed files;
- run `npx prettier --check` and `npx oxlint` on the changed files;
- run `npx vitest run scripts/ src/styles/ --exclude '.claude/**'`;
- run `npx tsc --noEmit -p tsconfig.json`.

The full suite and builds are CI's job. A suite red on the clean clone before any change is pre-existing: list it, do not chase it.

## Round 2: mock parity (2026-11-05)

Round 1 changed tokens only; the app still did not look like the mock. Round 2 changes every
surface's components to match its mock tab in structure, content, look and theme. Requirements
are the spec's [Mock parity](../specs/2026-11-05-ui-recipes-ratchet.md#mock-parity) (MPR-0 to
MPR-8, RCP-30a), its Acceptance (AC-7 to AC-17) and its Traceability table; every owner decision is
in [`DECISIONS.md`](../../src/gallery/layout-mocks/ui-recipes/DECISIONS.md) (Q1 to Q31, P0 to P19);
the 51 measured differences are in
[`parity-deltas.json`](../../src/gallery/layout-mocks/ui-recipes/parity-deltas.json).

**Operating contract, round 2.**
- **Checkout:** worktree `.claude/worktrees/ui-recipes-r2` on `claude/ui-recipes-full` (PR #98). The
  primary checkout stays on `main` and the owner's Deck Dev on port 1420 is never touched.
- **Order:** the owner's order below, one commit per surface with `git commit -- <paths>`. It overrides
  RCP-31's order, so the themes land seventh: WIN-10, LAU-02 and OVE-06's teal close at stage R2-7.
- **Subagents:** Sonnet writes the code, one brief per surface; a subagent owns its surface's files,
  never commits and never launches Electron. Shared files (`DESIGN-LANGUAGE.md`,
  `scripts/ui-composition-debt.txt`, `CHANGELOG.md`, `src/styles.css`, shared blocks) are edited by
  the coordinator at commit time, so a surface's commit never carries another surface's hunks.
- **Parity check (AC-7), required before each surface's commit:** the owner authorizes the real app
  with an **isolated userData**, following the `test-deck-app` skill:
  - static renderer build, never port 1420;
  - stub agents, never real Claude or Codex;
  - `~/.codex/hooks.json` backed up first; at the end only the hook groups the runs added are removed
    (they name `parity-r2`), proved with a diff;
  - the owner's real userData is never touched.

  Each surface is captured composed in graphite and Deck Light at 1280×800 (900 wide for the launcher
  and the stage) beside its mock tab, computed styles are diffed (U7), and
  `~/scratch/spacevibe-deck/parity-r2/index.html` marks each delta id closed, accepted (the spec's
  reason) or open (the reason). A new difference the diff finds is open, never self-accepted.
- **Hard stops, that surface only:** a fork under `AGENTS.md` (PTY ownership, process
  classification, window coordinator, tab materialization, layout/close/quit coordination, bundle,
  dependency, signing, updater, version, CI/workflow files); flipping a release switch (P19); a choice
  neither the ledger nor the spec decides. Calling an existing store action is not a fork.
- **Records:** each commit logs decision ID → file under Progress, so the PR's traceability is not
  rebuilt from memory.

| Stage | Surface | Requirements | Deltas it closes | Acceptance |
| --- | --- | --- | --- | --- |
| R2-1 | Window frame and launcher | MPR-1, MPR-2 | WIN-01, WIN-02, LAU-01, LAU-03 to LAU-07, LAU-10, LAU-11 | AC-8, AC-9 |
| R2-2 | Rail | MPR-3 | RAI-01 to RAI-04, LAU-08, WIN-09 (open until a real agent) | AC-10 |
| R2-3 | Stage: tab strip, pane header, toolbar, overflow menu, browser toolbar | MPR-4 | WIN-03 to WIN-06, STA-01 to STA-04, STA-06, LAU-09 | AC-11 |
| R2-4 | Dock | MPR-5 | WIN-07, WIN-08, DOC-01 to DOC-06, DOC-08, DOC-09 | AC-12 |
| R2-5 | Overlays: menus, tooltips, modals, forms, notices | MPR-6, MPR-8 | OVE-01, OVE-03 to OVE-06, RAI-05, NOT-01 | AC-13, AC-15 |
| R2-6 | Command Settings | MPR-7 | SET-01 to SET-06 | AC-14 |
| R2-7 | Themes (P10) | RCP-30a | WIN-10, LAU-02, the teal of OVE-06 | AC-9 |
| R2-8 | The `recipe-*` gallery sections, composed | RCP-32 | none | AC-2, AC-3 |

Then `npm run lint`, `npm test`, `npm run build`, `npm run electron:build`, `review-change` on the
round-2 range (high and medium findings fixed), a push to `claude/ui-recipes-full` and the PR body.

## Progress

- 2026-11-05: intent, grilling (Q1–Q31) and mock approved; shadow mid and the braille working mark picked. Spec `3e64b007`. Mock pushed to `mock/ui-recipes`.
- 2026-11-05: one cloud run on `claude/ui-recipes-full` built stages 0–6 and stage 7's build half, in draft PR [mxrsv/spacevibe-deck#98](https://github.com/mxrsv/spacevibe-deck/pull/98):
  - stage 0 `6a7a16a`: the tokens and `deriveRecipeTokens`, the RCP-25/26 ratchet seeded at 187 ledger lines (357 hits), `ui-scale: <reason>`, `DeckGlyphSize`; AC-4's seeded tests pass;
  - stage 1 `cb4293a`: the live classes moved to `04-rail-frame.css` and `14b-dock-surfaces.css`;
  - stage 2 `566f4a3`: the project rail and the braille mark (DL-1.2, DL-27.3); its guide line was put back by the closing commit (see Handoff);
  - stage 3 `4fa43fd`: the tab strip, toolbar, update action, pane header and browser toolbar;
  - stage 4 `a6fb92d`, with `d0865ec` for the Usage tab, Changes list, diff header and find bar glyphs;
  - stage 5 `af46497`: preset popups on `--elev-*`, controls at 400/600, the legacy floating surfaces, launcher, forms, usage page and sessions;
  - stage 6 `1a0c41c`: Command Settings;
  - stage 7 build `8c12a4a`: gallery sections `recipe-rail`, `recipe-stage`, `recipe-dock`, `recipe-overlays`, `recipe-settings`.
- The ledger now holds 47 lines (61 hits), none on a surface the mock draws. AC-1, AC-4, AC-5 and AC-6 are met for the live surfaces; AC-2 and AC-3 wait on the review.
- Final checks on `0471439` (the closing commit touches only docs and `CHANGELOG.md`): `npm run lint` exit 0 (warnings only); `npm test` 9730 passed, 2 failed, both failing on the clean base too (`shell-bootstrap`, `protocol` over IPv6); `npm run build` and `npm run electron:build` exit 0.

## Handoff

- **Next:** stage 7's review half. The owner opens the five gallery sections beside the mock (`npm run prototype:gallery`, then `gallery.html?section=recipe-…`), runs `npm run electron:dev` once, and answers on the PR. Fix what the review names on the same branch, then merge.
- **Not run:** the E2E gate (`test-deck-app`); this run's brief forbade Electron and Playwright. Screenshots come from `pr-shots.yml` on the PR.
- **Ledger left, all on old or content surfaces:** the old Settings screen (`07-config-rows.css`, `11-settings-*.css`, `ui/settings/**`, the shared `color-row`, `font-row`, `logo-row`, `github-star-button`), the old rail (`03-repository-rail.css`, `agent-rail`, `repository-rail`, `rail-create-row`, `sidebar-actions`, `worktree-card*`, `workspace-icon`'s fallback), the retired Agent Board, the legacy dock column (`dock-tab-registry`), `17-markdown.css`, and `deck-icon.tsx`'s Phosphor wrapper. Each line goes when its surface is cut over or deleted.
- **User guides:** `getting-started.md` keeps describing the old Agent Rail's dot ring. The braille mark draws only behind the `projectRail` and `shellStage` release switches, which packaged builds leave off, so the guide's working-mark line changes in the change that turns `projectRail` on. `vi/getting-started`, `vi/keyboard-shortcuts` and `vi/settings` were already stale on the base.

`/goal` Ship docs/specs/2026-11-05-ui-recipes-ratchet.md per docs/plans/2026-11-05-ui-recipes-ratchet.md: stage 0's tokens and ratchet with a seeded ledger, the CMP-20 leak moved, then rail, stage, dock, overlays and Command Settings each at zero debt with their tests and policy suites green (AC-1, AC-4–AC-6), then gallery state sheets in graphite and Deck Light and the owner's eye approval (AC-2, AC-3) before merge.

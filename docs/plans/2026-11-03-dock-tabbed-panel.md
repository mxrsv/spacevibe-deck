# Tabbed dock panel: implementation plan

Spec: [`docs/specs/2026-11-03-dock-tabbed-panel.md`](/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/.claude/worktrees/dock-tabs/docs/specs/2026-11-03-dock-tabbed-panel.md) (on the branch below until merged; requirement IDs `DOCK-*`).
Visual reference: `~/scratch/spacevibe-deck/dock-redesign/index.html`, block F (owner-approved 2026-11-03).
Checkout: `.claude/worktrees/dock-tabs`, branch `worktree-dock-tabs`, from `origin/main` `acebcd09`. The primary checkout holds another session's uncommitted dock edits; this work does not touch them.
Everything ships behind the existing `agentDock` release switch (off by default), so each stage is a small, safe commit.

## Operating contract

The owner asked to apply the design to the main app stage by stage (2026-11-03). Run the stages in order without asking again, commit each verified stage with `git commit -- <paths>`, and stop only for: stage 4's perf result (it picks between two designs), a fork under `AGENTS.md` Forks that this plan does not name, push/merge (owner approval, unless the W17 exception applies once the owner confirms), and the final eye approval.
No named forks: PTY, window coordinator, tab materialization, close/quit coordination, bundle, dependency, signing, updater and DL invariants are not touched.

## Decisions taken (owner did not choose; recommended options)

- Ask banner stays above the strip until stage 5; `In this space` is dropped in stage 1 (the rail lists the same agents).
- Files stays as a fourth fixed icon through stages 1 to 2, so no function is unreachable at any commit; stage 3 removes it when file tabs land.
- Diff stays in the existing diff column through stages 1 to 3. Putting stacked diffs in the dock is stage 4 and gated on a perf spike, because each `DiffEditor` mounts its own Monaco instance and `DiffColumn` is wired to the stage (`diff-layout.ts`, `diff-column.tsx:117-126`).
- Tab Changes shows an icon only, no count.

## Stages

Each stage: code, tests beside it, `scripts/check-changed.sh`, then `npm test -- scripts src/styles` with `--exclude '.claude/**'` from the primary or the plain command inside this worktree.

1. **Strip and views** (DOCK-1, 2, 3, 4, 5, 12). Replace the sections in `DockColumn` with one strip of fixed icon buttons (Changes, Usage, Files, History) and one body that owns the height. `agent-dock-state.ts`: a `dockView` signal replaces `dockSectionsOpen`; `SECTION_OF_TAB` and `dock-reveal.ts`/`use-reveal-dock-tab.ts` select a view; `app.tsx:340` selects the Files view. Bodies render without `DockSection` wrappers (Changes, Usage, History already are bodies). Drop `DockSpace`. Keep `DockAsk` above the strip. Remove `dock-section.tsx` and its CSS once unused. Verify AC-1, AC-2, AC-3, AC-4.
2. **Changes view rows** (DOCK-7 Changes row, DOCK-8, DOCK-12). Scope and totals row; file rows in sans with tabular `+a −d`; keep the press-to-diff behaviour. Verify against the mock.
3. **File tabs** (DOCK-6, DOCK-7 file row). A strip of document tabs built on `fileTabViews`/`surfaceFor(ws).tabs` (preview slot semantics already in `preview-slot.ts`), `+`, context menu, close ×; `FilePanel` gets a prop to hide its own header and "Open files" select; breadcrumb row; file-tree pane on the right (reuse `FileTreeView`), hidden by default under 560px. Remove the Files view icon. New controls go through `src/ui/controls`.
4. **Diff in the dock** (DOCK-10, decided 2026-11-04 after reading the data layer): a small in-repo line diff plus a lazy per-card plain hunk renderer, built on `createDiffSides`; no Monaco per file and no new dependency, so no spike is needed. Replaces the old plan of measuring Monaco.
5. **Narrow, Ask on the rail, retire** (DOCK-9, DOCK-11). Edge sheet at 320px; Ask detail on the rail row and delete `dock-ask.tsx`; delete dead stacked-dock code; rewrite DL §19 patterns, `docs/internals/file-surface.md`, `glossary.md`, `ui-conventions.md`, `overview.md`; CHANGELOG entry on `main` at merge time.
6. **Eye approval** (one final task). Run the dock in the app with the switch on and walk it against the mock; open the screenshot.

## Progress

| Stage | Status | Commit | Evidence |
| --- | --- | --- | --- |
| 1 | done | `b9c9d1f7` | `check-changed` 6 files / 161 tests pass; `vitest run scripts src/styles src/ui/agent-dock src/ui/dock src/files/ui`: 886 of 887 pass, the one failure (`scripts/electron-dev-build.test.ts`, timing under load) passes alone 6/6; `tsc --noEmit` clean; no visual check |
| 2 | done | see `git log` on `worktree-dock-tabs` | `dock-changes.test.tsx` 25/25; `vitest run scripts src/styles src/ui/agent-dock src/ui/blocks` 638/639, the one failure is `scripts/electron-dev-build.test.ts` (known timing flake, passes alone); `tsc` clean; no visual check |
| 3 | done | `daaa45f4` | `check-changed` 18 paths, 165 tests; `vitest run scripts src/styles src/ui/agent-dock src/ui/dock src/files` 1348/1349, the one failure is the known `electron-dev-build` timing flake (passes alone 6/6); `tsc` clean; oxlint 0 errors; omitted: open-in-editor and wrap toggle (no such actions in the repo); no visual check |
| 4 | pending | | |
| 5 | pending | | |
| 6 | pending | | |

## Fidelity backlog (owner, 2026-11-03: layout is better, still not the mock)

Known gaps by construction, from the code and the mock; the owner's marked screenshot decides the order and adds to it.

- F1. Diff still opens in the diff column; the mock shows stacked per-file diffs in the dock (stage 4, gated on a measurement).
- F2. Breadcrumb row has no open-in-editor split button and no wrap toggle (no such actions in the repo today); no maximize or panel toggle in the strip; no scroll arrows on the file tabs.
- F3. File tree pane uses the stock `FileTreeView` look; the mock has a search field, refresh, sort, dimmed ignored entries, a dot on folders holding changes, and calm sans rows. The owner's earlier tree restyling (full-bleed square rows, actions on hover) was in the discarded dirty work: patch kept in `~/scratch/spacevibe-deck/main-dirty-2026-11-03/`.
- F4. Ask banner still sits above the strip (stage 5 moves it to the rail).
- F5. Dock width stays 320 to 720; the mock is 700 and needs a maximize/expand control.
- F6. Pixel pass against the mock: tab height, spacing, divider, icon weight, popover and menu positions, italic preview, dirty dot.

## Mock F measurements (owner compares the app against block F; measured 2026-11-04 from the mock in Chrome)

Implement from these numbers, not from a description. Colours in F are the dark preset tokens verbatim, except the accent.

| Part | F value | Preset token |
| --- | --- | --- |
| Strip | 38px tall, padding 0 8px, 1px bottom border | border `oklch(1 0 0 / 10%)` = `--sidebar-border` |
| Fixed icon | 28x28 box, radius 5px, 2px gap, glyph 14px, muted ink | ink `--muted-foreground`; hover fill `--muted` |
| Group divider | 1px, padding-right 8px, margin-right 6px | `--sidebar-border` |
| File tab | full strip height (38), padding 0 10px, gap 6px, 12px text, no radius | inactive `--muted-foreground`, active `--foreground`, no fill |
| Active mark | 2px bar at the tab bottom, `#7aa2f7` | accent: app `primary` is teal, decision pending |
| Breadcrumb row | 40px tall, padding 0 10px 0 12px, gap 8px, 12.5px, bottom border | last segment `--foreground` weight 500, others `--muted-foreground` |
| Row buttons | 24x24, radius 5px | hover `--muted` |
| Tree header / row | 36px / 28px, row text 12.5px, left inset 12px | |
| Code | 13px / 20px line | mono |

Decisions taken when the owner said "approve" (2026-11-04): the strip keeps `--frame-h` (34px) so its hairline meets the stage strip's (the owner objected to a 5px seam break on 2026-08-16); the active mark keeps the theme `primary` rather than the mock's fixed blue, so every theme stays coherent. Applied in `fbbb9938`.

Note: F's fixed icons are padded rounded boxes, not flush cells; only the tab is flush. The `f614e20f` change made the icons flush and diverged from F there.

## Handoff

Stage 1 committed in `.claude/worktrees/dock-tabs` (`b9c9d1f7`, spec `43704a36`), nothing pushed. Stage 2 committed. Stage 3 committed (`daaa45f4`). Stage 4 needs a measurement in the running app (Monaco diff instances), which the owner has said not to launch unprompted: stopped here for the owner. In development builds every release switch is on, so `npm run electron:dev` in the worktree shows the new dock (it writes the owner real userData).

`/goal` Finish the tabbed dock behind `agentDock` per docs/specs/2026-11-03-dock-tabbed-panel.md: stages 1 to 5 committed with their tests, policy suites and lint green (AC-1 to AC-6), stage 4 decision recorded, then the owner's eye approval of the dock against mock block F.

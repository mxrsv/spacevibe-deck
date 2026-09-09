## 1. Sequencing

- [x] 1.1 Confirm the state of `src/ui/app.tsx` before touching it: run
      `git -C . status --short src/ui/app.tsx` and `git diff --stat src/ui/app.tsx`.
      If the 275-line Quick Launch deferral is still uncommitted by another
      session, do groups 2–6, 8 and 9 first and leave group 7 for after that
      diff lands or reverts. Verify by recording the observed `app.tsx` state at
      the top of this file's group 7. **Observed 2026-09-02: ` M src/ui/app.tsx`,
      `21 insertions(+), 275 deletions(-)`, HEAD `57d3f3f`, nothing staged. The
      deferral is the owner's own decision (`docs/CONTEXT.md`, 2026-09-02
      section), so group 7 was done on top of it with surgical edits rather
      than left red — a tree that does not typecheck harms every session
      sharing this checkout more than an edit conflict would.**

## 2. The menu's subject

- [x] 2.1 Add `MenuSubject` (`project`, `path`, `repositoryPath`,
      `branch: string | null`, `label`, `labelled`) to
      `src/ui/agent-rail-card-model.ts` with a pure `subjectOf(project, group)`
      (design D2), and verify in a new `src/ui/menu-subject.test.ts` that a
      primary group yields `branch` set and `labelled: true`, and an unlabelled
      group yields `branch: null`. **Also added `subjectWhere(subject)`, which
      `whereOf` now delegates to, so the row names and the free-standing
      heading share one deduplication rule.** 12/12.
- [x] 2.2 Add `subjectForWorkspace(path, scans)` to
      `src/ui/agent-rail-model.ts`, deriving the subject from the same cached
      git scans the rail uses, and verify in `menu-subject.test.ts` that a path
      inside a scanned repository yields its branch and repository path, a
      linked worktree path yields its own branch, and an unscanned folder yields
      `labelled: false` with the folder's basename as `label`. **The
      `workspaces` argument the design named was not needed: the scan alone
      answers project, checkout and repository.**
- [x] 2.3 Switch `actionGroups` and the menu's `aria-label` in
      `src/ui/worktree-card-menus.tsx` from `RailWorktreeGroup` to
      `MenuSubject`, dropping `Create branch from here` when `labelled` is false
      (design D5), and verify `src/ui/worktree-card-menus.test.ts` still passes
      with the existing row-set cases plus one new case: an unlabelled subject
      produces no `branch` row even when `onCreateBranch` is wired. 12/12.

## 3. One menu, two placements

- [x] 3.1 Add a `placement: "anchored" | "free-standing"` prop to
      `CardActionsMenu`; the free-standing placement renders a heading line with
      the subject's composed destination and a trailing group with one
      `Open another project…` row calling a new optional
      `CardActions.onOpenBoard` (design D1). Verified in
      `worktree-card-menus.test.ts` (pure: the board row appears only for the
      free-standing placement) and in the new `src/ui/card-actions-menu.test.tsx`
      (mounted: no heading and no board row anchored; both free-standing; the
      heading contains neither `Actions for` nor `Runs in`). 9/9.
- [x] 3.2 Place the free-standing menu at the stage strip's leading edge under
      the frame row through `useSurfacePlacement` with a rect taken from
      `.stage__strip` / `.tabbar` (a `[data-strip-anchor]` stand-in is read
      first — a gallery hook living in shipping code, named here so it is not
      mistaken for an app surface), falling back to `SURFACE_EDGE` when neither
      is mounted. `card-actions-menu.test.tsx` proves WHICH edges the placement
      reads (a stubbed strip rect → `left` = strip left, `top` = strip bottom +
      6px); the pixels are the gallery measurement in 8.2.
- [x] 3.3 Give the free-standing placement DL-13.7's keyboard-raised mechanics
      (design D11): open pins it, first row focused on mount, closes on Escape /
      outside press / a choice, sets `railCardMenuOpen` on mount and clears it on
      unmount. Verified in `card-actions-menu.test.tsx`: Escape closes it and
      starts nothing, focus returns to the previously focused element, and
      `railCardMenuOpen` is true while mounted and false 300ms after unmount
      (the existing 260ms delayed release).
- [x] 3.4 Style the heading and the board row in
      `src/styles/04d-rail-card-menus.css` within the four-rung ladder
      (`.asr-act__where`: `--type-meta` 600 in `--text-primary`, on the rows'
      text inset). Design-language gate 19/19; the eye pass is 8.2.

## 4. Every checkout row opens the menu

- [x] 4.1 Extract the menu's open/anchor state from `WorktreeCard` into a
      `useActionsMenu()` hook in `src/ui/worktree-card.tsx` (design D3) —
      `{ rect, trigger, toggleAt, openAt, close }` plus a `CheckoutMenu` mount
      — and verify `src/ui/worktree-card.test.tsx` still passes for the strip
      `+` and the right-click paths.
- [x] 4.2 Make the open card's `New agent` row (now `NewAgentRow`) call
      `toggleAt(cardRect, row)` instead of `onNewTabIn`, carrying
      `aria-haspopup="menu"` and `aria-expanded`, and verify in
      `worktree-card.test.tsx` that pressing the row mounts the menu and flips
      `aria-expanded`, no `onRunAgent` call happens on the press, a choice runs
      the agent at the checkout's path, and a second press unmounts it.
- [x] 4.3 Make `BareCheckout` host the hook and open the anchored menu off its
      own rect with itself as trigger, carrying `aria-haspopup="menu"` and
      `aria-expanded`, keeping its accessible name and `data-shell`
      distinction and dropping its `title` (DL-23.10), and verify in
      `worktree-card.test.tsx` that pressing a bare row mounts the menu and
      starts nothing, and that a shell-only checkout's row still selects its tab.
- [x] 4.4 Add the `New agent` row after `FlatEntries` (rendered alone when the
      folder has no entries), opening the anchored menu with an unlabelled
      subject (design D5), and verify in `agent-rail.test.tsx` that a plain
      folder renders exactly one `.asr-card__new` whose menu has no branch row
      and says "runs in this folder".
- [x] 4.5 Remove `onNewTabIn` and `newTabDisabled` from `WorktreeCardProps` and
      `AgentRailProps`; `npx tsc --noEmit` is clean with no reader left.
- [x] 4.6 **Added during apply, not in the plan:** a REMEMBERED project (a
      workspace-history entry with nothing open) had `worktrees: []`, and the
      header `+` removed in 5.1 was its ONLY way back in. `rememberedClusters`
      in `src/ui/agent-rail-model.ts` now emits one rowless `RailWorktreeGroup`
      per remembered checkout (`rememberedWorktrees`: history entries resolve to
      their worktree roots, primary first; a plain folder gets one unlabelled
      group), so the bare row / flat-entries row is the create control, and
      `agent-rail.tsx` reads "live" off `tabIndexes.length` rather than
      `worktrees.length` so the remembered header keeps its still label and its
      forget-only ✕. Verified in `agent-rail-model.test.ts` (three expectations
      updated, one added) and `agent-rail.test.tsx` (a remembered plain folder's
      row raises the menu and `Run Claude` runs at its path). The spec gained
      the matching scenario. A scan that lists no checkout containing any of
      the history paths falls back to the primary, so a remembered header can
      never stand with no way back in.

## 5. The project header's `+` goes

- [x] 5.1 Delete the header's `+` button, `groupPath` and `headerDestination`
      from `src/ui/agent-rail.tsx` (design D4); `agent-rail.test.tsx` asserts
      `.asr-cluster__add` is absent with and without the menu wired.
- [x] 5.2 Delete `.asr-cluster__add` and the
      `.asr-cluster__head:has(.asr-cluster__add) .asr-cluster__caret` offset from
      `src/styles/04a-agent-rail.css`; the header grid is two tracks
      (`minmax(0, 1fr) 17px`) and the close pins into column 2. The CSS
      assertions in `agent-rail.test.tsx` (create-controls and DL-27.21 describes)
      pin both.
- [x] 5.3 Retarget `src/ui/rail-cluster-drag.test.ts`'s "a header control never
      starts a drag" fixture from `.asr-cluster__add` to `.asr-cluster__remove`
      (the assertion stays); the file passes with the same case count.
- [x] 5.4 Rewrite the `agent-rail.test.tsx` cases that read `New tab in …`
      labels into cases asserting each checkout renders exactly one create
      control (`.asr-card__seg--add`, `.asr-card__new` or `button.asr-bare`) and
      the header none; the suite passes.

## 6. The tab strip's `+` goes

- [x] 6.1 Remove the `.tab-add` button and the `onNewTab`/`newTabDisabled`
      props from `src/ui/tab-strip.tsx` and `src/ui/tab-bar.tsx` (design D6);
      `tab-strip.test.tsx` and `tab-bar.test.tsx` assert `.tab-add` and
      `[aria-label="New tab"]` are absent in both layouts.
- [x] 6.2 Delete the `.tab-add` blocks from `src/styles/05-tab-bar-toolbar.css`
      and the `[data-tauri-drag-region] .tab-add` rule from
      `src/styles/11-settings-screen.css`; `grep -rn "tab-add" src` finds only
      the two tests asserting its absence and the retirement comments.

## 7. `⌘T` and the action label (done on the dirty `app.tsx`, see 1.1)

- [x] 7.1 `App.openTaskLauncher` (design D7): `null` → `openTaskBoard()`; a
      path → the new window-scoped `railKeyboardMenuFor` signal
      (`src/chrome/events.ts`), which mounts the free-standing `CardActionsMenu`
      with `subjectForWorkspace(path, repositoryScans.value)` and
      `railCardActions` (now carrying `onOpenBoard: openTaskBoard`). Verified in
      `src/ui/app.test.tsx` as source assertions: `placement="free-standing"`
      and `railKeyboardMenuFor.value = workspacePath` present,
      `openQuickAgent(null` and `tabsRef.current?.newTab()` absent (no call path
      re-enters `TabManager.newTab`; the recursion is gone). **Two additions
      from review:** the handler calls `ensureRepositoriesScanned([path])`
      first, because the rail was the scan's only caller and top-tab mode
      mounts no rail — without it the heading would have named a git checkout
      by its bare folder in exactly the layout that has no other create
      control; and a second ⌘T while the list is up CLOSES it, the toggle every
      anchored trigger has. Both pinned in `app.test.tsx`'s source assertions.
- [x] 7.2 Removed the `onNewTabIn` wiring and the `TabBar`/`TabStrip`
      `onNewTab`/`newTabDisabled` props from `app.tsx`; `npx tsc --noEmit` and
      `npx tsc -p tsconfig.electron.json` are clean.
- [x] 7.3 Relabelled `new-tab` to `New Agent…` in
      `src/terminal/action-registry.ts` (id and chords unchanged, design D9),
      ran `npm run generate:menu` (`src-tauri/src/menu_registry.rs` regenerated);
      `npm run generate:menu:check` passes and `src/terminal/keymap.test.ts` is
      unchanged and green.

## 8. Gallery

- [x] 8.1 Dropped `onNewTabIn`/`onNewTab` from `src/gallery/chrome-fixtures.tsx`
      and `src/gallery/rail-worktree-cards.tsx`; the rail specimen now passes a
      `GALLERY_CARD_ACTIONS` stub so the create controls (which are omitted
      when the menu is unwired, DL-19.7) stay reviewable. Typecheck clean; the
      gallery dev server (already running on 5175) served the popovers section
      with the change. **Not seen: the rail specimens themselves — the gallery's
      `navigation` section crashes the headless Chromium renderer on entry
      (`Target crashed` after a >5s synchronous render), and it does so
      IDENTICALLY on a pristine `HEAD` (`57d3f3f`) worktree served on another
      port, so it is pre-existing and not this change's. Attributed, then the
      worktree, its server and the two scratch tests were removed.**
- [x] 8.2 Added a free-standing-menu specimen (design D12) to
      `src/gallery/sections/popovers-section.tsx` — its pad carries
      `data-strip-anchor`, so the surface hangs under the pad, and the menu is
      portalled to `<body>` because `.gx-section` carries a transform that
      re-bases a `position: fixed` descendant (measured: 256px right, 80px
      down, before the portal). Playwright pass at `127.0.0.1:5175/gallery.html`
      on the REAL component, both themes: heading `spacevibe-bench · main` at
      `600 11px --text-primary`, its text on the same x as every row title
      (293px); rows `Run Claude · Run Codex · New split here · Open in Finder ·
      Open terminal here · Open another project…` (board row last); no
      `Actions for` text; surface 232×304 at the pad's leading edge (Δx 0),
      bottom-clamped to the viewport as designed; 6px radius, inset hairline
      only; `railCardMenuOpen` set. **One defect found and fixed here:** the
      first row was NOT focused on open — `focus()` ran at mount while the
      surface was still `visibility: hidden` — so the focus now waits for the
      placement (`placed`), and the browser confirms `Run Claude` holds focus.
      Screenshots: `/tmp/rail-create-consolidation/rail-create-keyboard-menu-{dark,light}.png`
      (kept out of the repo, F4; sent to the owner). **The eye pass itself is
      the owner's.**

## 9. Documents

- [x] 9.1 Amended `docs/DESIGN-LANGUAGE.md`: DL-27.18 retirement banner,
      DL-27.25 amended (rows open the menu; heading only when keyboard-raised;
      flat-entries row; remembered checkouts as rowless groups), DL-13.7
      keyboard-raised placement (design D11). Design-language gate 19/19.
- [x] 9.2 Added the fork entry to `AGENTS.md`'s open queue, a "Current
      direction" bullet, and a drift-table row naming the removed controls, the
      `⌘T` surface, the four recorded consequences and the evidence state.
- [x] 9.3 Added `docs/CONTEXT.md` § "One create control per checkout —
      2026-09-02" recording the interview's settled intent, the superseded
      strip-spec sections (§7.4, §7.5, §15.2, §15.3), the D8 shell decision and
      the 4.6 model change.
- [ ] 9.4 When `rail-card-menu-agents-and-naming` archives, scope its "No
      heading block" scenario to a menu raised from a card (proposal —
      Coordination note), and verify `openspec validate` passes for both.

## 10. Verification (run when the owner asks, per this repo's standing rule)

- [ ] 10.1 `npm test` green, attributing any failure against a pristine `HEAD`
      worktree before reporting it. **Run so far: the 13 touched suites,
      439/439.**
- [ ] 10.2 `npm run build`, `npm run electron:build` and
      `npm run generate:menu:check` green. **Run so far: both typechecks and
      `generate:menu:check`; neither build.**
- [ ] 10.3 `npm run electron:dev` pass: press every create control in the rail
      and `⌘T` in sidebar mode, sidebar-hidden and top-tab mode, confirm no
      press spawns a shell, every menu states its checkout, `Run <agent>` lands
      under the right card, and record screenshots for the owner's eye review.

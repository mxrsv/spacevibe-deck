## 1. The checkout naming rule

- [x] 1.1 Add `checkoutLabel(group)` and `checkoutBadge(group)` to
      `src/ui/agent-rail-card-model.ts` (design D3) and verify with new unit
      cases in `src/ui/agent-rail-card-naming.test.ts` covering all three badge
      cases: a primary group returns its branch plus the `Primary` role badge, a
      secondary group whose folder differs from its branch returns its folder
      name plus a branch badge, and a secondary group whose folder equals its
      branch (`git worktree add ../fix-login fix-login`) returns `fix-login`
      plus the `Worktree` role badge. **Landed in
      `agent-rail-card-naming.test.ts`, not `agent-rail-card-model.test.ts`:
      the model's tests are already split by concern
      (`agent-rail-card-strip.test.ts` owns the fold), so naming took its own
      file rather than a second responsibility in the strip's.** 10/10.
- [x] 1.2 Rewrite `whereOf` in `src/ui/worktree-card-row.tsx` to drop any
      segment equal to one it already kept (design D4) and verify a primary
      group composes `project · branch` while a secondary composes
      `project · folder · branch`.
- [x] 1.3 Render `checkoutLabel` in the name slot and `checkoutBadge` in the
      trailing slot of `CardHead` and `BareCheckout`
      (`src/ui/worktree-card.tsx`) — a `branch` badge keeps its `GitBranch`
      glyph, a `role` badge is the word alone. Verify in
      `src/ui/worktree-card.test.tsx` that a primary card's head renders the
      branch exactly once and the project name zero times, and that a
      folder-named-after-its-branch worktree renders that word exactly once.
      `worktree-card.test.tsx` 25/25.
- [x] 1.4 Give the role badge its own shape in
      `src/styles/04c-rail-worktree-card.css` and verify by reading the rendered
      badge in the gallery pass of task 5.2 — no new token, no new value.
      **Reversed from design D2 point 2 while implementing, and D2 is amended
      to match:** the plan said move `.asr-act__badge`'s accent mix onto the
      card, but the card badge ALREADY owns a surface for this slot
      (`--tone` 8%, `--text-muted`), a role word and a branch answer the same
      question about the same slot, and an accent pill on every project's
      primary card is a louder change than the one being made — it would also
      fight `.asr-card[data-active] .asr-card__badge`'s green. The role badge
      therefore inherits that surface and differs only structurally: no glyph
      track, and symmetric padding where the 4px/5px asymmetry existed to make
      room for the glyph.

## 2. The actions menu's chrome

- [x] 2.1 Delete the `.asr-act__head` block and its four leaves from
      `src/ui/worktree-card-menus.tsx`, keeping the `role="menu"` `aria-label`
      unchanged. Verified in `src/ui/worktree-card.test.tsx`, not in
      `worktree-card-menus.test.ts` — **that file is pure and has no DOM**;
      the card's suite already mounts jsdom with the Phosphor stub, so the menu
      is asserted where it can actually be rendered, opened through the real
      `+`. Neither `Actions for` nor `Runs in` appears, and the `aria-label` is
      `Actions for spacevibe-bench · wt · feat/strip-actions`.
- [x] 2.2 Suppress the leading `.asr-pop__sep` on the FIRST group only (design
      D2 point 1) and verify the rendered menu's first child is an action row,
      not a separator. Asserted on `firstElementChild`.
- [x] 2.3 Delete `.asr-act__head`, `.asr-act__for`, `.asr-act__scope`,
      `.asr-act__branch` and `.asr-act__badge` from
      `src/styles/04d-rail-card-menus.css` and verify no selector in
      `src/styles/` or `src/` still references them (`grep -rn "asr-act__for\|asr-act__scope\|asr-act__branch\|asr-act__head"`
      returns nothing outside this change's own docs).

## 3. The agent group's third state

- [x] 3.1 Add `agentsResolved: boolean` to `CardActions` and wire it from
      `agentsProbed.value` in `src/ui/app.tsx`'s `railCardActions` (design D1).
      `npx tsc --noEmit` is 0 errors. `onManageAgents` was added alongside it —
      the empty-after-probe row needs somewhere to go, and the quick picker's
      own `onManageAgents` is the precedent it copies.
- [x] 3.2 Extend `actionGroups` to emit the three first-group shapes from
      design D1's table, with the pending row as a non-`<button>` note and the
      empty-after-probe row as a button that opens Settings → Agents. Four pure
      cases in `src/ui/worktree-card-menus.test.ts` (the fourth is the
      DL-19.7 fallback: with no `onManageAgents` wired the absence is still
      STATED, as a note, rather than drawn as a control nothing answers). The
      old "drops an empty group" assertion was **inverted, not deleted** — it
      pinned the defect.
- [x] 3.3 Style `.asr-act__note` in `src/styles/04d-rail-card-menus.css` on the
      existing `.asr-act__foot` treatment (`--text-faint`, `--type-micro`) and
      verify the note row is not reachable by the menu's ArrowDown roving focus
      — the existing `querySelectorAll("button")` walk must not include it.
      Asserted; the note also carries `role="none"` so it is not a menu item.
- [ ] 3.4 **DEFERRED (owner, 2026-08-30: "tạm thời skip qua vấn đề cache").**
      Call `ensureAgentsDetected(probeNames(settings.value.customAgents))`
      when a card's actions menu opens (design D1, the Quick Launch precedent),
      and verify with a test that opening the menu issues one probe call, that a
      second open inside the 30s revalidate window issues none, and that an
      open after a FAILED probe issues a fresh one. **Consequence carried
      knowingly: a boot probe that FAILED is still not retried by anything
      reachable from the rail — the menu now says so instead of hiding it, and
      Settings → Agents' Refresh is the way out.**
- [x] 3.5 Verify the whole path end to end in
      `src/ui/worktree-card.test.tsx`: with `agentsResolved: false` the
      menu shows the note, and a re-render with `agentsResolved: true` plus a
      non-empty `agents` list replaces it with the agent rows without a
      remount.

## 4. The two glyphs

- [x] 4.1 Draw the candidates as a gallery specimen (design D5): four split
      candidates (`SquareHalf`, `SquareHalfBottom`, `Layout`,
      `ColumnsPlusRight`) and four branch candidates (`GitFork`, `ArrowsSplit`,
      `Path`, `GitBranch`) on real menu rows at the real 18px glyph track, in
      `deck-dark` and `deck-light`. Landed as
      `src/gallery/sections/action-glyph-variants.tsx` + `.css`, registered as
      `actions menu glyphs`; each candidate is drawn INSIDE a whole menu so the
      neighbours are the control, plus a 4x zoom strip and a fourth specimen of
      the four glyphs it must not be mistaken for (`GitBranch`,
      `TerminalWindow`, `FolderOpen`, `Plus`, all drawn within ~40px of the
      menu). Captured at 1440x1000 in `deck-dark`; the section adds no console
      error of its own. **`deck-light` was not captured** — the theme selector
      is the gallery's own global control and the owner flips it in place.
- [x] 4.2 **Owner picks one glyph per row from that specimen.** Answered
      2026-08-30: **`SquareHalf`** for `New split here`, **`GitFork`** for
      `Create branch from here`. The `GitFork` cost was stated in the prompt
      and accepted — at 13px it stays close to the card badge's `GitBranch`, so
      that collision is reduced rather than removed.
- [x] 4.3 Apply the two chosen names to `ACTION_GLYPHS` in
      `src/ui/worktree-card-menus.tsx` and verify no glyph in `ACTION_GLYPHS`
      equals the glyph used by the card's branch badge, the card's shell row or
      the card's `+`. `ColumnsPlusRight` and `GitBranch` are no longer imported
      by that module at all; `TerminalWindow` is still shared with the shell
      row **by design** — it is the same app in both places.
- [x] 4.4 Remove the comparison specimen from the gallery registry once the
      winners ship, leaving the file parked in the tree — the repo's own
      convention for a decided comparison. Both the entry and the import are
      gone; `action-glyph-variants.tsx` / `.css` stay unimported beside the
      other parked reviews.

## 5. Rules, docs and evidence

- [x] 5.1 Amend DL-27.25 in `docs/DESIGN-LANGUAGE.md` so the head's naming rule
      reads as design D3 states it, and add the matching fork entry to
      `AGENTS.md`'s open queue with its one-line reason (R2 + the fork rule).
      Both done; the amendment also records the menu's lost heading and the
      agent group's third state, so one rule covers the whole change.
- [ ] 5.2 **PARTIAL.** The MENU is measured — the new gallery specimen renders
      it on the real `.asr-pop--actions` surface with no heading and an action
      row as its first child, in the browser. **The real rail CARD was not seen
      in a browser:** the only gallery section that mounts it (`navigation`) is
      heavy enough to crash the renderer tab under Playwright, twice, before
      and independently of this change — its own console shows pre-existing
      duplicate-key errors from `agent-rail-variants.tsx` and
      `chrome-fixtures.tsx` — and the default section draws no rail at all
      (`.asr-card` count 0). Fixing that section's weight is another task's
      work (W3). The head's naming is pinned by 30 assertions in
      `worktree-card.test.tsx` + 68 in `agent-rail.test.tsx` instead, and the
      pixels are owed to 5.4.
- [x] 5.3 Run the repo's gates and paste the output. `npx tsc --noEmit` 0
      errors; `npx tsc -p tsconfig.electron.json` 0 errors; `npm run build`
      clean (14.46s); `npm test` **4217 passed / 3 failed / 5 skipped**.
      **All three failures are pre-existing and attributed:**
      `design-language.test.ts` flags `.asr-pop: border-radius: 6px;`, a literal
      in `src/styles/04d-rail-card-menus.css` — a file `git ls-files` does not
      know at all, so it is 2026-08-27's untracked work, which AGENTS.md records
      as having run no gates; `icon-system.test.ts` flags the `×` character in
      five files, every one of them from that same change and none of them
      touched here; `gallery-entry.test.ts` is the `Woven Flag` assertion
      AGENTS.md already names as another session's. Prettier is clean over every
      file this change touches (two needed `--write`); oxlint reports only
      pre-existing `max-lines` / `react-perf` warnings. Re-run after the glyph
      swap (4.3/4.4): identical — `tsc` 0, `npm test` 4217/3/5, build clean.
- [ ] 5.4 **Owner eye review on a running `npm run electron:dev`** — the head's
      new word, the menu with no header, the agent rows present, and the two
      new glyphs. Blocking for any "done" claim; the surface underneath this
      change has never had a host pass.
- [ ] 5.5 Close the change out per D9, once 4.2/5.4 land: add the narrative
      section to `docs/CONTEXT.md` and the row to `AGENTS.md`'s "Chưa khớp thực
      tế" table stating what is verified and what is still owed. Verify with
      `bash ~/.claude/scripts/docs-anchors.sh` — it answered with 6 issues on
      2026-08-30, **all pre-existing and none in `docs/DESIGN-LANGUAGE.md`**
      (three stale line ranges in `docs/ARCHITECTURE.md`, one in
      `docs/CONTEXT.md`, one missing README asset, one missing DL heading
      anchor), so that count is the baseline this task must not raise.

## 6. Code review (2026-08-30)

A review over this change's files returned 15 findings. Three were introduced
or made reachable by this change and are fixed; the rest belong to the
2026-08-27 rail-card work and are recorded here rather than absorbed (W3 — the
owner decides whether to scale that in).

- [x] 6.1 **Mine, fixed:** the `232px …` comment above `.asr-pop--actions` was
      duplicated verbatim — my edit re-included the paragraph its anchor had
      left in place. One copy now.
- [x] 6.2 **Mine, fixed:** `useSurfacePlacement` clamped `top` once per anchor
      and never re-measured, so a menu that GROWS after it opens keeps a
      placement computed for its old height. This change created that case:
      the note becomes N agent rows when discovery lands, and near the bottom
      of the window the new rows fell past `innerHeight` where `.asr-pop`'s
      `overflow-y` had not engaged yet, so they were unreachable. A
      `ResizeObserver` re-runs the measurement, guarded on
      `typeof ResizeObserver === "undefined"` exactly as `feature-toolbar.tsx`
      and `file-tree-view.tsx` guard theirs. `SegmentMenu` gets the same fix
      free, for panes joining or leaving a raised group.
- [x] 6.3 **In scope, fixed:** the project header's `+` announced
      `New tab in <project> · <project>` — the SAME duplication the owner
      reported, one tier up, in a control this change had not touched.
      `headerDestination` asks `checkoutLabel` for the checkout's word and
      drops it when it repeats the project, so the header and the card can
      never disagree. It also closes the review's second half of that finding:
      an unscanned project's synthetic worktree has `path` and `branch` of
      `""`, and `workspaceLabel("")` is `""` rather than `undefined`, so the
      old `??` never fired and the label read `New tab in myfolder · ` with a
      dangling separator. A new case pins the `· checkout` half on a fixture
      where project and branch differ.
- [x] 6.4 **2026-08-27 debt, cleared on the owner's go-ahead (2026-08-31).**
      All twelve fixed; the three previously-red gates are green for the first
      time in this session.
      1. `.asr-pop`'s bare `6px` and (2) the missing `--asr-card-radius`
         restatement were ONE bug: restating the variable makes the surface's
         radius `var(--asr-card-radius)` and gives `.asr-card__new` inside a
         popover its corners back. Nothing moves visually — the variable is
         6px. `design-language.test.ts` 19/19.
      3. `useStripMetrics` now reconstructs the `calc(100% - 22px)` budget from
         boxes CSSOM actually resolves (`parent.clientWidth` less its padding,
         less the strip's `margin-left`). **Verified in Chrome first:**
         `getComputedStyle().maxWidth` returns the literal string
         `"calc(100% - 22px)"` → `parseFloat` → `NaN`, and the replacement
         formula measured 260 − 9 − 9 − 22 = 220, equal to the real
         `offsetWidth` of an overflowing strip. `offsetWidth` itself cannot be
         used: the strip is `width: fit-content`, so it reports how wide the
         segments ARE, never how wide they may be.
      4. `useStageOverlayFlag` delays its release by 260ms, so a pointer
         sweeping a three-segment strip hides the browser's native view once
         instead of three times. **Not fixed, and named as the owner's call:**
         a hover still blanks the page while the menu is up. That is correct
         for a DOM surface over a native layer — the alternative is an
         invisible menu — but "pass the pointer over the rail and the page
         blanks" is an interaction question. Its fix is raising the segment
         menu on CLICK while a browser surface holds the stage, which changes
         DL-13.7's hover contract.
      5. `buildCardEntries` allocates against the labels actually EMITTED
         (a `Set`), not against a count of matching base labels, so a
         generated ordinal can no longer land on a name the user typed. Three
         new cases, including first-come ordering.
      6. `useDismiss` reads Escape at document CAPTURE with
         `preventDefault` + `stopPropagation` — `Modal`'s own three lines,
         for its own reason.
      7. `splitInWorkspace` matches by CONTAINMENT, exact match preferred, so
         a tab at `/repo/wt/packages/web` splits on the card for `/repo/wt`
         instead of spawning a second tab. New file
         `tab-manager.split-workspace.test.ts`, 5/5 — including the
         `/repo/wt-old` sibling guard that proves the test is `${target}/`
         and not a bare `startsWith`.
      8. `RailWorktreeGroup` gained `repositoryPath`, and `Create branch from
         here` passes it. `Branch off <branch>` is unchanged — that half was
         always right, and it is what "from here" means.
         **Corrected on a second review pass (2026-08-31):** the first fix
         resolved it in `buildAgentRail` by searching `group.worktrees` for the
         `primary` entry, but `filterRailToWorkspaceHistory` runs FIRST and
         drops every checkout with no open tab that Deck's workspace history
         does not know — the primary one included, for anyone who works only
         inside a linked worktree. The search then fell through to the first
         survivor and handed back that worktree: the exact value this item was
         opened to stop passing. `repositoryPath` is resolved in
         `repository-model.ts` now, off the unfiltered scan's first non-bare
         entry — the same source `RepositoryGroup.name` already uses — so
         filtering cannot reach it. Pinned by a case in
         `agent-rail-model.test.ts` that fails with `/w/trio-a` against the
         old code.
      9. The Finder/terminal rows are gated on `externalAppsScanned`, closing
         the same third-state hole this change closed for agents.
      10. `CardActionsMenu` restores focus to whatever held it, guarded on
          `isConnected` — read at mount rather than from `props.trigger`,
          which is null on the right-click path.
      11. `SegmentMenu`'s label pluralizes on the count. The single-pane case
          is the COMMON one, so "1 Claude agents" was the usual reading.
      12. The agent detail line treats a stored `""` as absent (the
          `runtime-catalog.ts` guard) and **no longer prints
          `agentModels[id][0]`** — that is the user's list of reachable
          models, not a default, so calling its first entry "the default
          model" was a promise the row cannot keep.
- [x] 6.5 The two gates that were red for reasons OUTSIDE those twelve:
      `icon-system.test.ts` flagged the `×` in five files. Three were prose in
      comments and are reworded (the `ad03f16` precedent). The other two RENDER
      it — `×2` on a merged strip segment, which DL-27.25 approved as how a
      closed card says "two agents of one kind" — so they take an exemption
      with its reason written in, exactly as `terminal/search-bar.ts` has for
      spelling the Enter key with the retired inject glyph. The close control
      on those cards is still Phosphor's `X` through `DeckIcon`, asserted
      directly in `worktree-card.test.tsx`.
      `gallery-entry.test.ts` asserted `chrome-section.tsx` still contains
      `Woven Flag`. That assertion outlived its own premise: the sidebar banner
      was REMOVED IN FULL on 2026-08-25 (AGENTS.md's fork queue: removal, not
      retirement), so its specimen went with it and there is no winning
      position left to keep. Inverted to `not.toContain` — the losers' half
      still holds — and the same block gained the 2026-08-30 glyph review's
      own three assertions.
- [x] 6.6 Gates after the debt work: `npx tsc --noEmit` 0 · `npx tsc -p
      tsconfig.electron.json` 0 · `npm run build` clean · `generate:menu:check`
      clean · **`npm test` 4295 passed / 0 failed / 5 skipped (322 files)** ·
      Prettier clean over every touched file. One intermediate run showed two
      failures (`open-board.views`, `tab-manager.launch-task`); both passed
      38/38 in isolation and green on the re-run, so they are full-suite
      timing under load, not defects.

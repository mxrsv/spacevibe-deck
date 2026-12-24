# Diff column: a Monaco diff beside the Explorer (lane A, slice 2)

Record: **Approved 2026-10-10** (owner: "tôi approve với plan này" — every item below as
recommended; D11 is settled by eye at Task 0, which renders (a) and (b)). This plan is the
implementing agents' authorization (Operating contract).
Parallel run (owner, 2026-10-10): Sonnet implementing agents. Tasks 0, 1 and 2 run at once,
each in its own worktree under `../../spacevibe-deck-worktrees/`: `diff-column`
(`feat/diff-column`, Task 1, the integration branch), `diff-column-specimens` (Task 0) and
`diff-column-models` (Task 2, without `diff-layout.ts` until D11 is picked). The two side
branches merge into `feat/diff-column` and their worktrees are removed the same day. Tasks 3,
4 and 5 run in order in `diff-column` after Task 0's pick. Parallel agents leave this file to
the coordinator: each writes its handoff to `/tmp/diff-column/handoff-task<N>.md`.
Spec: [Explorer and Changes](../specs/2026-10-10-explorer-and-changes.md) — DIFF1–DIFF5;
decisions 2 and 4; open decisions 3 (diff line colours) and 4 (a second docked column);
Forks and constraints; Delivery slices row 2.
Base revision: `main` `8c1d83cd` (v2.9.0, landing fixes, and `feat(explorer): open documents
beside the file list`, which landed during drafting and is not yet on `origin/main`).
Host: Electron only. One new channel, `git_head_file`, with no `#[tauri::command]`
counterpart. The column is reachable only from the Changes list, which the frozen Tauri host
and the browser preview never show (`git-changes-host.ts` `available`, `explorer-tab.tsx:34,100`),
so Tauri degrades through that flag and gets no second implementation. The column's renderer
code ships in both bundles and mounts on Electron only.
Prior work: [slice 1 plan](2026-10-10-changes-list.md) — C2 (bounds), C7 (subfolder roots), C8
(the row press this slice replaces), hard stop 6 (git verbs);
[2026-09-24 Changes panel](2026-09-24-changes-panel.md) task 2 ("Monaco's diff editor or a
light custom view": Monaco, below).
Not in this plan: a line comment sent to an agent (spec Out of scope); a global chord that opens
the column (D5); a resizable column or a width setting (D2); a telemetry `surfaces` counter for
the column (it changes the backend contract); slice 1's flagged subfolder chip (contradiction
5); anything on Tauri.

## Problem

Slice 1 lists what the checkout changed, but pressing a file opens its working copy, so the
owner still cannot see _what_ changed. DIFF1–DIFF5 ask for that file's diff against `HEAD` in
a column left of the Explorer, refreshed with the list, without hiding the agent being checked.

## Facts (code read at `b9ef2e16`, re-checked at `8c1d83cd`)

### What exists

- **Monaco's diff editor is already in the bundle.** `loadMonaco()` imports
  `monaco-editor/editor/editor.api` lazily (`editor-host.ts:216-267`), whose
  `createDiffEditor` is `standaloneEditor.js:87,420`; `standaloneCodeEditor.js:27` imports
  `DiffEditorWidget` statically, so the diff adds no chunk and no dependency
  (`monaco-editor` 0.56.0). Diffs compute in the editor worker `loadMonaco` already configures
  (`editor-host.ts:225-228`). Tokenizers are the enumerated set (`editor-host.ts:47-89,231-259`),
  chosen per path by `languageForPath` (`:98-112`). The theme is `monacoThemeFor`, built from
  the live theme (`:144-203`), applied by `applyMonacoTheme` (`:270-276`).
- **Diff options in 0.56** (`node_modules/monaco-editor/esm/vs/editor/editor.api.d.ts:4003-4117`):
  `useInlineViewWhenSpaceIsLimited` + `renderSideBySideInlineBreakpoint` (900px default),
  `hideUnchangedRegions` (folds long unchanged runs), `maxComputationTime` (5 s),
  `originalEditable` (false); `goToDiff('next' | 'previous')` (`:6506`). Four defaults
  conflict with this repo: `renderMarginRevertIcon` defaults to **true** (a revert affordance,
  CHG5); `renderGutterMenu` draws gutter items with a 0.7 s opacity transition
  (`diffEditor/style.css:341`, DL-1.2's 300ms); `ignoreTrimWhitespace` defaults to **true**, so
  a whitespace-only change shows no highlight while the header's numstat counts it; the
  unchanged-region band has a blurred `box-shadow` coloured by
  `diffEditor.unchangedRegionShadow` (`style.css:84`, DL-1.3).
- **The file editor owns the one editor slot.** `FileEditor` mounts Monaco imperatively and
  registers `setEditorFocus` / `setEditorEdit` (`file-editor.tsx:93-201`, `:143`, `:158-178`).
  Select All, Undo and Redo reach a surface only through that slot
  (`stage-surface-strip.ts:84`) and otherwise fall back to `document.execCommand`, which
  Monaco's EditContext never hears (`tab-manager.ts:2574-2579`, `surface-strip.ts:26-35`);
  copy is a DOM event Monaco answers. Tests mock `loadMonaco`
  (`file-editor.test.tsx:58-63`).
- **Nothing reads the `HEAD` side.** `read_file` reads the working tree:
  `assertInsideRoot`, `stat` before reading, then `readFileContent`
  (`electron/fs/read.ts:254`), which refuses binary, opens read-only above 2 MiB and refuses
  above 16 MiB (`file-content.ts:13,25,161-200`), normalizing CRLF (`:94`). `stat_files` is a
  batch of up to 512 (`read.ts:30`, `file-client.ts:61,88`).
- **The git runner** (`changes.ts:97-146`) spawns with `--no-optional-locks`, `-C root`,
  `LC_ALL=C`, `GIT_TERMINAL_PROMPT=0`, the inherited `GIT_*` local variables removed, 10 s and
  16 MiB, in `encoding: "utf8"` — a blob read needs bytes for `looksBinary` and strict UTF-8,
  so it needs a buffer mode. It is module-private. The allowed verbs are listed in
  `changes.ts:9-12` and in [file-surface.md](../internals/file-surface.md#changes-list):
  `rev-parse`, `status`, `diff`, `hash-object` without `-w`.
- **Entries.** `renamed` comes only from porcelain v2 `2` records, i.e. renames git records in
  the index (`changes.ts:217-230`); an unstaged `mv` is `deleted` + `untracked`. A rename's
  `oldPath` is `null` when it lies outside the root (`:417`, C7). `initial` marks an unborn
  branch (`:205-207`). `binary` comes from numstat or `looksBinary` (`:261,308`).
- **IPC.** `gitChanges` / `gitChangesWatch` with their Electron-only comment
  (`channels.ts:183-192`), handled in `register-changes.ts:46-53`, pinned flat `{ root }` in
  `electron-ipc-contract.test.ts:234-260`. The preload allowlist derives from
  `INVOKABLE_CHANNELS` (`preload.ts:11,30`) and `registerChanges()` is already called
  (`main.ts:428`): a new channel edits neither file.
- **The list.** `ChangesList` rows: a deleted row is not pressable (`changes-list.tsx:92`),
  `aria-selected` is always false (`:98`), Enter/Space press (`:161-168`); `DiffCounts`
  (`:46-53`). A press calls `openFile(…, false)` (`explorer-tab.tsx:112-123`), which since
  `8c1d83cd` shows the file in the dock's document panel, not on the stage. `ExplorerTab` hides
  the list when its view changes or it unmounts (`:60-66`). `changes-model.ts` has
  `absolutePath` (`:40-44`), `STATUS_MARK`/`STATUS_WORD` (`:13-27`).
- **Documents now live in the dock** (`8c1d83cd`, landed during drafting). An open document
  splits the dock's width into the list and a `FilePanel` (`explorer-tab.tsx:83-137`,
  `file-panel.tsx`, `.explorer-tab--document` `grid-template-columns: 2fr 3fr`). The rule's
  comment reads "opening a file never changes the terminal's bounds" (`14-dock.css:663-664`).
  The stage now holds only the terminal grid, the browser and the board, so decision 4's
  rejected "covering the stage like a file tab" no longer describes Deck.
- **The controller drops an unchanged reply** (`changes-controller.ts:70-82`): re-editing a line
  that keeps `+1 −1` publishes nothing. `setShown(null)` publishes the empty state
  (`:147-154`), so once the list is hidden nothing refreshes and the snapshot is gone.
- **Layout.** `App` sets `--dock-w` on `.stage` (`app.tsx:2419-2436`, the inset held on the
  mount, not the setting) and mounts `DockPanel` (`:2589-2615`). Six rules inset the stage by
  it: `14-dock.css:49` (`.stage__tabs`, the grid), `06-stage-panes.css:134` (migration
  banner), `:197` (`.stage__strip`), `:253` (`.stage__surface`), `20-mission-control.css:433`
  (`.mc`), `src/launcher/agent-launch-page.css:23`. Each pane refits through its own
  `ResizeObserver`, debounced 90 ms, then `fit()` and the PTY resize (`pane.ts:374-386`); the
  browser panel's native view follows its rectangle the same way (`browser-panel.tsx:85`).
  **So a CSS inset narrows the grid and resizes PTYs with no change to a layout, tab or PTY
  module** — this settles open decision 4: §19 pattern, not a fork.
- **Sizes.** The window opens at 1100×720 with no `minWidth` (`main.ts:201-203`); the sidebar
  defaults to 275px (`settings-schema.ts:256`), the dock to 420px within 360–720
  (`:276,296-297`). At defaults the space left of the Explorer is 1100 − 275 − 420 = **405px**.
  opencode's TUI never repaints after its PTY drops to 20 columns or fewer (owner's notes,
  2026-09).
- **Keys.** ⌘⇧D is `split-column` (`default-keymaps.ts:88`), ⌘⇧[ / ⌘⇧] switch tabs
  (`:139-140`); Ctrl+N / Ctrl+P are readline history in a terminal.
- **Budgets.** `file-surface-controller.ts` 768/800; `app.tsx` 2,740 (already past the cap;
  this slice adds about 20 lines); `14-dock.css` 755 (no room: new CSS goes in its own file);
  `06-stage-panes.css` 814 (past the cap: in-place edits only); `changes-list.tsx` 223, `explorer-tab.tsx` 139,
  `changes-controller.ts` 214, `changes.ts` 468, `editor-host.ts` 276, `git-changes-host.ts` 68.
- **Design language.** DL-3.2 (`DESIGN-LANGUAGE.md:108`, invariant) lets green and red mean
  added and removed for counts only. DL-1.2 (`:38`) and DL-1.3 (`:53`) bind the column's
  motion and depth; `editor-host.ts:198-200` already applies DL-1.3 to Monaco. §19 (`:713`),
  DL-19.9 (`:760`) and DL-19.10 (`:778`) are patterns; DL-20.1 (`:202`) and DL-21.1 (`:233`)
  are invariants that DL-19.10 already reconciles for a 22px row.
- **Release notes.** Every `feat` / `fix` / `perf` commit needs a `Release-Note:` trailer or the
  release generator fails (`scripts/generate-release-notes.mjs:12,25-40,236`); slice 1's
  handoff (b) tripped it.
- **Peers.** Six worktrees (five linked) against AGENTS.md's cap of three. `8c1d83cd` is the
  former `feat/file-sidebar-panel` worktree's work; it is on local `main` but not on
  `origin/main` (one commit ahead at drafting). `fix/comprehensive-review-remediation` holds
  uncommitted `electron/main.ts` and `electron/preload.ts` edits. The primary checkout holds another session's uncommitted
  `src/gallery/section-registry.ts`, `src/main.tsx`, `src/styles/02-shell.css` and untracked
  `src/gallery/sections/dev-servers-*`.

### What this plan adds

One channel (`git_head_file`) in a new `electron/git/head-file.ts`; a read counter on the
Changes controller; pure modules for the selection, the column's width and the two sides; a
diff editor and the column component; diff colours in `monacoThemeFor`; one combined inset
variable; one mount in `App`; one stylesheet. No dependency, setting, action id or chord.

## Contradictions found (recorded, not resolved)

1. **Spec row 1 is stale.** It reads "Built, draft PR open; not Done until the owner has merged
   it"; `main` holds `425c05e7` and `e9e569c5`, tagged `v2.9.0`. The slice 1 plan's Task 5
   boxes and handoff still say "merge per C12 after lane B". Its macOS walks 2, 3 and 5 have no
   record of having run.
2. **Spec row 3 is stale.** It reads "Approved, runs in the cloud"; `ad1b94b9`..`d1a7eb4f` are
   on `main` in `v2.9.0`. Its ⌘+click walks 4 and 6 are still owed on macOS.
3. **DIFF4's renamed case appears only after `git add`/`git mv`** (fact "Entries"); an agent's
   plain `mv` shows a deleted and an untracked entry, each with its own one-sided diff.
4. **Decision 4 at the default window.** "Narrowing the terminal grid" leaves the grid almost
   nothing at Deck's default size (405px free before any column); the spec does not say what
   happens there. D2 proposes an answer.
5. **Slice 1's flagged item (a) is still in the code**: a workspace below its repository's top
   level gets the Changes chip disabled as "Not a git repository" (`explorer-tab.tsx:55-56`),
   so the column is unreachable there although `readChanges` and the `HEAD:./` read below
   handle it. Not this slice's scope.
6. **`8c1d83cd` landed on `main` while this plan was drafted and pulls the other way from
   decision 4.** Documents now share the dock's width and "never change the terminal's
   bounds"; decision 4 and DIFF1 narrow the grid for the diff. The alternative decision 4
   turned down (covering the stage like a file tab) no longer exists. D11 asks which placement
   the diff takes.
7. **Slices 1 and 3 kept `app.tsx` out of scope; under D11 (a) this slice cannot.** The column
   must change the stage's inset, which `App` owns (`app.tsx:2434-2436`). Hard stop 2 bounds
   the edit.

## Approve with this plan (one batch)

Each item has one recommendation; tick or override once. D11 settles the placement first: D2,
D3 and Task 4's inset work assume D11 (a).

- [ ] **D1. Diff line colour** (spec open decision 3; DL-3.2 is an invariant, so this is a fork
      and the tick is the answer). (a) Added lines and words on a low `--green` wash, removed
      on a low `--red` wash, set in `monacoThemeFor` from the live theme's `green` / `red`
      (about 12% alpha for lines, 25% for words, full colour in the gutter and overview ruler),
      with the DL-3.2 text below. (b) One neutral `--tone` wash for both, told apart only by
      Monaco's `+` / `−` gutter marks — the failure C9 had with neutral counts. (c) Monaco's
      stock diff colours — fixed hex that ignores the theme (DL-2.1, DL-2.2).
      **Recommended (a):** it matches the counts the owner chose and every surveyed tool; Task
      0 shows (a) and (b) in deck-dark and deck-light.
- [ ] **D2. Placement, width and narrow windows** (DIFF1; decision 4; open decision 4).
      (a) Docked directly left of the Explorer at half the space left of the dock, at most
      960px, while that half is at least 400px, so the grid always keeps the other half (at
      the default 13px font, two side-by-side panes keep about 25 columns, above opencode's
      20-column wedge). Below that the column lies over
      the Explorer, under the dock's tab row, and the grid keeps its width; at the default
      window this is the form users see. It appears and leaves without motion (each change
      resizes every pane's PTY once; a slide would only delay it), keeps its width while moving
      between files, and has no drag and no setting. (b) Always docked at 400px or more — at the
      default window the grid gets about 5px and the agent being checked disappears, the outcome
      decision 4 turned down. (c) (a) plus a draggable seam persisted as a new setting (reusing
      `resolvePanelDrag`) — a settings key and a gesture for a transient column.
      **Recommended (a):** decision 4's reason (the agent stays visible) holds at every window
      size, from one pure function and no setting.
- [ ] **D3. Unified or side by side** (DIFF2). (a) Monaco's own switch at its 900px default
      (VS Code's figure in the spec's Evidence). Side by side then needs at least 1,800px left
      of the dock, so it shows on an external display, never on a laptop screen. Added,
      untracked and deleted files are always unified. (b) A 640px breakpoint: two ~300px code
      sides, reached on a 1728px laptop with the sidebar hidden. (c) Always unified — fails
      DIFF2's wide case.
      **Recommended (a):** the evidence-backed default and no constant; Task 0 shows (a) and
      (b) at 1728px.
- [ ] **D4. Opening, focus and closing** (DIFF1; DIFF5's lifecycle). (a) Pressing a row (click,
      Enter, Space) opens the column on that file, or swaps it, and moves focus into the diff.
      Esc (only while focus is inside the column) or × closes it and returns focus to the row
      it came from. The column closes for good when the list stops being shown — Files, another
      dock tab, the dock closed, or the Explorer re-rooted on another tab's workspace — because
      `setShown(null)` empties the state and nothing would refresh the diff after. A hidden
      window keeps it open, unrefreshed, and it reads once on return like the list. The open
      row carries DL-21.1's wash at `--radius-tab` and `aria-selected`; deleted rows become
      pressable. The press stops opening the file in the dock's document panel (C8); an Open
      file icon in the header does that, absent for a deleted file. *Amended 2026-10-11 (review
      S1-A/S1-C):* while the column is folded, any document activating in the dock (Open file,
      ⌘+click, the Open files list) closes the column first; the press's focus request is
      answered once, after the column is placed. (b) Focus stays in the list and ↑/↓ moves the open
      diff — then Esc in the list cannot close it (DIFF1 scopes Esc to the column). (c) Keep the
      press opening the file and add a diff icon per row — two targets in a 22px row.
      **Recommended (a).**
- [ ] **D5. Keys** (DIFF3). (a) Only while focus is inside the column, unmodified: `n` / `p`
      next / previous change (`goToDiff`), `]` / `[` next / previous file; ‹ › icons beside the
      header's `2/5` do the same by pointer, the key in their tooltip; no global chord. A key
      pressed there reaches no terminal and no Deck chord, because focus is in a read-only
      Monaco. (b) ⌥↓ / ⌥↑ for changes and ⌥⇧↓ / ⌥⇧↑ for files, same scope — harder to press,
      no gain. (c) Global chords — new action ids in the menu registry (R3, `generate:menu`),
      each cleared against Deck's keymap and readline; ⌘⇧D, the diff chord in Claude's desktop
      app and Conductor, is `split-column` here.
      **Recommended (a);** a global chord can follow as its own change.
- [ ] **D6. DIFF4 representations and the size limit.**
  - Limit: a side over `MAX_EDITABLE_BYTES` (2 MiB, `file-content.ts:13`; C2's untracked
    bound) is not diffed. Main checks the `HEAD` side with `cat-file -s` before reading it; the
    renderer checks the working side with `stat_files` before `read_file`. Rejected: 16 MiB
    (`MAX_READABLE_BYTES`) — two such models in a glance column, past Monaco's 5 s budget.
  - Binary (`entry.binary`): no read; the body says "Binary file".
  - Over the limit: the body says "Too large to diff" with the size; Open file stays (the
    editor opens up to 16 MiB read-only).
  - Deleted: the `HEAD` side against an empty side, unified, every line removed.
  - Added, untracked, or any entry of an unborn branch: the working side against an empty side,
    unified, every line added; no `HEAD` read.
  - Renamed: `HEAD` at `oldPath` against the working file at `path`; the header shows
    `old → new`, directories in the tooltip. `oldPath: null` (outside the root) is shown as
    added, with "Renamed from outside this folder" in the tooltip.
  - Failed read (either side, a refused read, a git failure, a submodule entry): the column's
    own DL-19.5 status line in `--red` with the reason; empty body; header and keys stay.

  **Recommended as listed:** one diff path (an empty side for one-sided cases), one short line
  per case.

- [ ] **D7. Refresh** (DIFF5). (a) The controller gains a read counter, a signal separate from
      `state` that rises after every completed read of the shown root, changed or not. The
      open diff re-reads both sides on each rise (at most one a second by the scheduler; one
      read in flight, the newest wins), swaps a model only when its text changed, and keeps
      scroll and cursor. A fresh `changes` snapshot of the same root without the path replaces
      the body with a faint status line, "No longer changed"; the column stays, and ‹ › still
      move. The path coming back restores the diff. A failure reply (the list keeps its last
      snapshot) and the empty state never count as "no longer changed". (b) Re-read only when
      the entry's counts or status change — misses a same-count edit. (c) The column watches
      the file itself — a second scheduler beside C4.
      **Recommended (a).**
- [ ] **D8. IPC shape** (R6). (a) One channel, `git_head_file` `{ root, path }`. `path` is
      root-relative with `/`, as `ChangeEntry.path` and `oldPath` carry it. Main refuses an
      absolute path, a `..` segment, a NUL or a path over `MAX_PATH_BYTES` (the lexical rule
      `changes.ts:407-413` applies to deleted entries), resolves `root` with `resolveRoot`, then
      runs `cat-file -s` and `cat-file blob` on `HEAD:./<path>`. The path is relative to the
      root, so a subfolder workspace needs no prefix, and a tree lookup never follows a symlink
      out. The bytes pass through `readFileContent`, so binary, encoding and CRLF match the
      working side. Reply: `ok` (content, eol, encoding, bytes, mixedEol) | `too-large` (bytes)
      | `refused` (reason) | `absent` (not in `HEAD`) | the five `ChangesFailure` kinds. It
      never rejects. The working side stays `read_file`: the working tree, not the index, per
      decision 2. Pinned in the contract test. (b) `git_diff_sides { root, path, oldPath }`
      returning both sides — one round trip, but a second copy of `read_file`'s guard and
      verdicts and a three-key contract. (c) An optional key on `git_changes` — overloads a
      pinned contract.
      **Recommended (a).**
- [ ] **D9. Where it runs.** (a) A local worktree on macOS:
      `git worktree add ../../spacevibe-deck-worktrees/diff-column -b feat/diff-column main`,
      `npm install`, a Sonnet implementing agent; this file stays in the primary checkout and is
      updated by absolute path. It needs a same-day exception to the worktree cap
      (`release-2.9.0` is detached at `7dd1e9e3`; `landing-demo-loop` sits at `b9ef2e16`). It
      runs the macOS walks slices 1 and 3 left owed: watch-driven refresh, a real minimize,
      native window sizes. (b) A Claude Code cloud session like slices 1 and 3: the owner first
      commits this plan with `git add -f`; Linux under Xvfb leaves walks 5, 11 and the real
      window sizes owed on macOS before merge. (c) The primary checkout on `main` — Task 0
      registers a section in `section-registry.ts`, which holds another session's uncommitted
      rows, and the policy suites read the working tree.
      **Recommended (a).**
- [ ] **D10. Merge and push.** (a) After green gates and the E2E gate: rebase on `main`,
      fast-forward local `main`, push `origin main` from the worktree when
      `git log origin/main..main` shows only this slice's commits, then `git worktree remove`,
      delete the branch, and write the `CHANGELOG.md` Unreleased entry on `main`. No tag,
      release or version bump. At drafting that range already holds `8c1d83cd` (the document
      panel), which a push would publish too. (b) Fast-forward local `main` only; the owner
      pushes. (c) Push the branch and open a PR; the owner merges.
      **Recommended (a):** the owner is holding the next release for this slice; a commit in
      `origin/main..main` that is not this slice's (including `8c1d83cd` if it is still
      unpushed) is a hard stop unless the owner names it in the tick.
- [ ] **D11. Where the diff sits, now that documents live in the dock** (contradiction 6;
      DIFF1, DIFF2, decision 4; answer this first). (a) Keep DIFF1 and decision 4: a column
      left of the dock per D2, narrowing the grid; the dock keeps its list and any open
      document. (b) The diff takes the dock's document slot (`FilePanel`'s 3fr) while it is
      open, and the document returns when it closes: no grid change, no PTY resize, no
      `app.tsx` or inset edit, no fold. But the diff gets 216–432px of a 360–720px dock, so it
      is always unified, and DIFF1's "the grid shrinks", DIFF2's wide case and decision 4 are
      rewritten. (c) (b) plus widening the dock while a diff is open — it overrides the dock's
      width setting and resizes the grid anyway.
      **Recommended (a):** DIFF1 and decision 4 are approved requirements, and only (a) leaves
      room to read code. Task 0 renders (b) beside it so the owner chooses by eye; under (b),
      D2, D3 (it becomes (c)), Task 4's inset items and hard stop 2's `app.tsx` clause drop
      out.
- [ ] **D12. Select All inside the diff** (fact "The file editor owns the one editor slot").
      (a) Accept it: ⌘A does nothing inside the diff, ⌘C copies a selection, and undo and redo
      are moot read-only; the limit is written in `file-surface.md`. (b) Make
      `stage-surface-strip.ts`'s `runEditCommand` ask the column first — a file on the
      TabManager seam. (c) A second slot on the controller — hard stop 4.
      **Recommended (a).**
- [ ] **D13. ⌘W with focus in the column** (close coordination: a fork). `close-pane` goes to
      a surface only when `hasFocus` says one holds focus (`tab-manager.ts:185,2592`), and
      `hasFocus` counts a focused document, the browser or the board
      (`stage-surface-strip.ts:68-69`). With focus in the column, ⌘W therefore reaches
      `closePane()` and asks to close the agent's pane or tab (`close-coordinator.ts:78-97`).
      The Explorer list behaves the same today, but D4 (a) puts focus in the column on every
      open, which makes ⌘W the natural "dismiss" reflex. (a) The column claims ⌘W while focus
      is inside it: one branch each in `stage-surface-strip.ts`'s `hasFocus` and `close()`,
      tested in `stage-surface-strip.test.ts`. The tick authorizes exactly those two branches
      as the one exception to hard stop 2. (b) Accept it, document it, and rely on the
      confirmation dialog. (c) Move focus into the column only on Enter, not on click — this
      narrows the case without closing it.
      **Recommended (a):** a reflex keystroke must not offer to close the agent under review.

### DL text to approve

Present tense, no dates (`DESIGN-LANGUAGE.md:24-27`). Task 0's pick may adjust the numbers
before the owner approves the text.

With D1 (a), DL-3.2's counts sentence becomes:

> A diff is the one place green and red mean added and removed. Its counts print `+N` in
> `--green` and `−M` in `--red`, a zero side in the count's neutral ink
> ([`DiffCounts`](../src/files/ui/changes-list.tsx)); in the diff column an added line or word
> sits on a low `--green` wash and a removed one on a low `--red` wash, taken from the live
> theme ([`monacoThemeFor`](../src/files/editor-host.ts)), so syntax colour stays legible on
> top.

Append to DL-19.9:

> The row whose diff is open carries DL-21.1's wash at `--radius-tab` and is `aria-selected`;
> a deleted row is pressable, since its diff is the old side.

Add after DL-19.10:

> - **DL-19.11** The diff column is the Changes list's transient second docked column. It
>   stands directly left of the Explorer and follows DL-19.1 and DL-19.2: the grid's right inset
>   is the dock plus the column, with one `--hair` seam on its inner edge. Its header is
>   `--frame-h` tall like DL-19.3 and names the file, its status mark and its counts, then
>   `2/5`, ‹ ›, Open file and ×, icon-only with DL-23.10 tooltips; the directory and the status
>   word live in tooltips. DL-19.5's status line sits under it. Its width is half the space
>   left of the Explorer, at most 960px; when that half is under 400px the column lies over the
>   Explorer below the dock's tab row and the grid keeps its width. It appears and leaves
>   without motion, keeps its width while moving between files, and closes from ×, from Esc
>   inside it, and whenever the Changes list stops being shown. The body is a read-only Monaco
>   diff in the editor's theme and font ([`DiffColumn`](../src/files/ui/diff-column.tsx)).
>   Why: every width change resizes each pane's terminal, so the column changes width only when
>   the window or the dock does.

## Operating contract

**Decided — do not re-ask.** Spec decisions 1–9, DIFF1–DIFF5, every item above once ticked,
and the DL text the owner approves with Task 0's pick.

**Decide alone, then record** one line with the reason under "Decided alone" in the handoff:
file and symbol names (the paths in the tasks are proposals); whether the runner's buffer mode
is an option on the exported runner or a sibling; `cat-file -s` + `cat-file blob` or one
`cat-file --batch` (never `--filters` or `--textconv`); request-id or abort mechanics; how the
column measures the stage (one `ResizeObserver`, only while open); Monaco option values not
named here (`renderOverviewRuler`, `enableSplitViewResizing`, `hideUnchangedRegions` counts);
how keys bind (Monaco `addCommand` on both inner editors or a capture listener on the column),
provided the tests below pass; wording of the four body lines and of the line shown when Monaco
quits a diff early; the header's truncation order; whether ‹ › stop or wrap at the ends; the
gallery's E2E-independent states; test shapes; deleting code left without callers.

**Hard stops — the only reasons to stop and ask:**

1. **Task 0's eye review**, by design: send the screenshots, write the handoff, end the session.
   The reply names the D1–D3 forms and approves the DL text; a pick without the text approval
   still stops the DL part.
2. Any edit under `src/terminal/**`, `src/ui/dock/**`, `src/ui/stage-surface-strip.ts` (save
   D13 (a)'s two branches),
   `electron/main.ts`, `electron/preload.ts` or `src-tauri/**`, or to PTY ownership, process
   classification, the window coordinator, tab materialization, layout or close/quit
   coordination. In `app.tsx` only: the imports, the `.stage` class and inset variable, and one
   mount beside `DockPanel`. On the main side only `head-file.ts` and its test, `changes.ts`
   (exporting the runner, its header comment), `register-changes.ts`, `channels.ts` and the
   contract test.
3. A DL invariant change beyond the approved text (DL-3.2 under D1 is the only one posed). §19
   and DL-19.9 change in the same commit as the code that matches them. Never delete a
   `**DL-N.M**` marker.
4. `file-surface-controller.ts` needing any edit; the diff calling `setEditorFocus` or
   `setEditorEdit`.
5. A new dependency, settings key, action id, global chord, menu-registry edit, or Vite /
   worker / bundle configuration change (if the diff will not compute in the built bundle,
   stop rather than add a second worker setup).
6. Any git command that writes. Verbs stay `rev-parse`, `status`, `diff`, `hash-object` without
   `-w`, and `cat-file` (`-s`, `blob`); every spawn keeps `--no-optional-locks`; nothing is
   typed into a pane; the column shows no revert, stage or gutter-menu affordance
   (`renderMarginRevertIcon: false`, `renderGutterMenu: false`) (CHG5).
7. A change on `main` after `8c1d83cd`, found at start or at rebase, to the dock's width
   model or `explorer-tab.tsx`'s layout; or, at push time, a commit in `origin/main..main` that
   is not this slice's and that D10's tick did not name.
8. A red gate from another session's change: attribute it in the handoff, never fix it. Re-check
   at start whether `tab-strip.test.tsx` and `tab-bar.test.tsx` are still red on pristine
   `main`; known flakes: `search-bar` timeout, `prompt-popover` "Errors 1",
   `codex-integration` EPIPE.

On a hard stop: commit what is green, write the blocker and two or three options with a
recommendation in the handoff, and end the session.

**Where it runs.** Per D9. At start, in the worktree: `git status --porcelain`,
`git worktree list`, `git log --oneline 8c1d83cd..main` over `docs/DESIGN-LANGUAGE.md`,
`src/files`, `src/ui/app.tsx` and `src/styles` (re-map citations if anything moved; apply
hard stop 7), and `wc -l` on the budget files. Never `electron:dev` (it writes the owner's real `workspaces.json` and shares the
Vite port). `prototype:gallery` is 127.0.0.1:5175 `--strictPort`; if a peer holds it, serve
from the worktree on a free port and confirm the server's cwd before sending a link. If Task
0's eye review ends the first session overnight, the worktree stays and the handoff says why.

**Commits.** One per task (Task 0 twice: specimens before the gate, the spec record after);
`git add -- <new>` then `git commit -- <paths>`; conventional with a scope; never
`git add -A`, `-a`, `stash`, `reset` or `clean`. Every `feat` / `fix` / `perf` commit carries a
`Release-Note:` trailer written for users; internal-only steps use `refactor`, `test`, `docs`
or `chore`. Messages end with the implementing session's `Claude-Session:` line.

**Gates (owner, 2026-10-09).** Before every push, exactly what `.githooks/pre-push` runs: oxlint
and prettier on the changed files, then `npm test -- scripts/ src/styles/ <tests beside changed
files>`; never `--no-verify`. Full `npm test`, `npm run build` and `npm run electron:build` are
CI's job and reported unrun, except the `electron:build` Task 5 needs. Report each gate as
passed / failed / unrun with its last output lines.

**Done.** Every task ticked; gates reported; the E2E walks reported, each passed or unrun with a
reason; spec row 2 `Done` with the date, commits and this plan's link, and open decisions 3 and
4 answered; the DL text applied; `CHANGELOG.md` Unreleased entry on `main`; handoff written.
Draft nothing else.

## Tasks

### 0. Specimens and the eye-review gate (feat(gallery), then docs(specs))

- [ ] One lazy section, `diff-column-specimens`, registered last in the worktree's
      `section-registry.ts` and never imported by shipping code (R7). Fake data in its own
      module: a checkout with 5 entries (modified ×2, added, deleted, renamed) and a real
      `ChangesList` over that state; a fake stage with two placeholder pane cards; the column
      drawing a real Monaco diff through `loadMonaco()` (static markup only if Monaco will not
      load in the gallery — record it). Minimal text, names in tooltips, one card line per DL
      rule each frame amends; an invariant one would break is labelled a fork on its card.
      Frames:
  - **Docked, D1 (a)** at a 1728px window, sidebar shown, dock 420: unified diff with
    green/red washes.
  - **Docked, D1 (b)**, the same frame with the neutral wash.
  - **Folded, D2 (a)** at 1100px: the column over the Explorer below the dock's tab row, grid
    unchanged.
  - **In the dock, D11 (b)** at 1728px with the dock at 420 and at 720: the diff in the
    document slot beside the list, grid unchanged.
  - **With a document open, D11 (a)** at 1728px: grid, diff column, then the dock's list and
    document panel.
  - **D3**: the 1728px frame with the sidebar hidden at a 640px breakpoint, side by side, beside
    a 2560px frame at Monaco's 900px.
  - **DIFF4 strip** at column width: binary, too large, deleted, added, renamed header, failed
    status line, "No longer changed".
- [ ] Headless `playwright-core` screenshots of every frame in deck-dark and deck-light to
      session scratch; check each for horizontal overflow; send them with one line per frame,
      then **stop** (hard stop 1).
- [ ] After the reply: spec open decisions 3 and 4 closed with the answers (and DIFF1, DIFF2
      and decision 4 reworded if D11 (b) wins), the approved DL text
      recorded for Task 3; unchosen frames removed.
- Acceptance: the frames render without overflow; the owner has the screenshots; the pick is
  in the spec.

### 1. The `HEAD` side (feat(git)) — DIFF4, D6, D8

- [ ] `electron/git/head-file.ts` `readHeadFile(root, path)`, never rejecting, per D8: the
      lexical checks, `resolveRoot`, `cat-file -s` against `MAX_EDITABLE_BYTES`, then
      `cat-file blob` in buffer mode through `readFileContent`. `changes.ts` exports its runner
      with a buffer mode and keeps its environment rules; its header comment (`:9-12`) lists
      `cat-file`.
- [ ] `CHANNELS.gitHeadFile = "git_head_file"` with an Electron-only comment like
      `channels.ts:183-188`; handled in `register-changes.ts`; the contract test pins
      `["root", "path"]` on both sides. `git-changes-host.ts` gains `readHeadFile` and the
      mirrored reply type.
- [ ] `head-file.test.ts` on temp repositories with an explicit environment free of `GIT_*`:
      a text blob; an LF blob against a CRLF working file (equal after normalizing); a binary
      blob; a blob over 2 MiB answered `too-large` with no `cat-file blob` call (injected
      runner); a path not in `HEAD` → `absent`; a subfolder root through `HEAD:./`; an absolute
      path, `..`, NUL → `failed` with no spawn; an unborn branch; a submodule gitlink →
      `failed`; git missing and a timeout via the injected runner; `.git/index`'s mtime
      unchanged by a read.
- Acceptance: the only git verbs in `changes.ts` and `head-file.ts` are the hard-stop-6 list
  (corrected 2026-10-10: `worktree.ts` already runs `worktree add`, `for-each-ref` and
  `worktree list` for the rail, outside this slice); the contract test pins the channel.

### 2. Models: read counter, selection, width, sides (feat(changes)) — DIFF1, DIFF3–DIFF5

- [ ] `changes-controller.ts`: a read counter per D7, raised after every completed read of the
      shown root, never by `setShown`.
- [ ] `src/files/changes/diff-selection.ts`: the window-scoped selection (`root`, `path`, the
      row to return focus to), open, close, and next / previous file over a snapshot's entries
      with the `2/5` position; "no longer changed" derived only from a fresh `changes` snapshot
      of the same root (R5).
- [ ] `src/files/changes/diff-layout.ts`: pure `diffColumnLayout(stageWidth, dockWidth)` →
      docked with a width, or folded, per D2.
- [ ] `src/files/changes/diff-sides.ts`: loads one entry's two sides per D6 through injected
      ports (`statFiles`, `readFile`, `readHeadFile`), newest request wins, and returns one
      typed view (`text` with both sides and their languages, `binary`, `too-large`, `failed`).
- [ ] Tests beside each: an unchanged reply still raises the counter, a hidden list does not;
      the layout table at 1100 / 1470 / 1728 / 2560px with the sidebar shown and hidden and the
      dock at 360 / 420 / 720; every D6 case, including no `readFile` call over the limit,
      `oldPath: null`, an unborn branch with no `readHeadFile` call, and a stale reply dropped;
      the selection's position, its ends, and "no longer changed" never raised by a failure or
      the empty state. Signal effects land a frame late; tests wait a frame.
- Acceptance: DIFF5's same-count case is a test.

### 3. The diff editor and the column (feat(explorer)) — DIFF1–DIFF4, D1, D3, D5, D6

- [ ] `src/files/ui/diff-editor.tsx`: an imperative mount like `FileEditor` — `loadMonaco`,
      `applyMonacoTheme`, `createDiffEditor` with both sides read-only,
      `originalEditable: false`, `renderMarginRevertIcon: false`, `renderGutterMenu: false`,
      `ignoreTrimWhitespace: false`, `hideUnchangedRegions` on,
      `useInlineViewWhenSpaceIsLimited` at D3's breakpoint, unified for one-sided views,
      minimap off, `scrollbar.useShadows: false`, `automaticLayout`, the settings font as
      `file-editor.tsx:105-118`, theme and font following `editorSettings` as `:265-276`. Models
      are created per side, swapped only on changed text around `saveViewState` /
      `restoreViewState`, and disposed on swap and unmount. It never touches the controller's
      editor slots (hard stop 4).
- [ ] `src/files/ui/diff-column.tsx`: the header (name, status mark, `DiffCounts`, `2/5`, ‹ ›,
      Open file, ×, tooltips per DL-23.10), the status line, the body per D6/D7, and D5's keys
      plus Esc, scoped to focus inside the column.
- [ ] `editor-host.ts` `monacoThemeFor`: the diff colours per D1 from the theme's `green` /
      `red`, and `diffEditor.unchangedRegionShadow` transparent beside `scrollbar.shadow`.
- [ ] `src/styles/25-diff-column.css`, imported last in `src/styles.css`: the column, its seam,
      header, status line and folded form; no `width` transition (DL-1.2).
- [ ] Tests beside: `diff-editor.test.tsx` with `editor-host` mocked as
      `file-editor.test.tsx:58-63` (options passed, models disposed, `goToDiff` on `n` / `p`, no
      slot registration); `diff-column.test.tsx` (each D6 body, the header per case, `]` / `[`
      and ‹ › move, Esc closes only from inside, a key outside the column does nothing);
      `editor-host.test.ts` (diff colours follow the theme, the shadow is transparent).
- Acceptance: `scripts/design-language.test.ts` passes; no shipping module imports
  `src/gallery/`.

### 4. Wiring into the list and the stage (feat(explorer)) — DIFF1, DIFF5, D2, D4

- [ ] `changes-list.tsx`: the selected row's wash and `aria-selected`, deleted rows pressable,
      a press opening the selection; its header comment's C8 sentence rewritten.
      `explorer-tab.tsx`: `onOpen` opens the selection, and the selection closes when the list
      stops being shown or the root changes (D4).
- [ ] `app.tsx` within hard stop 2: the column's inset variable on `.stage` beside `--dock-w`
      (zero while closed or folded) and `<DiffColumn>` mounted beside `DockPanel` with
      `fileController` for Open file.
- [ ] The six `right: var(--dock-w)` rules (fact "Layout") become the dock plus the column
      through one combined variable; no other rule moves.
- [ ] `src/gallery/sections/explorer-changes-section.tsx` gains the column's states, replacing
      Task 0's specimens.
- [ ] D13 as ticked: under (a), `hasFocus` and `close()` in `stage-surface-strip.ts` answer for
      the column while focus is inside it, with tests beside them in
      `stage-surface-strip.test.ts`.
- [ ] The approved DL text, in the same commit.
- [ ] Tests beside: `explorer-changes.test.tsx` — a press opens the column and marks the row; a
      deleted row opens; Files, unmount and a root change close it; focus returns to the row on
      Esc; the empty state never shows "No longer changed". `changes-list` states for the
      selected and deleted rows.
- Acceptance: a gallery shot at 360px and 520px shows no overflow; `git diff --stat main`
  over `src/terminal`, `src/ui/dock`, `electron/main.ts`, `electron/preload.ts` and
  `src-tauri` is empty.

### 5. E2E, docs, spec and merge (docs(file-surface), docs(specs), docs(changelog))

- [ ] `npm run electron:build` in the worktree. A scratch wrapper calls
      `app.setPath("userData", <scratch>)` before requiring `dist-electron/electron/main.cjs`;
      `_electron.launch({ executablePath: node_modules/electron/dist/Electron.app/Contents/MacOS/Electron, args: [<wrapper>], env })`
      puts slice 1's scratch `git` shim first on `PATH` (logs each call; fails `cat-file` while
      a marker file exists). A scripted scratch fixture holds every D6 case, a staged `git mv`,
      a subfolder workspace whose rename's old path lies outside it, a submodule, a CRLF file
      over an LF blob, a whitespace-only change, a 3 MiB text file and an unborn repository; it
      opens as a tab through a seeded scratch `workspaces.json`. Shell panes run
      `trap 'echo WINCH' WINCH` to count resizes.
- [ ] Walk and record each flow (macOS-only marked †):
  1. 1728px window, sidebar shown, dock 420: a modified row opens the column docked at half the
     free space; `.stage__tabs`' right inset equals dock plus column; each pane prints `WINCH`
     exactly once; closing prints one more each.
  2. Resize to 1100px: the column folds over the Explorer and the grid inset is the dock's;
     back to 1728px it docks; it never closes. † (real window sizes)
  3. Side by side under D3's breakpoint, on a display wide enough for it; otherwise unrun with
     the reason.
  4. Every D6 case renders its representation: binary and too large with no `cat-file blob` in
     the shim log; deleted removed-only without Open file; added, untracked and the unborn
     repository added-only with no `cat-file`; the staged rename's header; the outside-root
     rename as added; the marker-failed `cat-file` and the submodule as a red status line; the
     CRLF file highlighting only real changes; the whitespace-only change highlighted.
  5. † With the diff open, appending a line from a shell pane updates it within about a second
     with no focus change; replacing a line with the same counts updates it; `git checkout --`
     on the file from the pane shows "No longer changed" with the column open; editing again
     restores it; a `git commit` from the pane behaves the same.
  6. Keys: Enter on a row puts focus in the diff; `n` / `p` move between changes; `]` / `[`
     move files, the header's `2/5` and the list's wash following; Esc closes and focus lands
     on the row; with the column open, Esc in a pane running `cat -v` prints `^[` and the column
     stays; `n` typed there reaches the pane.
  7. Closing paths: ×, the Files chip, another dock tab, the dock toggle, and a tab on another
     workspace each close the column and restore the inset. With a document open in the dock,
     opening and closing the diff leaves that document panel as it was, and the column's Open
     file shows its file there.
  8. CHG5: the shim log holds only the hard-stop-6 verbs and no `--filters`; `.git/index`'s
     mtime is unchanged; the diff's DOM has no revert or gutter-menu element.
  9. The built bundle computes the diff under `file://`: Monaco's insert and delete decorations
     are in the DOM.
  10. Switching deck-dark to deck-light restyles the open diff without reopening it.
  11. † A really minimized window makes no `status` or `cat-file` calls; restoring reads once.
  12. With focus in the column, once with no document open and once with a document open in
      the dock (`FilePanel`'s focus-out deactivates it): ⌘W follows D13 and never closes a pane
      under (a); ⌘S saves nothing; ⌘C copies the selection (clipboard read); ⌘A is recorded per
      D12.

  Screenshots go to scratch, never the repo. The gate covers Electron only.

- [ ] Docs: in [file-surface.md](../internals/file-surface.md) the verbs sentence gains
      `cat-file`, and a short "Diff column" section covers the `HEAD:./` read and size check
      before reading, why refresh follows a read counter and not the snapshot, the combined
      inset and the fold, the column's life tied to the list, the load-bearing Monaco options
      (revert icon and gutter menu off for CHG5, whitespace kept so highlights agree with the
      counts) and D12's limit. [getting-started.md](../user/getting-started.md) line 115: "Click
      one to open it" becomes one sentence about the diff (public behaviour changed).
      [keyboard-shortcuts.md](../user/keyboard-shortcuts.md) "Surfaces": one row
      for the column's keys. The spec: row 2 per Done; open decisions 3 and 4 answered.
      Contradictions 1 and 2 stay for the owner unless told otherwise.
- [ ] Merge per D10; `CHANGELOG.md` Unreleased entry on `main` at merge time; handoff.

## Handoff

(The implementing session records here: checkout and branch, commits, gates with their
last output lines, each E2E walk's result or the reason it is unrun, "Decided alone" lines,
hard stops hit, and what remains.)

- 2026-10-10 (coordinator; Tasks 1 and 2 by parallel Sonnet agents). Checkout
  `../../spacevibe-deck-worktrees/diff-column`, branch `feat/diff-column` on `8c1d83cd`:
  `966c89c5` Task 1, `e76dcb7e` Task 2 (rebased from `feat/diff-column-models`, whose worktree
  and branch are removed), `e2eebf0d` points `diff-sides.ts` at the host's `HeadFileReply`.
  Full "Decided alone" lists: `/tmp/diff-column/handoff-task1.md`, `handoff-task2.md`.
  - **Task 1:** buffer mode is an overload of the exported runner (`runnerFor(root, "buffer")`);
    `cat-file -s` then `cat-file blob`, not `--batch`, so the size check precedes the read, with
    the read length re-checked; `absent` decided from git's stderr. Task 1's acceptance line was
    wrong for `worktree.ts` and is corrected above.
  - **Task 2:** `readCount` sits on a separate `CountingChangesController`, because a required
    member breaks the fakes in `explorer-changes.test.tsx:92` and
    `explorer-changes-section.tsx:99`; Task 4 widens `explorer-tab.tsx`'s `changes` prop or
    folds the two types. Arrows stop at the ends. **Deviation from D7:** `diff-sides` lets reads
    overlap and drops stale replies by ticket rather than keeping one read in flight; the
    scheduler still spaces the counter's rises. No default ports are wired (Task 3 or 4 builds
    them from `defaultFileClient` and the host's `readHeadFile`). `‹ ›` must be Phosphor icons
    through `DeckIcon`: `icon-system.test.ts` bans the text glyphs under `src`.
    `diff-layout.ts` is deferred until D11 is picked.
  - **Gates:** oxlint, prettier and `tsc` (both configs) passed in each task; hook sets passed
    except load flakes that passed alone (`electron-dev-build`, `updater-smoke`). After the
    merge: `src/files/changes/`, `electron/git/`, the contract and icon suites 209/209, `tsc`
    clean. Full suite, `build`, `electron:build` unrun.
  - **Task 0** (`3cde9231`, rebased to `fa6aa155` on `feat/diff-column`; the
    `diff-column-specimens` worktree and branch are removed): the `diff-column-specimens`
    gallery section, 10 frames × deck-dark/deck-light in `/tmp/diff-column/specimens/`, 0
    overflow offenders, no console errors; `scripts/` + `src/styles/` + `src/gallery/` 314/314.
    Findings for Task 3: `loadMonaco` never imports Monaco's codicon stylesheet/font (141 KB),
    so the diff's `+`/`−` signs and unfold chevrons draw nothing — the specimens import it
    themselves; under Electron the collapsed sidebar is 52px, so a 640px breakpoint stays
    unified at 1728; word wrap breaks the unified view, so long lines clip; one-sided views
    show a stray `1 −` (an empty model has one line), so do not diff against an empty model.
    Coordinator's eye check: every hunk's leftmost gutter column paints red at 0.4 even beside
    added lines (`diffEditorGutter.removedLineBackground`), which reads as "removed"; at dock
    420, D11 (b) leaves the diff about 250px, roughly 15 characters of code.
  - **Hard stop 1 reached:** screenshots sent to the owner 2026-10-10; waiting on the D1–D3
    and D11 picks and the DL text approval. Tasks 3–5 wait for that reply.
- 2026-10-10 (coordinator). **Owner's pick** ("tôi đã thấy ổn" on the recommendations sent with
  the screenshots): D11 (a) the column left of the dock; D1 (a) green/red washes; D2 (a) and
  D3 (a) as recommended; the DL text under "DL text to approve" approved as written; the
  codicon stylesheet/font import in `loadMonaco` approved (an import, not a bundle-config
  change). Hard stop 1 is closed. The owner wants to review the column by eye in
  `electron:dev` before Task 5, and asked for a local merge into `main` first.
  - `main` gained `a7449716` (a spec) and `d8702af6` (`feat(explorer): put the document panel
    left of the file list`, a 12-line order swap in `explorer-tab.tsx` and `14-dock.css`).
    `feat/diff-column` is rebased onto `d8702af6` (Task 1 `7d6d9c6f`, Task 2 `ccb44ad2`,
    `21ae8bf7`, Task 0 `9318b0f2`). Hard stop 7 is cleared for `d8702af6` only: it swaps the
    dock's two panels and leaves its width model alone, so D11 (a) stands with the column left
    of the whole dock (grid | diff | document | list).
  - Merge note: the primary checkout holds a peer's uncommitted `src/gallery/section-registry.ts`,
    so a local fast-forward succeeds only if the branch's net change to that file is zero;
    Task 4 removes the specimens' registration with the specimens.
- 2026-10-10 (coordinator; Tasks 3 and 4 by a Sonnet agent, full record in
  `/tmp/diff-column/handoff-task34.md`). Rebased onto `main` `c356e864` and **fast-forwarded into
  local `main` at the owner's request, not pushed**: Task 1 `73da5011`, Task 2 `5100ed99` +
  `9ec47b83`, Task 0 `df200646`, spec decisions 3 and 4 closed `be363c5a`, Task 3 `cb69f3b5`,
  Task 4 `edc68f1e` (`Release-Note: Click a file in Changes to see its diff beside the
  Explorer`). The specimens section is gone; the branch's net change to
  `src/gallery/section-registry.ts` is zero, and the primary checkout's peer edits
  (`section-registry.ts`, `main.tsx`, `02-shell.css`) were untouched by the fast-forward.
  - Edits outside the slice's own files: `app.tsx` two imports, `--diff-w` on `.stage`, one
    `<DiffColumn>` mount before `DockPanel`; `stage-surface-strip.ts` D13 (a)'s two branches.
    Nothing under hard stop 2's forbidden paths. The red gutter beside added lines came from
    Monaco's filler CSS, not the theme; fixed with one CSS rule (checked in the gallery shots).
  - Gates (coordinator, after the rebase): `tsc` both configs clean; prettier and oxlint clean
    on the 42 changed files; `src/files/`, `src/ui/stage-surface-strip.test.ts`, `src/host/`,
    `electron/git/`, the contract and design-language suites and `src/styles/` 51 files,
    923/923. Agent: `npm run build` and `npm run electron:build` passed; its wider run had 9
    failures in 6 files outside the slice under load average 108–119, rerun to load/environment
    flakes (`updater-smoke`, `electron-dev-build`, `generate-release-notes`,
    `verify-electron-monaco-smoke-package` `kill EPERM`). Gallery shots of the column's states
    at dock 360 and 520 in `/tmp/diff-column/task4/`, no horizontal overflow.
  - Open for the owner's `electron:dev` review: closing the dock with a diff open resizes the
    grid twice (the column leaves at once, then the dock's slide finishes); whether Monaco shows
    "Cannot edit in read-only editor" on a key press.
  - **Remaining (Task 5):** the E2E walks (watch walks 1, 2, 6, 9, 10, 12 and the dock-close
    case), the docs (`file-surface.md`, `getting-started.md`, `keyboard-shortcuts.md`, spec row
    2), then D10's push — `origin/main..main` also holds `c356e864`, a peer's spec commit — and
    the `CHANGELOG.md` Unreleased entry. The `diff-column` worktree stays for Task 5.
- 2026-10-10 (coordinator, owner's eye review). The owner asked for the Changes chip's totals
  while Files is up. `88a2f904` (local `main`, not pushed): `explorer-tab.tsx` watches the
  checkout whenever the Explorer shows a repository, in either view, instead of only while the
  list is open (replacing slice 1's C5); CHG3, decision 2 of the spec, `file-surface.md`, the
  controller and scheduler comments and `CHANGELOG.md` say so. Gates: `src/files/ui/` +
  `src/files/changes/` 277/277, `tsc` clean, prettier and oxlint clean on the changed files.
  Task 5's walk for CHG3 now also covers Files: an edit updates the chip's totals while the
  tree is shown.
- 2026-10-11 (coordinator). **Owner-requested UX review** of opening files, the Explorer and
  the diff, by four read-only Opus agents at `7193a28b` (report `/tmp/deck-review/REPORT.md`,
  sources in `/tmp/deck-review/findings/`). Three S1s, all reproduced in the real app: (A) Open
  file or ⌘+click under the folded column edits a hidden document (`diff-column.tsx:212-222`);
  (B) ⌘Z right after opening a second file empties it and ⌘S writes 0 bytes
  (`file-editor.tsx:218-234`, code from 2026-08-11 — whether 2.9.0 is exposed is unverified);
  (C) ⌘W after opening a diff reaches `closePane` because focus never enters the column
  (diff-2; `stage-surface-strip.ts:72-76`). About 14 S2s, mostly the column's focus model and
  the four-column layout. **Push of this slice is held** until the S1s are fixed; the fix plan
  waits for the owner's go-ahead and the layout direction.
- 2026-10-11 (coordinator). **Review fixes, round 1.** Resolved fork: the owner answered the
  offer to plan the S1 fixes first with "fix luôn đi" — fix now, no separate plan round (the
  alternative turned down). Scope kept off `tab-manager.ts` and `stage-surface-strip.ts`.
  Checkout `../../spacevibe-deck-worktrees/diff-column`, rebased on `a709ef4a` and
  fast-forwarded into local `main`, **not pushed**:
  - `ca3ef483` fix(editor) — S1-B. The first fill after an unread document uses `setValue`;
    reloads keep `pushEditOperations`. Also covers a reopened path whose kept model held the
    last session's text. CHANGELOG line added. **2.9.0 is exposed:** `b23c1cd7a` is an
    ancestor of `v2.9.0`, whose model effect is identical and whose `StageSurface` mounts one
    unkeyed `FileEditor` (code-path proof; not reproduced in the installed 2.9.0 app).
  - `1dfe2e8a` fix(diff) — S1-C via diff-2, diff-3, code-3. The focus request is a
    consume-once flag answered after placement leaves `pending`; `DiffEditor` parks focus on
    the column root before disposing and hands it to Monaco only after `showSides` (Monaco's
    `focus()` is a no-op without a model, which was also why focus parked on the root after
    `]`); an unmount holding focus calls `App`'s `onFocusReleased` → `focusActive()`.
  - `db46fa77` fix(diff) — S1-A. `diffColumnFolded` signal; the file controller's
    `beforeActivate` in `App` closes a folded column. DL-19.11 and D4 above amended.
  - Gates: unit tests for each fix fail on the old code and pass on the new; `tsc` both
    configs clean; oxlint/prettier clean; the pre-push set (`npm test -- scripts/ src/styles/`
    + tests beside the changed files) 491/491 after the rebase. Load flakes seen and passed
    alone: `electron-dev-build`, `updater-smoke`.
  - Real-app walk (Electron, scratch userData, `/tmp/deck-review/fix-verify/`, build of the
    pre-rebase commits, code-identical per `git range-diff`): folded 1100×720 — row press puts
    focus in Monaco, ⌘W closes the column, focus back on the row, no Close Terminal sheet with
    `sleep 600` running; Open file and ⌘+click `src/a.ts:2` close the column and the visible
    document takes focus at line 2. Docked 1728×1000 — row press, another row and `]` all
    leave focus in Monaco; ⌘W closes the column; ⌘⇧B and ⌘⇧J from inside the diff leave focus
    on the pane's xterm; Open file keeps the column beside the document. Undo: opening a
    second file then ⌘Z keeps its text and no dirty mark; a typed edit still undoes.
  - **Deferred (still open):** code-2/diff-14 pane chords and ⌘F swallowed (key routing in
    `tab-manager.ts`, needs its own plan); ⌘W from a Changes/tree row while focus is outside
    the column still reaches `closePane` (pre-existing for the tree); diff-13 (`inert` on the
    covered list), diff-23 (⌘A on the root); groups E–H; Task 5 (E2E walks, docs, spec row 2,
    push per D10, CHANGELOG entry for the diff). The push stays held for Task 5.
- 2026-10-11 (release session). **2.10.0 shipped without the diff column** (owner chose scope
  A: `origin/main` + the undo fix). `ca3ef483` went out as `ea8ce665` with a hand-resolved
  CHANGELOG hunk, so `git cherry` still lists `ca3ef483` as `+`: skip it when this slice is
  composed onto `origin/main`. The Unreleased entries above it now sit under `## 2.10.0`, so
  this slice's CHANGELOG lines must go into a fresh `## Unreleased` (the "Changes counts stay
  in view" line from `88a2f904` included). Release commit `d23991cc`, CI run 38115257407,
  release run 38115576297, all green.

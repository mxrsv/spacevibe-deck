# Rail matches mock D — spacing, type, top and foot (slice 3c)

Record: Active task plan — **Approved 2026-10-07** (owner: padding "quá lớn và không cần
thiết"; "Đồng ý cả hai: đổi New Workspace thành nút + New nhỏ ở góc như mock và đổi pill usage
thành một dòng chữ nhỏ"; fix every "sửa" row of the comparison). This plan is the implementing
agent's authorization.
Spec: [navigation rail refresh](../specs/2026-10-06-navigation-rail-refresh.md) — decision 12
(tree matches mock D); add decision 14 for this pass.
Base revision: `origin/main` after the quiet-logos withdrawal commits (decision 13), on top of
`294a52d6`.
Canonical path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-07-rail-mock-parity.md`
Host: renderer only, Electron rail. Tauri `RepositoryRail` untouched. No IPC change.
Target: `docs/plans/2026-10-06-navigation-rail-mock/index.html`, Treatment `D · Recommended`;
CSS reference `demo.css` :84-98 (top bar, `.rail-new`, `.rail-list`, `.rail-foot`, `.usage`,
`.tools`), :103-107 (`.proj-h`), :113-123 (`.row`), :131-138 (`.tree-co`). Map onto Deck tokens
(`--t-title` 14px, `--t-body` 12.5px, `--t-meta` 11px, `--t-micro` 10.5px in the mock); no
hard-coded colours.

## Measured gap (2026-10-07, rendered CSS; mock D vs gallery `chrome` forced onto the Electron rail)

Offsets from the sidebar's left edge:

| Element | Mock D | Deck now | Source in Deck |
| --- | --- | --- | --- |
| Project icon | 14px (rail-list 8 + proj-h 6) | 22px (rail 8 + cluster 6 + head 7) | `04a-agent-rail.css:135,170`, `04c…:196` |
| Checkout icon | 22px | ≈42px | `04c…:28` `--asr-worktree-inset: 27.5px`, `:84` |
| Row left edge | 26px (logo at 35px) | 54px | `04c…:68-70` inset + `--asr-tree-step` |

Type and paint:

| Element | Mock D | Deck now |
| --- | --- | --- |
| Project name | 14px, 600, `--text-primary` | 14px, 560, muted |
| `N need you` | `--t-micro`, 400 | heavier (560) |
| Current checkout label | normal weight, `--text-primary` | bold |
| Focused row | `--text-primary` fill, `--bg` ink (true inversion) | grey fill |
| Unnamed row line 2 | `Claude Code · Editing…` (CLI prefix always) | sentence alone |
| Top of rail | traffic lights, then a small `+ New` (`--t-meta`, muted, 3px 7px) at the right | full-width bordered `New Workspace` button below the identity row |
| Foot | tools icon row, then one line of `--t-micro` faint text `Claude 42% · 5h  Codex 18% · wk` | tools row, then two large usage pills |

## Operating contract

**Decided — do not re-ask.** Everything in this plan, spec decisions 1–14, and the DL text
below.

**Decide alone, then record** under "Decided alone": exact px inside DL scales that land within
±1px of the mock offsets above; how the tree guide hairline moves with the new indents; CSS
structure; which existing usage data/formatter feeds the one-line summary; test shape;
deleting CSS/components left without callers.

**Hard stops — the only reasons to stop:**
1. PTY ownership, process classification, window coordinator, tab materialization, layout or
   close/quit coordination would change.
2. A DL rule outside the text below would change, or `scripts/design-language.test.ts` passes
   only by deleting a `**DL-N.M**` marker.
3. A red gate caused by this change that cannot be fixed inside it. Known unrelated red: 8
   files under `.claude/worktrees/laughing-shamir-104b50/` (attribute, never touch); flakes
   `search-bar` timeout, `prompt-popover` "Errors 1", `codex-integration` EPIPE, monaco-smoke
   `kill EPERM` — rerun once.
4. Anything outside the rail's top bar, tree spacing/type, and foot usage line.

**Where it runs.** Primary checkout on `main`; `git status --porcelain` must show only
`docs/specs/2026-10-05-terminal-performance.md` (another session's; never touch).

**Commits.** One per task, `git commit -- <paths>` (`git add -- <new>` first); never
`git add -A`/`-a`/stash/reset/clean. Edit tool only — no python/sed/node rewrites of source.
Push `main` after slice-end gates are green (rebase on a moved `origin/main` first).

**Gates — this plan is the request.** After every task `npm test`, `npm run build`. Slice end:
`npm run lint`, `npm run electron:build`, `npm run electron:smoke` only if no Deck Dev /
electron:dev runs (else unrun with reason). Then re-measure: gallery on port 5176 with the
init script that swallows `__TAURI_INTERNALS__` (so `WorktreeCardRail` renders), mock served
on 5178 (`python3 -m http.server` in the mock dir), record both offset tables in the Handoff
and screenshots in `/private/tmp/claude-501/scratch/`. Kill both servers; leave nothing in the
repo.

## DL text (approved)

Amend DL-27.14 (append):

> **Amended 2026-10-07 (owner): `New Workspace` becomes a small `+ New` at the rail top's
> trailing end**, beside the identity/traffic-light row, in `--type-meta` muted ink with a hover
> wash (mock D). The full-width bordered button goes. Same action, same chord, same drag
> behaviour where it applied.

Amend §33's usage summary rule (append to the rule that describes the sidebar summary):

> **Amended 2026-10-07 (owner): the summary is one line of micro text** under the tools row —
> each agent's name and its current window percentage (`Claude 42% · 5h`), faint ink, the
> number in muted ink, tabular figures — instead of pills. The limit colours keep their
> meaning on the number only.

Amend DL-27.28 (append):

> **Amended 2026-10-07 (owner): indents match mock D.** The project icon sits 14px from the
> sidebar edge, a checkout's branch icon 22px, a session row's edge 26px. The project name is
> `--text-primary` at weight 600; `N need you` is micro weight 400; the current checkout's label
> is `--text-primary` at normal weight. An unnamed row's second line keeps the CLI prefix
> (`Claude Code · …`).

Amend DL-27.22 (append):

> **Amended 2026-10-07 (owner):** on the tree the focused row is a true inversion —
> `--text-primary` fill with `--bg` ink — as in mock D.

## Tasks

### 1. Tree indents (style(rail))
- [ ] Rail list, cluster and head paddings so the project icon lands at 14px; checkout line at
  22px; rows at 26px. Move the tree guide with them. Update `windows-weights` and rail tests
  that pin offsets.

### 2. Type and paint (style(rail))
- [ ] Project name 600 `--text-primary`; `need you` micro 400; current checkout label normal
  weight `--text-primary`; focused row true inversion (check badge ring, bars and close stay
  legible on it — DL-27.21 ring uses `--asr-badge-ground`).
- [ ] Line 2 always carries the CLI display name first, then sentence or state word (adjust the
  slice-3b builder in `agent-rail-card-model.ts`; tests).

### 3. `+ New` at the top (feat(rail))
- [ ] Replace `SidebarNewButton`'s full-width pinned button with the small trailing `+ New` on
  the rail's top row (mock `.rail-top`/`.rail-new`); keep its action, accessible name
  `New Workspace`, and any chord. Collapsed column (slice 4) keeps whatever it shows today.

### 4. One-line usage (feat(usage))
- [ ] `AgentUsageSummary` in the sidebar renders one micro line per mock `.usage`; keep the
  data source and limit colours on the number; the Usage screen itself is untouched.

### 5. Rule text, docs, slice end (docs(design-language))
- [ ] Apply the DL text; update `docs/internals/agent-rail.md`; spec decision 14 + a Delivery
  slices row `3c` `Done`; CHANGELOG Unreleased bullet; gates; re-measure; push.

## Result (2026-10-07, implementer, in worktree)

Worktree `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/rail-mock-parity`, branch
`style/rail-mock-parity`, rebased onto local `main` `0127500b`. Tasks 1–5 done:
`55949f3b` (indents), `15ec8bb9` (type and paint), `e006ce05` (`+ New`), `fc4c3b68` (usage line),
docs commit last (`git log main..style/rail-mock-parity`).
Gates on the final tree: `npm test` 410 files / 5667 tests passed (1 skipped); `npm run build`
built; `npm run lint` exit 0 and prettier clean; `npm run electron:build` exit 0 (before the
rebase; the rebase touched only CSS comments and two rules); `electron:smoke` UNRUN — Deck Dev
(`electron:dev`) is running. Earlier per-task runs hit one flake each, rerun green:
`electron-dev-build` (task 1), `search-bar` (task 3).
Offsets from the sidebar edge (gallery `chrome`, Electron rail, vs mock D): project icon 14 / 14,
checkout icon 22 / 22, row edge 26 / 26, row logo 35 / 35.

Decided alone:
- Indent px: inset 13.5, tree step 4.5, row leading padding 9 (mock's 9px row padding), cluster
  leading padding 0, head leading padding 5 (the 15px icon centres in its 17px slot).
- Current checkout: main's `0127500b` (the owner's concurrent withdrawal of the full-ink mark)
  wins over this plan's "primary, normal weight"; the DL text says the mark is withdrawn.
- `+ New` is mounted by `App` into `SidebarFrameActions` (new `newButton` slot), after the brand;
  Electron only (`avatarColumn`), Tauri's `.sidebar-launcher` untouched. Visible word `New`,
  aria-label `New Workspace`.
- Usage line: short names (`USAGE_AGENT_SHORT_LABEL`), the window closest to its limit only;
  tooltip lists all. The summary never drew a limit colour, so the number is muted.
- Windows weights ledger: `.asr-cluster__count` and `.agent-usage-summary__limit` join the 400
  group, the current-checkout rule and its NEIGHBOURS pair are gone.

## Handoff
- 2026-10-07: plan written from the measured comparison; waiting for the quiet-logos agent to
  commit before starting (both touch `04c-rail-worktree-card.css`).
- 2026-10-07 (implementer): quiet-logos landed (`15083668`); main == origin/main. Task 1 CSS
  edited, uncommitted: `--asr-worktree-inset` 27.5 → 13.5px, `--asr-tree-step` 12 → 4.5px, row
  leading padding 8 → 9px (`04c`), `.asr-cluster` leading padding 6 → 0 (`04c`), head leading
  padding 7 → 5px (`04a`). Gallery measure (script in scratchpad `m3c.mjs`): project icon 14,
  checkout icon 22, row edge 26, row logo 35 — equal to mock D. A second session then began
  editing the same checkout (worktree-card.tsx, card-model, 04c tag removal, tab-strip, …), so
  task 1 is held until the tree is clean again; its hunks are not mine.
- 2026-10-07 23:25 (implementer): STOPPED after ~40 min of polling. The tree is still dirty with
  another session's uncommitted rail work (no file touched since 22:55): `worktree-card.tsx`,
  `worktree-card-menus.tsx`, `worktree-card.test.tsx`, `agent-rail-card-model.ts` +
  `-naming.test.ts`, `agent-rail.test.tsx`, `04c` (tag removal), `04d`, `21-windows-weights.css`,
  `tab-strip.tsx`, `action-performable.ts`, `mission-control-*`, `docs/internals/traps.md`. It
  overlaps tasks 1–2 (`04c`, `worktree-card.tsx`, `agent-rail-card-model.ts`), and a
  `git commit -- 04c` would sweep its hunks in. Local `main` also moved (`f7e14392`, three
  unrelated fixes; origin at `13e51875`). My only uncommitted edits are task 1's: `04a` head
  padding and `04c` inset/step/row padding/cluster padding (see above). Gate state: one full
  `npm test` (22:27, tree already shared) had 30 failing files, mostly the other session's
  mid-edit state (tab-strip 22, tab-bar 7, worktree-card, agent-rail) plus the known flakes and
  the `.claude/worktrees/` copies; no clean attribution possible. Resume: once the other session
  commits, run `npm test` + `npm run build`, commit task 1 with `git commit -- src/styles/04a-agent-rail.css
  src/styles/04c-rail-worktree-card.css`, then tasks 2–5. Dev servers 5176/5178 killed;
  measure script is `/private/tmp/claude-501/scratch/m3c.mjs`.
- 2026-10-07 (lead hold): no further edits or commits until the lead says so. Task 1 is saved as
  a hand-written patch, `/private/tmp/claude-501/scratch/3c-task1.patch` (verified with
  `git apply --check` and apply against the pristine `15083668` blobs). Lines that are mine in
  the primary checkout right now, everything else in those files is the peer's:
  - `src/styles/04a-agent-rail.css`: the comment above `grid-template-columns` and
    `padding: 6px 4px 2px 5px;` (:182-185) in `.asr-cluster__head`. NOT mine in that file: the two
    `color: var(--text-primary)` changes on `.asr-cluster__toggle` and `.asr-cluster__still`.
  - `src/styles/04c-rail-worktree-card.css`: `--asr-worktree-inset: 13.5px` and
    `--asr-tree-step: 4.5px` with their two comments (:26-31); the `.asr-cluster` comment tail
    and `padding: 3px 6px 6px 0;` (:176-179); `.asr-card__row` padding ending `9px` (:208).
    NOT mine: the removed `[data-current]` name/glyph rules and `.asr-checkout__tag` block.
  REVERTED in the primary checkout (2026-10-07, lead's order), all five lines still held my
  values: `04c` inset 13.5 → 27.5px, step 4.5 → 12px, row padding-left 9 → 8px, `.asr-cluster`
  padding back to `3px 6px 6px`; `04a` head padding-left 5 → 7px (with the original comments).
  Nothing could not be reverted. Left untouched: the peer's `04a` `color: var(--text-primary)`
  hunks and all its `04c` removals.
  WORKTREE: `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/rail-mock-parity`,
  branch `style/rail-mock-parity` from local `main` `f7e14392`; all 3c work happens there.
- 2026-10-07 final: ready to merge: ff-only once the primary checkout is clean (branch
  `style/rail-mock-parity`, rebased on `main` `0127500b`; re-rebase if main moves). Not pushed,
  not merged.
  Superseded step: redo task 1 in a fresh worktree from `main` (apply the patch, then
  gates) once the peer commits; the primary checkout is left as is.

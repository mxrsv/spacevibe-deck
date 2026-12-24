# Rail tree matches mock D (slice 3b)

Record: Active task plan — **Approved 2026-10-07** (owner: "Đồng ý làm slice 3b khớp mock D
theo đề xuất, kể cả đảo DL-27.2"). This plan is the implementing agent's authorization.
Spec: [navigation rail refresh](../specs/2026-10-06-navigation-rail-refresh.md) — RAIL1–3,
decision 12.
Base revision: `origin/main` `f1d9e362` or later (slice 3 merged).
Canonical path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-07-rail-tree-visual.md`
(gitignored; a worktree session reads and updates it here by absolute path).
Host: renderer only (Electron rail); Tauri's `RepositoryRail` untouched. No IPC change.
Target: mock `docs/plans/2026-10-06-navigation-rail-mock/index.html`, Treatment
`D · Recommended`, Row `Badge + quiet logos`; `shots/p1-d.png` and `shots/p1-row-badgeQ.png`.
The mock's CSS (`demo.css` `.proj-h` :103-107, `.row` :113-123, `.tree-co` :131-138,
`.row.lead-badgeQ` :345) is the reference for spacing and type; map its values onto Deck
tokens, never copy hard-coded colours.

## Problem

Slice 3 changed the structure (no card head, checkout label lines) but the rail still reads as
cards: every row has its own grey fill (`04c-rail-worktree-card.css:213-245`), a model pill sits
on the right (`worktree-card-row.tsx:119,191`), the active project keeps a 1px outline
(DL-27.25's 2026-10-04 amendment, `DESIGN-LANGUAGE.md:2995`; CSS `04c…:181-197`), and a row is
one line whenever the agent has no sentence yet — so an idle rail shows "Claude" alone. Mock D
is flat text rows, two lines each, with fill only on the focused row.

## Operating contract

**Decided — do not re-ask.** Everything in "Target look" and the DL text below; spec decisions
1–12.

**Decide alone, then record** under "Decided alone" in the handoff: px values inside existing
DL scales that land closest to the mock, CSS structure, test shape, which helper to reuse,
deleting CSS/code the change leaves without callers.

**Hard stops — the only reasons to stop:**
1. A change would touch PTY ownership, process classification, window coordinator, tab
   materialization, layout or close/quit coordination.
2. A DL rule outside the text below would have to change, or `scripts/design-language.test.ts`
   can only pass by deleting a `**DL-N.M**` marker.
3. A red gate caused by this slice that cannot be fixed inside it. Red from elsewhere is
   attributed, not fixed (known: 8 files under `.claude/worktrees/laughing-shamir-104b50/`;
   flakes `search-bar` timeout, `prompt-popover` "Errors 1", `codex-integration` EPIPE,
   `monaco-smoke` `kill EPERM` — rerun once).
4. Slice 4/5 work (avatar column, tools footer, pane-header actions).

On a hard stop: commit what is green, write blocker + options + recommendation in the Handoff,
finish.

**Where it runs.** Primary checkout on `main` if `git status --porcelain` shows nothing but
`docs/specs/2026-10-05-terminal-performance.md` (another session's; never touch). Otherwise
stop and record it.

**Commits.** One per task, `git commit -- <paths>` (`git add -- <new>` first), conventional
scope, never `git add -A` / `-a` / `stash` / `reset` / `clean`. Push `main` after slice-end
gates are green (rebase on a moved `origin/main` first). No tag, release or version bump.

**Gates — this plan is the request to run them.** After every task: `npm test`,
`npm run build`. Slice end: `npm run lint`, `npm run electron:build`, `npm run electron:smoke`
only if no `Deck Dev` / `electron:dev` process is running (else unrun with reason). Plus a
gallery screenshot of the `navigation` section beside `shots/p1-d.png`, saved under the
session scratch dir (never in the repo), described in the handoff.

**Done.** Tasks ticked, gates reported, CHANGELOG Unreleased bullet amended, spec row 3b
`Done`, handoff written. Slice 4's plan already exists; do not start it.

## Target look (mock D)

- **Row**: no fill at rest; hover is `--state-hover-bg`; the focused row keeps DL-27.22's
  inverted fill (mock `.row.sel`). Radius 6px, min-height ≈ 30px, padding ≈ 5px 9px, gap ≈ 11px
  between logo and text.
- **Two lines always**: line 1 = task label (tab name → first prompt → agent label),
  weight 500, ellipsis. Line 2 = **CLI display name · status**, `--type-meta`,
  `--text-muted`, ellipsis. Status = the newest sentence (DL-27.15) when there is one, else the
  state word: `Working`, `Needs you` (or the contract detail, e.g. `Approve command`),
  `Failed`/`Exited N`, `Finished`, `Ready` (idle), `No signal` (unknown confidence),
  `Ended`. When line 1 already is the agent label, line 2 starts at the status
  (no "Claude · Claude").
- **No model pill** on the row; the model moves into the row's tooltip (`title`) after the
  agent label. Working keeps its trailing bars (DL-27.25 motion exception); close keeps its
  hover/focus cell.
- **No project outline**: drop the active cluster's `--hair-strong` frame; the project header
  stays as is (`N need you` in `--status-unread`, `--red` when any failed — already shipped,
  check it matches mock `.proj-h .need`).
- **Checkout label line**: mock `.tree-co` — muted text, current checkout in
  `--text-primary`, `+` shown on hover/focus only.
- Badge + quiet logos unchanged (DL-27.21).

## DL text (approved)

Amend DL-27.2 (append):

> **Amended 2026-10-07 (owner): on the Electron rail tree the status word returns as text.** A
> session row's second line is the CLI name · the newest turn, or the state word when there is
> no turn yet (`Working`, `Needs you`, `Failed`, `Finished`, `Ready`, `No signal`, `Ended`).
> The leading mark stays the only painted state signal; the word is text, not a second mark.

Amend DL-27.28 (append):

> **Amended 2026-10-07 (owner): rows are flat.** No fill at rest — hover wash only, and the
> focused row's DL-27.22 fill. Every session row is two lines (DL-27.2 amended); the model
> pill leaves the row for its tooltip.

Amend DL-27.25's 2026-10-04 "framed as a whole" clause (append):

> **Withdrawn 2026-10-07 (owner):** the focused project carries no outline on the tree
> (DL-27.28); the current checkout's label line and the focused row mark where you are.

## Tasks

### 1. Row text model (feat(rail))
- [x] Line-2 builder in `agent-rail-card-model.ts` beside the slice-3 label code: CLI display
  name · (sentence ?? state word); state words from the rail's `RailState` + confidence; the
  contract detail (`RailPaneRow.detail`) wins for `asked` when present. Pure; unit tests for
  every state, the agent-label dedupe, and a sentence beating the state word.

### 2. Flat two-line row (feat(rail))
- [ ] `worktree-card-row.tsx`: always render two lines; remove the model pill element; model
  into `title`. Accessible name unchanged in content order (label, agent, state).
- [ ] `04c-rail-worktree-card.css`: remove the rest fill, keep hover and focused fills; spacing
  per Target look. Cite DL-27.28/27.2.
- [ ] Update `worktree-card.test.tsx`, `agent-rail.test.tsx`, `windows-weights.test.ts`,
  gallery specimens rendering `WorktreeCard`.

### 3. No project outline, label line polish (feat(rail))
- [ ] Remove the active cluster outline (`04c…:181-197`); label line per mock `.tree-co`;
  confirm header `need you` styling against mock `.proj-h .need`.

### 4. Rule text and docs (docs(design-language))
- [ ] Apply the DL text; update `docs/internals/agent-rail.md` where it describes row text,
  pills or the outline.

### 5. Slice end (docs(changelog))
- [ ] Gates + gallery screenshot comparison; amend the Unreleased rail-tree bullet in
  `CHANGELOG.md` (flat two-line rows, status words); spec row 3b `Done`; push.

## Handoff
- 2026-10-07: plan written and approved in one turn after the owner reported the shipped tree
  "does not look like the mock"; gallery screenshot at `f1d9e362` showed filled one-line rows,
  model pills and the project outline. No code yet.
- 2026-10-07 task 1 done, `6068bdef`. `stateWord` + `secondLine` in `agent-rail-card-model.ts`;
  `RailPaneRow.exitCode` added so `ended` can read `Exited N`. Gates: `npm run build` passed
  (`built in 35.24s`); `npm test` 2 failed / 11089 passed — all red attributed: 8 files + the
  `ipc-contract.test.ts` under `.claude/worktrees/laughing-shamir-104b50/`, and
  `verify-electron-monaco-smoke-package.test.ts` (known flake), which passed on rerun (8 tests).
  Decided alone: precedence is sentence > contract detail > state word (the plan lists the
  detail among the state words, so a sentence still wins); `No signal` only for an idle pane
  with `unknown` confidence (every non-contract agent's fresh pane); a silent row's agent word
  carries the checkout ordinal (`Claude 2 · Ready`) since the state word can no longer take it.
- 2026-10-07 tasks 2–5 done: `e4e0e2b3` (flat two-line row, model to tooltip, windows-weights
  pill selector removed), `9b0c9eb3` (outline + data-active gone, `+` hover/focus only),
  `51626709` (row name `--type-body`, status `--type-meta`, tree guide hairline),
  `137540e1` (DL-27.2/27.25/27.28 text + `agent-rail.md`), changelog + spec row 3b Done. Pushed.
  Gates at slice end: `npm test` 1 failed / 11091 passed — the failure is
  `.claude/worktrees/laughing-shamir-104b50/scripts/ipc-contract.test.ts` (attributed, with the
  7 other files there); `npm run build` passed; `npm run lint` exit 0 (warnings only,
  pre-existing max-lines); `npm run electron:build` exit 0; `npm run electron:smoke` UNRUN —
  the owner's `electron:dev` (pid 63298) is running.
  Gallery: `?section=navigation` renders the legacy Tauri rail unless `__TAURI_INTERNALS__` is
  swallowed (init script, scratch `shoot-rail.mjs`); with it the tree specimen matches mock D
  on: no row fill, no pills, no project outline, two lines per row with status words, muted
  checkout labels with the current one in ink, guide hairline. Still differs: logos are 14px
  (mock 16px, tied to the 14px glyph track DL-27.23 and `--asr-worktree-inset`), project
  header title reads `--text-muted`-ish where the mock's is full ink (plan: header stays),
  `N need you` is weight 560 where the mock's is 400. No focused (inverted) row in the seed,
  so that fill was not seen. Light theme not shot.
  Decided alone (more): tree guide hairline added (in the mock, not in the plan's Target look);
  `+` hidden until hover/focus per Target look; `data-active` on the cluster deleted (no CSS
  or test read it); header padding no longer differs for the active cluster.

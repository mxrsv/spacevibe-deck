## Context

See `proposal.md` — Why. Only the mechanics that shape the approach are here.

**Where the agent group goes.** `agentOptions`
(`src/lib/agent-catalog.ts`) pushes a built-in **only when discovery returned a
path for it**; a built-in that was not detected is not emitted as
`missing: true`, it is not emitted at all. `App` then filters what is left with
`.filter((agent) => !agent.missing)` (`src/ui/app.tsx:1631`), so with a probe
that has not landed or that failed, `railCardActions.agents` is `[]`.
`actionGroups` ends with `.filter((rows) => rows.length > 0)`
(`src/ui/worktree-card-menus.tsx`), which drops an empty group with no trace —
the menu renders as if agents were never part of its design. Whether the
owner's screenshot caught a cold probe, a failed probe or a browser dev run is
not established, and the fix does not depend on it: the menu must be able to
say which of those it is.

The precedent already exists one surface away. `agentsProbed`
(`src/terminal/agent-detection-store.ts`) is the third state between "no agent
is installed" and "we have not looked", and `launcher-fields.tsx` takes it as
`agentsResolved` precisely so the launcher does not tell the user "No agent is
installed" about a machine it has not examined.

**Where the name repetition comes from.** `buildAgentRail` sets a checkout's
`name` to `workspaceLabel(worktree.path)` — the basename of the checkout's own
path — while a cluster's `project` is the repository's name. For the primary
checkout those are the same string by construction. Four call sites print it:
`CardHead`, `BareCheckout`, the menu head, and `whereOf`
(`src/ui/worktree-card-row.tsx`), which composes `project · name · branch` and
therefore feeds the duplication into every accessible name and tooltip.

**Constraints.** DL-27.25 states "the head states checkout plus branch", so
changing it is a fork under `AGENTS.md` ("a rule in `docs/DESIGN-LANGUAGE.md`").
DL-19.7 ("a control the host cannot wire is omitted, never shown inert") is not
what an unanswered probe is: pending is not "cannot". DL-14.1 confines icons to
`@phosphor-icons/react` at `DeckIcon`'s weight, so swapping two glyph names is
styling within the current rules, not a fork. `CardActionsMenu`'s roving focus
collects `querySelectorAll("button")`, so anything non-actionable added to the
menu must not be a `<button>`.

## Goals / Non-Goals

**Goals:**

- One rule, in one pure function, decides how a checkout is named — used by the
  card head, the headless row and the composed location string alike.
- The actions menu's agent group is always accounted for: offered, pending, or
  stated as empty with a way out.
- The menu's chrome shrinks to rows, one scope line and its accessible name.

**Non-Goals:**

- Root-causing why discovery was empty in the owner's session. The third state
  makes any of the three causes legible; hunting the specific one is separate
  work.
- Any change to `RailWorktreeGroup.name`'s meaning. It stays "the basename of
  the checkout's own path" — a fact, not a label.
- Reviving the 2026-08-16 rail spec's §2.1 ("worktree named only when it is not
  primary"). The primary card is still drawn, still labelled and still carries
  its strip, `+` and menu; only the word in its name slot changes.
- Tauri. `AgentRail` routes Tauri to `RepositoryRail`, which has no card.
- New IPC, new settings fields, or any R4 seam.

## Decisions

### D1. The agent group carries a third state, and it is data, not a guess

`CardActions` gains `agentsResolved: boolean`, mirroring `agentsProbed.value`
from `App`. `actionGroups` then emits one of three first groups:

| `agentsResolved` | `agents` | First group |
| --- | --- | --- |
| `false` | any | one **note** row: agents are still being discovered |
| `true` | non-empty | one row per agent, as today |
| `true` | empty | one **action** row: no agent available → opens Settings → Agents |

The note row is a `<p class="asr-act__note">`, not a `<button>` — the menu's
roving focus would otherwise land on a control that does nothing. The empty row
IS a button and joins the roving focus naturally; routing it to Settings is the
2026-08-19 precedent (DL-27.18/DL-29.8: the quick picker's missing row "opens
Settings instead of spawning `command not found`").

`agentGroups` stays pure over `(actions, group)`, so all three shapes are
assertable without mounting the menu — the property the existing
`worktree-card-menus.test.ts` already relies on.

**No new cache, but the menu must re-prime on open.** Discovery is already
cached: `ensureAgentsDetected` serves `detectedAgents` from an in-memory,
window-scoped store, revalidates behind a 30s window, joins a probe already in
flight, and — the part that matters here — **does not stamp the cache on
failure, so the next caller retries instead of inheriting it**. The card menu
does none of that today: it reads `detectedAgents.value` passively, so a boot
probe that failed is never retried by anything the user can reach from the
rail. Quick Launch already calls `ensureAgentsDetected` on open for exactly
this reason. The menu does the same on open — a warm cache resolves in the
same turn and costs nothing, a stale one refreshes behind, and a failed one
gets a second chance without the user going to Settings.

Persisting the list to disk is deliberately NOT done: a path written to disk is
wrong the moment a CLI is moved or uninstalled, which is the reasoning
`agent-detection-store.ts` already records for itself.

*Alternative considered:* keep the DL-19.7 omission and fix discovery instead.
Rejected because it leaves the menu unable to distinguish "nothing installed"
from "not looked yet" — the exact defect the launcher already fixed — and
because the cause is unproven.

### D2. The head block is deleted, and the group separator moves with it

`.asr-act__head`, `.asr-act__for`, `.asr-act__scope`, `.asr-act__branch` and
`.asr-act__badge` go from both `worktree-card-menus.tsx` and
`src/styles/04d-rail-card-menus.css`. Two consequences that must be handled in
the same step:

1. Every group is currently preceded by `<div class="asr-pop__sep" />`. With no
   head above it, the first group's separator becomes a stray hairline across
   the menu's top edge. The first group renders **without** a leading
   separator.
2. `Primary` / `Worktree` was stated only here. The words are not lost: the
   card head's badge states one of them wherever the branch is not the fact
   that slot should spend itself on (D3). In the ordinary secondary case the
   badge keeps stating the branch and the role is carried by position —
   DL-27.23 already puts the primary checkout first, unconditionally.

   **Amended while implementing (2026-08-30):** this said `.asr-act__badge`'s
   accent mix moved onto the card with the words. It does not. The card's badge
   already owns a surface for that slot (`--tone` at 8%, `--text-muted`), a
   role word and a branch answer the same question about the same slot, and an
   accent pill on every project's primary card is a louder change than the one
   being made — it would also fight `.asr-card[data-active] .asr-card__badge`'s
   green. The role badge takes the card's existing surface and differs only
   structurally: no glyph track, symmetric padding in place of the 4px/5px
   asymmetry that existed to make room for the glyph. The menu's own accent
   badge is deleted rather than relocated.

Placement needs nothing: `useSurfacePlacement` measures the surface after mount,
so a shorter menu re-clamps on its own. The `role="menu"` `aria-label` stays,
which is what keeps the subject stated for a screen reader (spec: "A screen
reader still knows the subject").

### D3. Naming is one pure function over the group, not a new model field

Add to `src/ui/agent-rail-card-model.ts` two pure functions — the label and
the badge, because deciding them apart is what let the duplication back in:

- `checkoutLabel(group)` → `group.primary ? group.branch : group.name`
- `checkoutBadge(group)` → one of
  - `{ kind: "role", text: "Primary" }` when `group.primary` (the label is
    already the branch)
  - `{ kind: "role", text: "Worktree" }` when the label equals `group.branch` —
    a secondary worktree whose folder is named after its branch, which is
    exactly what `git worktree add ../fix-login fix-login` produces and what
    this repository's own sibling checkout looks like
  - `{ kind: "branch", text: group.branch }` otherwise

`CardHead` and `BareCheckout` render `checkoutLabel` in the name slot and
`checkoutBadge` in the trailing slot; a `branch` badge keeps its `GitBranch`
glyph, a `role` badge is the word alone. Keying the primary case on
`group.primary` rather than on `name === project` keeps the rule independent of
two folders that happen to share a basename, and the model already carries the
flag; keying the collision case on the LABEL rather than on `name` is what
makes the rule "no slot repeats another slot" hold for every combination
instead of only the one the owner reported.

*Alternative considered:* rewrite `name` in `buildAgentRail` for the primary
checkout. Rejected — `name` is documented as "always the basename of the
checkout's own path, a different fact from `branch`", and four readers plus the
gallery depend on that. A label is a display concern; overloading the fact
makes "which folder is this" unanswerable.

*Alternative considered:* `labelled: false` for a single-checkout repository.
Rejected outright — that routes the group to `FlatEntries`, which deletes the
card box, the strip, the `+` and the actions menu. It would remove far more
than the repeated word.

### D4. `whereOf` drops any segment it has already said

`whereOf` becomes: build `[project, checkoutLabel(group), group.branch]`, drop
each segment equal to one already kept, join with ` · `. Primary yields
`spacevibe-board · main`; a secondary worktree still yields
`spacevibe-board · rail-worktree-card · feat/rail-card`. One function, so the
card's tooltips, every `aria-label` on the card and in both menus, and the
menu's own accessible name all inherit the fix.

### D5. The two glyphs are chosen by eye, in the gallery, before they ship

The owner flagged `New split here` (`ColumnsPlusRight`) and
`Create branch from here` (`GitBranch`). `GitBranch` is the same picture as the
card's own branch badge, and `ColumnsPlusRight` reads as adding a column of
chrome rather than splitting a pane. Candidates, all present in the installed
package so none needs a new import source:

- **split**: `SquareHalf`, `SquareHalfBottom`, `Layout`, `ColumnsPlusRight`
  (incumbent, kept in the comparison so "no change" stays choosable)
- **branch**: `GitFork`, `ArrowsSplit`, `Path`, `GitBranch` (incumbent)

They are drawn as a gallery specimen at the real 18px glyph track against the
real menu rows, and the owner picks — the standing preference in this repo is
to draw visual candidates rather than describe them. `Open in Finder` and
`Open terminal here` are not in scope; the owner did not flag them.

## Risks / Trade-offs

- **The probe may be genuinely broken on this machine** → the pending row would
  then sit there forever, which is a worse-looking bug but an honest one; the
  empty-after-probe row routes to Settings → Agents, where the existing Refresh
  is the way out. Fixing discovery itself stays separate work.
- **`Primary` / `Worktree` as a badge word may read as noise once seen** → it
  is one word in a slot the branch vacated, and it carries the fact the deleted
  menu head used to state. If the owner drops it at eye review,
  `checkoutBadge` returning nothing for its two `role` cases is the whole
  revert — the `branch` case is untouched by that.
- **Tests assert the old name** → `agent-rail.test.tsx`,
  `worktree-card.test.tsx` and `worktree-card-menus.test.ts` read head text,
  `whereOf` output and the menu's head. Every one of them is an intended
  assertion change, not a fix-the-test; each must be re-read rather than
  re-run-until-green. Note that `agent-rail.test.tsx` was already flagged as
  asserting a strip shape the 2026-08-27 change replaced, so it may be red
  before this change touches it.
- **A DL rule moves, so `AGENTS.md`'s fork queue and `docs/DESIGN-LANGUAGE.md`
  must move with it** → DL-27.25's "the head states checkout plus branch"
  amendment is recorded in the same task, per R2 ("design language is
  executable policy").
- **This repo now has two planning homes** — `openspec/changes/` beside
  `docs/specs/` + `docs/plans/` — and `AGENTS.md`'s D3 list does not mention
  `openspec/`. Accepted for this change on the owner's answer; if OpenSpec
  stays, the convention needs recording in `AGENTS.md` as its own step.
- **No host evidence exists for the surface being edited.** The 2026-08-27 card
  work shipped with "no `npm test`, no typecheck, no build, no host pass"; this
  change lands on top of that, so its verification cannot lean on anything
  underneath it.

## Migration Plan

None. Nothing here is persisted, versioned or serialized: the naming rule is a
render-time function, the agent group reads a live signal, and the removed head
was markup. Rollback is reverting the commit; the `Primary` badge alone reverts
by `checkoutRole` returning `null`.

## Open Questions

- Which glyph wins for each of the two rows — deferred to the gallery pass in
  `tasks.md`, which is where the owner picks. The task list, the specs and the
  approach are identical whichever candidate wins.

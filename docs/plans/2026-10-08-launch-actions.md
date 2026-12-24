# Launch actions — parallel delivery (umbrella plan)

Record: Active umbrella plan — **Approved 2026-10-08** (owner: "follow your rec"; U0–U2 and every
wave-1 batch as recommended). **Owner amendment, same day: speed first, review at the end.**
Package sessions stop before the merge queue (see "Review before merge"); the lead reviews,
then runs the queue.
Spec: [launch actions](../specs/2026-10-08-launch-actions.md), section Work packages, which
owns the package list, the dependencies, the write sets and the touch points.
Canonical path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-08-launch-actions.md`
(gitignored; every package session reads it here by absolute path).
Base revision: `origin/main` at or after the `docs(spec): split launch actions into parallel work packages` commit (`75f21ed2`, pushed 2026-10-08).

This plan holds only what every package shares: where each package runs, how it merges, the
gates, the hard stops and the hotspot rules. Package plans add their own facts, tasks and
approval items and link back here. They never restate this contract.

## Packages and waves

| Pkg | Wave | Plan | Worktree slug | Branch |
| --- | --- | --- | --- | --- |
| A | 1 | [launch-create-row](2026-10-08-launch-create-row.md) | `launch-create-row` | `feat/launch-create-row` |
| B | 1 | [launch-page-context](2026-10-08-launch-page-context.md) | `launch-page-context` | `feat/launch-page-context` |
| E | 1 | [launch-retire-legacy](2026-10-08-launch-retire-legacy.md) | `launch-retire-legacy` | `refactor/launch-retire-legacy` |
| B2 | 2 | drafted by the last wave-1 package to merge | `launch-page-create` | `feat/launch-page-create` |
| C | 2 | drafted by package B's session after it merges | `launch-page-details` | `feat/launch-page-details` |
| D | 3 | drafted by package B2's session after it merges | `launch-no-tab` | `feat/launch-no-tab` |

**Wave 1 runs three sessions at once**, one per package, started by the owner or a lead
session. Each session is pointed at its package plan and at nothing else. A lead session
starts and watches the packages; it does not edit code.

**Drafting the next wave.** A session that merges a package and finds it is the last one its
next-wave package was waiting for drafts that package's plan, using this contract, for owner
approval. It does not start that package's code.

## Shared Operating contract

**Decided — do not re-ask:**
- spec decisions 1–13;
- this contract once U0–U2 are ticked;
- a package plan's approval items once ticked.

**Decide alone, then record** each in the package plan's handoff under "Decided alone",
one line with the reason. Never write "Needs owner decision" for these:
- names of new files and components (F-rules);
- CSS structure inside the DL scales;
- test shape;
- the order of commits inside a task;
- deleting code the package leaves without callers inside its write set.

**Hard stops — for every package, in addition to its own:**
1. **R4 outside a declared touch point.** The change would touch PTY ownership, process
   classification, the window coordinator, tab materialization, pane layout or close/quit
   coordination anywhere the spec's touch points do not name. A named R4 touch point
   (E's `newTab` line, C's `launchAgentAtTarget` override, D's launch target) changes only
   as its plan says.
2. **Another package's write set.** The change edits a file in another same-wave package's
   write set, or a touch point outside the place named for this package.
3. **A DL rule outside the approved text**, or the DL test passes only by deleting a
   `**DL-N.M**` marker.
4. **A red gate this package caused** that cannot be fixed inside it. A red gate from
   another package or session is attributed in the handoff, not fixed.
5. **At the start:** a package this one depends on is not `Done` on `origin/main`, or the
   worktree cannot be created (U0). Record it in the handoff and end.

On a hard stop: commit what is green on the branch, write the blocker and two or three
options with a recommendation in the package's handoff, and end the session. Do not wait
mid-task.

**Where each package runs:**
- Create the worktree:
  `git worktree add ../../spacevibe-deck-worktrees/<slug> -b <branch> origin/main`, run
  `npm install` inside it, and work only there.
- The implementing agent is Sonnet.
- The primary checkout is never edited. Its uncommitted files and its local `main` (which
  has diverged from origin) belong to other sessions; nothing is ever pushed from it.
- `docs/specs/2026-10-05-terminal-performance.md` belongs to another session.

**Commits:**
- One per task: `git add -- <new>`, then `git commit -- <paths>`, with a conventional scope.
- Never `git add -A`, `-a`, `stash`, `reset` or `clean`.

**Review before merge (owner amendment, 2026-10-08).** A package session does every task
and the merge gates on its branch, rebased on `origin/main`. It then **stops before merge
step 4**: no `CHANGELOG.md`, no spec row, no push, and the worktree stays. Its handoff
ends with "ready for review" and the branch head. The lead reviews all wave-1 branches
together and then runs steps 4–7 for each, one at a time. The step 1 lock still guards the
rebase.

**Merge queue — one package merges at a time:**
1. Take the lock: `mkdir /tmp/deck-launch-actions-merge.lock`. If it already exists,
   another package is merging. Keep working, or wait, and try again later; never delete
   another package's lock.
2. `git fetch origin`, then `git rebase origin/main`. Resolve conflicts in touch points
   keeping the other package's behaviour. If that cannot be done, it is hard stop 4.
   A conflict in the spec's Work packages table or in `CHANGELOG.md` is expected (the rows
   sit side by side): keep both sides. It is never a hard stop.
3. Re-run the per-task gates on the rebased tree.
4. In one `docs(changelog)` commit, add the `CHANGELOG.md` Unreleased entry and set the
   package's row in the spec's Work packages table to `Done` with date and commits.
5. `git push origin HEAD:main`. If the push is rejected, go back to step 2.
6. Release the lock (`rmdir`), then `git worktree remove` and delete the branch.
7. Write the handoff in the package plan.

Approving this umbrella and a package plan authorizes that package's push to `origin/main`.
No tag, release or version bump.

**Gates — approving a package plan is the request to run them:**
- **After every task:** `npm test`, `npm run build`.
- **At merge, in addition:**
  - `npm run lint`;
  - `npm run electron:build`;
  - `bash ~/.claude/scripts/docs-anchors.sh`;
  - `npm run electron:smoke`, only while holding the Electron lock
    (`mkdir /tmp/deck-electron.lock`, released after) and with no Deck Dev running:
    `pgrep -f electron-dev-watch.mjs` and `pgrep -f "Deck Dev"` both print nothing.
    Otherwise it is unrun, with the reason.
- **One Electron at a time** across every checkout: `electron:dev` and `electron:smoke`
  both take the Electron lock. Packages verify UI through the gallery
  (`npm run prototype:gallery` on a free port) instead.
- **Locks hold a note:** whoever takes a lock writes `<pkg> <ISO time>` into
  `<lock>/owner`. A lock whose holder's plan handoff shows the session ended (or whose note
  is older than two hours with no new commit on that branch) is stale. The owner or the lead
  removes it; a package session never does.
- **Screenshots** go to the session scratch dir, never the repo, and are described in the
  handoff.
- **Reporting:** each gate is passed, failed or unrun, with its last output lines.
- **Known flakes:** attribute and rerun once — the `search-bar` timeout, `prompt-popover`
  "Errors 1", the `codex-integration` EPIPE and the `verify-electron-monaco-smoke-package`
  "kill EPERM". Files under `.claude/worktrees/` belong to another session.

**Hotspot files that several packages touch:**
- **`src/ui/app.tsx`:** edit only the functions or blocks the spec names for the package.
  No drive-by reformatting, and no moving code around in it.
- **`docs/DESIGN-LANGUAGE.md`:** edit only the rules the package's approved DL text names.
  Ledger rows ("Chưa khớp thực tế") are appended, never reordered.
- **`CHANGELOG.md`** and **the spec's Work packages table** change only in merge step 4.
- **`docs/internals/*`:** edit only the section that describes the package's surface.

**Done, per package:**
- every task ticked and the merge gates reported;
- merged through the queue;
- spec row `Done`;
- the DL ledger row added as `building` where the package changes a shipping surface
  (native walk owed);
- handoff written;
- the next-wave plan drafted if this package was the last one it waited for.

## Approve with this plan

- [x] **U0. Worktree count for the waves.** AGENTS.md keeps at most three worktrees alive.
  Three are alive now:
  - `.claude/worktrees/laughing-shamir-104b50`: 0 commits ahead of `origin/main`, clean, so
    removing it loses nothing;
  - `release-train`: 6 commits ahead of `origin/main`, clean;
  - `review-fixes-2026-09-29`: 0 ahead, but 14 uncommitted files.

  Wave 1 needs three more. Options:
  - (a) the owner removes `laughing-shamir-104b50`, and allows up to five worktrees while
    wave 1 runs, back to three once wave 1 has merged;
  - (b) the owner clears enough old worktrees that three remain free;
  - (c) wave 1 runs one package at a time, which loses the parallelism.

  Recommended: **(a)**. The agent does not remove another session's worktree.
- [x] **U1. Merge order inside a wave is first come, first served** through the lock. The
  alternative is a fixed order E → A → B (smallest first). Recommended: **first come**. The
  write sets do not overlap, so order matters only for touch-point rebases.
- [x] **U2. Next-wave drafting is done by the merging session**, as written above, instead of
  by a separate planning session. Recommended as written.

## Handoff

- 2026-10-08: umbrella drafted with the spec's Work packages (`docs(spec)` commit on
  `origin/main`). Wave-1 plans A, B and E are drafted. No code. Waiting on the owner: U0–U2
  and each wave-1 plan's batch.
- 2026-10-08 (lead): owner approved U0–U2 and the A, B, E batches as recommended, then
  amended: speed first, packages stop before merge step 4, review at the end. The spec
  split is on `origin/main` as `75f21ed2`. U0: `laughing-shamir-104b50` was removed by the
  lead after checking it was clean, 0 commits ahead and no process held it as cwd; its
  branch `claude/laughing-shamir-104b50` is kept. Up to five worktrees while wave 1 runs.
  Wave 1 launched as three Sonnet subagents (A, B, E) in parallel.
- 2026-10-08 (lead): wave 1 merged — E `dc3abba6`, A `9e787248`, B `e5d01b5f`, each after a
  read-only review with Electron E2E (A, B) and a Sonnet fix pass. Primary checkout's local
  `main` reconciled with origin (owner approved): peer rail WIP saved in
  `backup/rail-wip-2026-10-08`, `git rebase origin/main` (the feedback session's local-only
  commit replayed on top). Next: wave 2 (B2, C) plans to draft for approval.

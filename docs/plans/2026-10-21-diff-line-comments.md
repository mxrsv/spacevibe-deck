# Diff line comments to a running agent

Record: Active task plan — approved by the owner 2026-10-21 ("approve": CHG5 reversal, gated
auto-submit, new-agent target out of scope, ranking 1 > 3 > 2)
Started: 2026-10-21
Base revision: `main` `8a7ff488` (primary checkout holds another session's uncommitted
`.gitignore`, `package.json`, `docs/ui-system-proposal.md`, `marketing/flythrough/`; none overlap).
Spec: [Diff line comments to a running agent](../specs/2026-10-21-diff-line-comments.md) (DLC1–14).

## Requirements reference and delivery scope

This slice delivers DLC1–14 of the spec: comment from the diff column into an agent pane that
already runs in the diff's checkout. Out: new-agent target, GitHub, batching (spec Out of scope).

## Scout decide (2026-10-21)

Source: scout digest of a reference app, kept in the session scratchpad under
`~/scratch/spacevibe-deck/` (source-available; ideas only, nothing copied). Deck citations
below were read by the deciding session or by a read-only subagent; every subagent citation
used here was spot-checked against the file on 2026-10-21. Monaco selection APIs are inferred
(no use in the repo yet).

| # | Candidate | Target today | Delta | Cost / risk | Verdict |
| - | --------- | ------------ | ----- | ----------- | ------- |
| 1 | Diff-line comment → agent | Diff is one read-only Monaco, no gutter menu (`src/files/ui/diff-editor.tsx:1-18`, `:108`); CHG5 forbids typing into panes (`docs/specs/2026-10-10-explorer-and-changes.md:87-88`). Delivery exists: `injectIntoPane` pastes (bracketed via xterm), then a separate `\r` after fresh `pty_info` + attention-revision gate (`src/terminal/tab-manager.ts:2119-2175`, gate `src/prompts/inject.ts:50-65`); sanitizer `src/lib/terminal-paste.ts:8-14`; no delay, `busy` instead of queue (`tab-manager.ts:2124-2127`) | Located feedback in one action instead of retyping path + lines | Renderer only; R4 seam (`tab-manager.ts`); CHG5 reversal; no PTY/DL-invariant fork. New-agent half blocked by `TASK_PROMPT_STAGING_ENABLED=false` (`src/terminal/task-prompt-send.ts:108`) and `COMMAND_SAFE` no-quotes (`src/launcher/compose-launch-command.ts:23-27`) | **adapt** — existing pane only; delivery reuses `injectIntoPane` plus process check, 500 ms and a queue |
| 3 | Read-only PR + checks via `gh` | Only `gh` use is the star button: `execFile`, 8 s, all failures → `unavailable` (`electron/github-star.ts:25-37`, `:83-107`); no upstream/ahead read (`electron/git/changes.ts:418-431` parses oid/head only); branch shown in rail row (`src/ui/worktree-card.tsx:186-197`) | PR state + CI aggregate beside each worktree, no browser trip | New main module + rail badge; no fork unless Octokit (dependency) or a new status colour (DL §2). Prefer events over a periodic sweep, as CHG3 does for Changes: refresh on the refs watcher (`electron/git/changes-watch.ts`) + focus; plain backoff, not a stderr-regex breaker | **adapt** — second slice |
| 2 | Worktree setup/teardown/run + trust gate | Create = `git worktree add` via `execFile` 60 s (`electron/git/worktree.ts:17-19`, `:92-117`), then "Created … Nothing was started." (`src/ui/rail-worktree-form.tsx:114`); no remove flow; no repo config, no `.worktreeinclude` copy; Deck runs no repo-supplied command today | Ready-to-run worktree (env files, deps) | Runs repo-supplied code → W9 security + trust store (config hash per repo) + Windows PowerShell; worktree flow sits under the timed-out-worktree trap (`docs/internals/traps.md` Data and contracts). **Owner approval required** | **adapt, third** — setup only. Teardown: skip (no remove flow; a new destructive flow). Run: skip (dev-server spec never starts servers) |
| — | Hook normalizer comparison | Guard: exact script path + pane/token/port (`electron/agent-hooks/claude-user-settings.ts:18-25`); token-authenticated loopback post (`electron/agent-hooks/hook-request.ts:141-179`); nested/mismatch drops in wrapper, script and renderer; session generations (`hook-request.ts:280-296`); `curl -q --noproxy '*' -m 2` (`electron/agent-hooks/claude-hooks-file.ts:112`) | Deck is equal or stronger on every axis; `-m 2` total already bounds connect | — | **skip** |

Item 2 exit code: only a main-process `spawn` (template `electron/git/clone-job.ts:176-187`,
idle timer + `killTree`, login-shell env as in `electron/agents.ts:190-212`) observes it
without a fork. A one-shot PTY via `ptyExit` (`electron/pty/manager.ts:125`) needs
`SpawnOptions` widened (`electron/pty/spawn.ts:16-20`) — PTY fork; OSC 133;D is not parsed
(`electron/shell-integration.ts:120-121`). Precedent: launch-actions Decision 7 turned down
PTY-watched exit codes as a fork (`docs/specs/2026-10-08-launch-actions.md:65-66`). A no-execution
first step — honouring `.worktreeinclude` when Deck creates a worktree — needs no trust gate.

Hook hypotheses (unverified, not in this plan): a late post after `SessionEnd` is accepted as a
"first" event because `current` resets to `null` (`hook-request.ts:292-294`) — check with a unit
test posting after `SessionEnd`; `.deck-hooks.lock` is never stolen by design
(`claude-user-settings.ts:135-137`) — check whether a crash between open and unlink leaves
registration disabled until removed.

Ranking reason: 1 reuses shipped delivery and touches no fork; 3 is read-only and fork-free;
2 runs repo code and needs a trust design, so it goes last despite high value.

## Approach

- **Pure core** `src/files/changes/diff-comment.ts` (new): `commentLocation` maps a side +
  selected line range + Monaco line changes (`ILineChange[]`, inferred API) to
  `{ path, from, to, suffix }`; `formatComment` builds the DLC4 line through `stripAnsiSequences`
  (`src/lib/strip-ansi-sequences.ts:11`) then `sanitizeTerminalPaste`, collapsing newlines.
- **Delivery**: widen `injectIntoPane` opts with optional `expectedProcessId` and
  `submitDelayMs`; defaults keep Prompt Board / Agent Board behaviour byte-identical. With
  `expectedProcessId` it checks fresh `pty_info` before pasting and reuses
  `sameTaskPromptTarget`'s agent + processId comparison (`tab-manager.ts:1735-1745`) before
  Enter. A per-pane promise chain in the comment controller serializes sends (DLC11) instead
  of surfacing `busy`.
- **Targets**: derive candidates from the rail's checkout grouping (`RailWorktreeGroup`,
  `src/ui/agent-rail-card-model.ts:60`) for the diff root in `DiffSelection.root`
  (`src/files/changes/diff-selection.ts:16-23`);
  remembered pick is a window-scoped signal keyed by checkout (R5).
- **UI**: Monaco stays read-only. Read the selection from the modified/original editor
  (inferred API), register the chord in `src/terminal/action-registry.ts`, and render the
  composer chosen from 2–3 gallery specimens (inline view zone under the selection vs anchored
  widget vs column footer).
- Rejected: batching comments (owner's core asks for serialized single sends); typing the
  comment as the launch command's argument (breaks `COMMAND_SAFE`).

## Tasks

- [x] **T0: Record the decision** — `3f913992` on `origin/main`
  - Files: `docs/specs/2026-10-10-explorer-and-changes.md` (Purpose `:22`, CHG5 `:87-88`, Out of
    scope `:259-265` → link the new spec), `docs/specs/2026-10-21-diff-line-comments.md` (status Approved)
  - Verify: links resolve; commit both specs `docs(specs): …` with `git commit -- <paths>`
- [x] **T1: Location + payload core** — `d5c96b6f` on `worktree-diff-line-comments`
  - Files: new `src/files/changes/diff-comment.ts`, new `diff-comment.test.ts`
  - Verify: `npx vitest run src/files/changes/diff-comment.test.ts` → DLC3–5 cases from the
    spec's Acceptance pass
- [x] **T2: Delivery** — `f00b0447`. `InjectOptions` gains `expectedProcessId` / `submitDelayMs`; new outcome `"stale"`; `diff-comment-sender.ts` serializes per pane
  - Files: `src/terminal/tab-manager.ts` (`injectIntoPane` opts), `src/prompts/inject.ts` if the
    process check lands there, tab-manager tests; new controller under `src/files/changes/`
  - Depends on: T1
  - Verify: tests for binding lost before paste, during the 500 ms (fake timers), working agent,
    two rapid sends; existing Prompt Board / Agent Board inject tests unchanged and green
- [x] **T3: Targets** — `1bf2cd57` (`diff-comment-target.ts`: candidates from `RailStreamGroup[]`, remembered picks, fresh process capture)
  - Files: new target helper beside the controller; tests incl. nested worktree
  - Verify: DLC6–7 cases pass
- [~] **T4: Composer specimens** — built as gallery section `diff-comment` (A inline / B anchored / C footer); waiting for the owner's pick. Screenshots: `~/scratch/spacevibe-deck/dlc-shots/`
  - Files: `src/gallery/sections/` (new specimen), no new tokens
  - Verify: `npm run prototype:gallery` screenshots to scratch; owner picks one
- [ ] **T5: Wire into the diff column**
  - Files: `src/files/ui/diff-editor.tsx`, `src/files/ui/diff-column.tsx`, new composer
    component, `src/terminal/action-registry.ts`, matching tests
  - Depends on: T1–T4
  - Verify: diff-editor / diff-column tests (Esc order DLC13, no composer for binary);
    `scripts/check-changed.sh`; `scripts/` + `src/styles/` suites; isolated-userData screenshot
    → owner eye approval before the UI commit
- [ ] **T6: Docs**
  - Files: `docs/user/getting-started.md:130` paragraph, `docs/user/keyboard-shortcuts.md`,
    `marketing/landing-prototype/docs/translations/vi/` same guides, then
    `npm run docs:translations -- --stamp vi/<guide>`
  - Verify: `npm run build:landing` resolves guide links; `CHANGELOG.md` entry at merge time
- [ ] **T7 (on request): real TUI check** — a Claude Code and a Codex pane each receive and
  submit a comment (`test-deck-app` recipe).

## Verification evidence

- T0: every relative `.md` link in both specs and this plan resolves (shell check, 2026-10-21).
  No code changed; no test suite run.

- T1–T3 (2026-10-21, worktree `.claude/worktrees/diff-line-comments`): `diff-comment.test.ts` 17,
  `diff-comment-sender.test.ts` 5, `diff-comment-target.test.ts` 10, `tab-manager.pane-actions.test.ts`
  +5 bound-process cases pass; Prompt Board / Agent Board / attention-tracker / codex / board-seams
  inject suites (137 tests) green; `scripts/check-changed.sh` exit 0.
- T4: `src/gallery`, `scripts/`, `src/styles/` suites 346 pass; check-changed exit 0. Not yet run:
  whole-repo `npm run lint`, full suite, build.

## Handoff

2026-10-21 (implementation session): T1–T4 committed on `worktree-diff-line-comments` (not pushed).
Stopped at T4 for the owner's specimen pick (`npm run prototype:gallery`, section "★ diff comment
composer"). Decisions: `stale` is a new `InjectOutcome`; a mixed old-side selection (deleted +
unchanged lines) always gets the "(across deletions and additions)" suffix. Open for T5: the Monaco
selection API is still inferred. `/simplify` pass `077a0ceb`: the side type is now `CommentSide`
(it collided with `diff-sides`' `DiffSide`), `CommentDelivery` derives from `InjectOutcome`, and
`expectedProcessId` is `number` only.

2026-10-21: owner approved; T0 pushed as `3f913992` (cherry-picked onto `origin/main` from a
scratch worktree); local `main` moved to `3f913992` with `git reset --keep` (the local twin
`19157041` was patch-identical per `git cherry`). The primary checkout still holds another session's `.gitignore`, `package.json`,
`docs/ui-system-proposal.md` and `marketing/flythrough/` — untouched.
Next: T1 in a new implementation session, in its own worktree
(`claude --worktree diff-line-comments`), Sonnet per owner rule. Read the spec, this plan by
absolute path (`/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-21-diff-line-comments.md`),
then T1 → T5 in order; T4 stops for the owner's specimen pick, T5 for screenshot approval.

/goal Diff line comments (docs/specs/2026-10-21-diff-line-comments.md): selecting lines in the Changes diff and pressing the comment chord sends one sanitized `In <path>:L<a>-L<b>: <comment>` line to the checkout's running agent pane via bracketed paste, then Enter 500 ms later only if the same agent process is still idle with no new latch; sends to one pane are serialized; DLC1–14 unit tests, existing inject tests, check-changed and the scripts/ + src/styles/ suites pass; owner approved the composer screenshot; user guide + vi translation updated.

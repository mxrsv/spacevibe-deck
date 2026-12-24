# Image viewer implementation

Started: 2026-10-25.
Status: Planning only; implementation has not started.
Checkout: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`, branch `main`.
Inspected baseline: `47023dab` (rebased from `96f0098b` on 2026-11-01).
Specification revision: `6c73d9c8` on `origin/main` (rebased from `6aa71da8`, pushed 2026-11-01).
Requirements: [image viewer spec](../specs/2026-10-25-image-viewer.md).

The owner accepted the review recommendations on 2026-10-25. This task revises the spec and
prepares this sequence; it does not start implementation. Keep this single checklist in the
primary checkout: `docs/plans/` is gitignored. No parallel coding tracks are planned.

## Approach and boundaries

Build in order: verified contracts and resource probes → workspace file viewer → conversation
images → placeholder activation. Each code increment remains independently testable. Do not
announce the feature complete until the spec's acceptance and visual approval are met.

Reuse the shipping [Modal](../../src/ui/modal.tsx), main-owned
[workspace grants](../../electron/image-workspace-grants.ts), image/network policy,
existing agent identity observations and zstd streaming. Keep the 1 MiB logo reader unchanged.
No new dependency, global pairing heuristic, prompt-region detector or persistent image cache.
New IPC uses flat payloads; sender ownership is derived in main.

Expected implementation boundary: consume current main-side hook/registry/process identity and
invalidate image snapshots on foreground/session/ownership changes. Reuse
[`assertAccess`](../../electron/coordinator.ts) and existing lifecycle notifications; do not
change PTY ownership, process classification, transfer policy, tab materialization or close
coordination. If an identity cannot be proved through these observations, return unavailable.
Changes to those protected mechanisms, a native dependency for Windows, or a design-language
invariant are separate forks; present the concrete need before writing that code.

### Contract checkpoint (T0, before feature wiring)

- [ ] Map IMG6 evidence into a main-owned binding with sender, pane, agent, current foreground
      generation, session id and provenance. Inspect the accepted hook path in
      [main](../../electron/main.ts), [hook server](../../electron/agent-hooks/hook-server.ts),
      [Claude registry](../../electron/agent-registry/claude-registry.ts),
      [PTY info reader](../../electron/pty/info.ts), and
      [Codex thread locks](../../electron/platform/codex-thread-locks.ts).
      The hook server's stored session alone does not prove the foreground process is still the
      same. Registry failures return stale data today; stale evidence must not grant image reads.
      Codex thread-lock discovery and hooks do not support Windows today. Record the platform
      matrix and use IMG6's unavailable state wherever exact evidence is absent.
- [ ] Establish IMG8 safe-open behavior with original final components, canonical ancestor
      containment and handle validation. Test replacement races and Windows reparse points.
      `realpath` followed by opening the canonical target cannot prove the original was not a
      symlink. If the platform primitive cannot meet the rule, use the specified safe refusal;
      do not add an unapproved native module or treat a mocked Windows branch as native evidence.
- [ ] Use sanitized/version-labelled agent records and synthetic large records to prove the
      IMG7 budgets. Adapt the streaming approach in [reader](../../electron/usage/reader.ts)
      without changing usage's 8 MiB contract. Offload bounded parsing/hashing if the heartbeat
      probe shows a large record blocks main; any worker packaging change is a separate fork.
      Measure one maximum accepted record, many small records, compressed early stop and cancel.
- [ ] Fix the contract types and shared fixtures before UI work. Planned locations below are
      proposals, not existing files: `src/lib/image-viewer-contract.ts` for pure payloads,
      `src/host/image-viewer-host.ts` for the bridge, `electron/image-viewer.ts` for file reads and
      snapshot ownership, `electron/resume/conversation-images.ts` for transcript indexing, and
      `src/files/ui/image-viewer.tsx` with its window-scoped controller in `src/files/`.
      Recheck F1 before creating each file; split only when responsibilities or size require it.

Proposed operations (names finalized at T0, not shipping APIs):

| Operation         | Flat request                  | Main-owned result                                                    |
| ----------------- | ----------------------------- | -------------------------------------------------------------------- |
| Open file         | `{ path, paneId? }`           | Authorized single-image snapshot, or external fallback/error         |
| List conversation | `{ paneId }`                  | Snapshot id, metadata positions/aliases, scan coverage, limit reason |
| Read image        | `{ snapshotId, position }`    | Validated encoded bytes and dimensions, or explicit state            |
| Close/cancel      | `{ requestId?, snapshotId? }` | Idempotent cancellation and release                                  |

Every asynchronous request carries a request id in its flat payload for cancellation. Paths
remain unresolved through the renderer intent; main derives the base context from the owned
pane or an already granted root, never from a renderer-declared session. The exact path field
for Explorer/Changes is absolute. Metadata contains no image base64. All snapshots are immutable
and sender-bound. Conversation snapshots also bind the verified session/foreground generation;
their reads revalidate that evidence and the recorded asset. Workspace-only snapshots revalidate
window ownership and the file grant without requiring an agent. Replacement/compaction expires
a conversation snapshot rather than resolving the same position against new data.

## T1 — Workspace file viewer

Maps to IMG1, IMG4–5, IMG8–9, IMG12–19. Deliver a working single-image viewer before transcripts.

- [ ] Implement the bounded image read/sniff/dimension path and typed IPC. Keep grants
      main-owned. Grant only a successfully completed clone destination, and handle grant-save
      failure without undoing a successful clone. Extend the existing native picker facade/handler
      with a starting path if needed; matching-root selection retries the image, cancel/different
      selection does not authorize it. Restore persisted grants through the existing activation.
- [ ] Preserve `paneId` and raw candidate path through
      [pane registration](../../src/terminal/pane.ts),
      [link provider](../../src/terminal/link-provider.ts),
      [path intent](../../src/chrome/events.ts) and [App](../../src/ui/app.tsx).
      Keep resolved paths for existing non-image routing. Capture the origin before any await.
      Until T2, paths without an active workspace grant use the existing external-app fallback.
- [ ] Connect the image decision to [Explorer](../../src/files/ui/file-tree-view.tsx),
      [legacy Changes](../../src/files/ui/explorer-tab.tsx) and
      [stacked Changes](../../src/ui/agent-dock/dock-changes.tsx). Both Changes consumers bypass
      `openFile` today. Preserve deleted-file behavior and other file/diff navigation, including
      double-click and Enter; do not create an editor tab for a displayed image.
- [ ] Produce gallery specimens with `impeccable`/`frontend-design-bar`, then mount the modal.
      Add open state to native-browser visibility and action guards in App; capture navigation
      keys at document level. Implement fit/actual-size scrolling, origin focus, explicit errors,
      dimension/memory checks, cancellation and cleanup. Run distill/clarify on its copy.
- [ ] Run T1 checks below and obtain the specified light/dark screenshots and owner eye approval
      before committing the UI. Screenshot capture/app driving requires the owner's explicit
      request for that implementation task; lack of approval remains an unrun acceptance gate.
- [ ] Update the affected user guide and Vietnamese translation for this stage, stamp it and
      add the scoped changelog entry at the repo-prescribed merge/commit point.

## T2 — Verified conversation images

Maps to IMG3, IMG6–11, IMG14–16, IMG19. Depends on T0 identity/budget evidence and T1.

- [ ] Implement exact main-owned identity and snapshot lifetime checks. Use authoritative
      observations only; do not turn `session_tail`'s renderer-supplied `preferredId` into a grant.
      Exercise two same-cwd sessions, stale identity, foreign sender, session replacement, ownership
      transfer and missing platform support before connecting the viewer.
- [ ] Implement both parsers, bounded plain-tail and streaming compressed reads, content hashes,
      aliases and coverage states. Keep metadata ordered and bytes on demand. Do not silently reuse
      the usage reader's cap or synchronous compressed tail helper. Enforce the spec's budgets on
      file bytes, records, decoded surfaces and retained bytes independently.
- [ ] Authorize external-workspace paths from complete recorded occurrences. Normalize with the
      occurrence's context, preserving final-component checks. Fail closed on unknown relative cwd,
      partial matching, missing records or exhausted scan coverage. Never follow transcript URLs.
- [ ] Add the registry action and choose a chord after checking both platform keymaps and the
      supported agents' bindings. Record the chord in the spec and guide before shipping. Open the
      captured pane's snapshot, implement fixed-position navigation and clicked-file dedup/append.
      Closing/reopening is the refresh mechanism; no background watcher is required.
- [ ] Run T2 checks and update guide/translation/changelog for the newly available action and
      conversation limits. Recheck the complete UI states for eye approval.

## T3 — Recorded placeholders

Maps to IMG2, IMG7, IMG11, IMG14. Depends on stable snapshots and aliases from T2.

- [ ] Extend the terminal link provider for `[Image #N]`, including wrapped logical lines.
      Preserve modifier-only activation and normal TUI mouse behavior. Resolve against the captured
      pane's verified snapshot, then its recorded aliases; do not use current focus after awaits.
- [ ] Implement newest recorded match, explicit no-match/limited-scan states and the documented
      unsent-repeat limitation. Dedup must not erase a placeholder alias. Do not infer submission
      state from terminal rows, text caching or a missing current transcript record. Preserve
      explicit aliases or proven numbering context; a bounded suffix without that context
      cannot manufacture conversation-wide numbers and returns the specified limit state.
- [ ] Run T3 checks, update the guide/translation, and repeat affected UI review/visual approval.

## Verification by stage

Use the smallest relevant sibling suites, the IPC contract and policy suites. Exclude nested
worktrees from Vitest collection. New test paths below are added beside their implementation.

| Stage | Required behavior evidence                                                                                                             |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------- |
| T0    | Identity provenance/lifetime, safe-open/platform matrix, scan heartbeat/cancel and oversized-record probes                             |
| T1    | File validation/grants, clone and picker recovery, all three UI origins, keyboard/focus/browser overlay, budget rejection/cleanup      |
| T2    | Both parser fixture formats, coverage boundaries, exact identity authorization, immutable snapshots and stale replies, action dispatch |
| T3    | Unique/repeated/missing aliases, dedup aliases, unsent repeated number, incomplete scan, logical-line click with modifier              |

Commands when the corresponding implementation exists:

```sh
./node_modules/.bin/vitest run --exclude '.claude/worktrees/**' electron/images.test.ts electron/ipc/register-dialogs.test.ts electron/ipc/register-clone.test.ts src/terminal/link-provider.test.ts src/files/ui/file-tree-view.test.tsx src/files/ui/explorer-changes.test.tsx src/ui/modal.test.tsx scripts/electron-ipc-contract.test.ts
./node_modules/.bin/vitest run --exclude '.claude/worktrees/**' electron/resume/session-tail.test.ts electron/resume/resolve.test.ts src/terminal/session-tail-store.test.ts electron/platform/codex-thread-locks.test.ts
./node_modules/.bin/vitest run --exclude '.claude/worktrees/**' scripts/ src/styles/
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/tsc --noEmit -p tsconfig.electron.json
```

Also run each new image-viewer/parser/identity test explicitly, changed-file oxlint/prettier,
`npm run docs:translations` and `npm run build:landing` when the guide changes. Stamp only the
translations actually updated, using `npm run docs:translations -- --stamp vi/<guide>`.
Check all spec/plan relative links and `git diff --check` for every documentation increment.
Full app test/build and `electron:build` remain CI work unless requested. A passing Node probe
does not establish Electron decoding, zstd behavior, native keyboard handling or Windows safety.
App-driving remains explicit-request-only under the spec; screenshots and eye approval remain
required, and every unrun runtime/visual check must be reported.

## Handoff

- Completed: read-only review, source-path checks and spec revision. No implementation files,
  dependencies, UI specimens, running app or transcript fixtures were created by this task.
- Review evidence: equal-distance `selectCandidate` probe selected a different session when
  candidate order changed; synthetic 12,000 × 12,000 RGBA PNG fit below 32 MiB while three
  decoded buffers totalled about 1.61 GiB. These identify contract gaps, not observed viewer
  runtime failures. All implementation stage checkboxes remain open.
- Documentation verification (2026-10-25): independent review iteration 3 returned executable
  with zero blockers for starting T0. Its remaining wording note was fixed: only conversation
  snapshots require a foreground generation. Prettier passed for both records; 26 relative
  links and 12 existing test targets resolved; the closing goal line and `git diff --check`
  passed. No feature tests, build, native app or performance gates have run.
- Next: execute T0 when implementation is requested; record measured results and any concrete
  protected-boundary fork here before T1/T2 wiring. Do not mark complete from a build alone.
- Current approval limits: no push, merge, release, native app driving or UI eye approval.

/goal Implement the image viewer spec in T0-T3 order: verified main-owned authorization, bounded scans and memory, workspace and conversation viewing, stable recorded placeholders, focused checks and owner-approved screenshots; report every unrun native gate and keep all unrelated work untouched.

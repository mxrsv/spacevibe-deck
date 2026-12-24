# Clone & Add Workspace — MVP

Status: Proposed; implementation not started.
Started: 2026-10-20.
Checkout: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`, branch `main`.

## Scope

Source of requirements: the owner's agreed MVP in conversation; a separate spec is explicitly skipped.
Paste a GitHub repository reference, choose a destination, clone it, and save it as a normal Deck workspace.

- Accept `github.com` HTTPS/SSH repository URLs and `owner/repo`; reject file, branch, and PR links.
- Require Git CLI. Use existing Git credentials or SSH configuration; `gh` is optional, with no Deck token storage or OAuth.
- Clone the default branch with full history. No branch picker, repository browser, batch clone, Enterprise, automatic submodule initialization, or dependency installation.
- Add `Clone repository…` to Open Board workspace actions and the existing action registry/File menu, sharing one form. The registry describes a command palette as future work; building one is outside this MVP. Show the final path, editable folder name, progress, and Cancel.
- After success, remember the workspace in the sidebar/recents and select it in Open Board. Starting an agent remains a separate action.

## Parallel execution

Sequence: **shared contract checkpoint → Core and UI in parallel → integration → acceptance**.
One integration owner establishes the contract first and is the only writer of shared wiring. Both lanes start from that same checkpoint in separate worktrees; neither edits or reverts the other's files.

| Owner       | Exclusive responsibility                                                                                                                                                                                                                                 |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Integration | Planned `src/lib/clone-contract.ts` (pure types), `src/host/clone-host.ts`, IPC channel/registration wiring, window lifecycle hooks, workspace persistence/rail registration, Open Board/App/action registry wiring, docs and final verification.        |
| Core        | Planned `electron/git/clone.ts`, narrowly scoped supporting modules if needed, and adjacent tests: Git discovery, validation, jobs, streaming, cancellation and recovery. Exposes the agreed service API for integration to register.                    |
| UI          | Planned `src/open-board/clone-workspace-form.tsx`, its window-scoped controller, adjacent tests and fixture data, and narrowly scoped styles in the existing styles structure. Uses the agreed injected client; does not call Git or edit shared wiring. |

These are planned files, not existing links. Before splitting, the integration owner creates the types/facade, fixes the Core service interface and UI props/controller interface, and supplies the common fixture matrix. The controller receives `CloneClient` and `addWorkspace(path): Promise<void>`; the form receives controller state/actions, with no direct persistence calls. No dependency, file skeleton, or feature code is created during this planning task.

### Contract checkpoint

All IPC payloads are flat. Main derives window ownership from the sender; the renderer never supplies an owner ID.

| Operation       | Request                                   | Response                                                            |
| --------------- | ----------------------------------------- | ------------------------------------------------------------------- |
| `clone_start`   | `{ requestId, repository, parent, name }` | `{ ok: true, job: CloneJob }` or `{ ok: false, error: CloneError }` |
| `clone_status`  | `{}`                                      | Latest owned `CloneJob` or `null`                                   |
| `clone_cancel`  | `{ jobId }`                               | Same success/error envelope as start, reflecting the current job    |
| `clone:changed` | Main → owning window only                 | Full `CloneJob` snapshot                                            |

- `CloneClient` exposes `start`, `status`, `cancel`, and `subscribe` matching the table. Core exposes the same operations with trusted owner identity supplied by integration; tests and UI fixtures implement the same types.
- `CloneJob`: `jobId`, `requestId`, monotonic `revision`, `phase`, canonical absolute `destination`, `percent: number | null`, `error: CloneError | null`, `leftoverPath: string | null`, and `warnings: ("submodules-not-initialized")[]`. Phases: `connecting | receiving | resolving | checkout | cancelling | succeeded | failed | cancelled`; percent applies only to the current phase.
- `CloneError` is a closed code: `invalid-input | git-not-found | destination-exists | destination-busy | job-busy | job-unavailable | authentication-required | repository-unavailable | network | permission-denied | disk-full | timed-out | incomplete-checkout | unknown`. Do not pass raw stderr, remote credentials, or shell commands into UI copy. An ambiguous missing/private repository stays `repository-unavailable`.
- One active clone per window, with a process-wide destination lock. Repeated `requestId` returns its retained job; another request while busy returns `job-busy`. Keep the latest terminal snapshot until a new job replaces it or the owner closes.
- Subscribe before requesting status; reconcile by job ID/request ID and revision so late replies cannot overwrite newer state. Cancel is idempotent; a completed job stays completed. Cancellation is terminal only after child processes stop and leftover inspection finishes.
- The window-scoped UI controller survives form dismissal. A `succeeded` snapshot triggers `adding-workspace` once per job, then `ready` or `workspace-save-failed`; reopening the form does not clone or register again. Retry in the last state calls only `addWorkspace`, which resolves after persistence succeeds. Select the workspace without stealing focus if the user has left Open Board.
- Shared fixture matrix: accepted start, each progress phase, success, missing Git/auth, occupied destination, cancel with leftovers, stale event/status reply, form reopen, and workspace-save failure followed by retry. Any contract change updates types, fixtures and both lanes before work continues.

### Coordination and integration

- [x] Establish and verify the shared contract checkpoint before delegating implementation. Checkpoint `a0947148` on local `main` (built on `1d6aa7cc`; not pushed). Evidence: `tsc` (web + electron) clean; vitest on `clone-contract`, `github-repository`, `clone-host`, `register-clone` and `scripts/electron-ipc-contract` pass; checkpoint files are prettier/oxlint clean (only pre-existing max-lines warnings).
  - Checkpoint files (Integration-owned, lanes must not edit): `src/lib/clone-contract.ts`, `src/lib/clone-fixtures.ts`, `src/lib/github-repository.ts`, `src/host/clone-host.ts`, `src/open-board/clone-controller-types.ts`, `electron/ipc/channels.ts`, `electron/ipc/register-clone.ts` (placeholder service until Core lands), `electron/main.ts` (window-close and quit hooks), `scripts/electron-ipc-contract.test.ts`.
  - Core lane: worktree `.claude/worktrees/clone-core`, branch `worktree-clone-core`. Owns `electron/git/clone.ts` (+ narrow helpers under `electron/git/clone-*.ts`) and adjacent tests only.
  - UI lane: worktree `.claude/worktrees/clone-ui`, branch `worktree-clone-ui`. Owns `src/open-board/clone-workspace-form.tsx`, `src/open-board/clone-controller.ts`, adjacent tests, and narrowly scoped styles in the existing `src/styles/` structure.
  - Integration (this session): after both lanes finish, a third worktree `.claude/worktrees/clone-integration` merges both branches and owns `open-board.tsx`, `action-registry.ts`/menu, `workspaces-store.ts`, `rail-add-folder.ts`, `main.ts` service swap, docs and `CHANGELOG.md`.
  - Contract decisions made at the checkpoint: `lastParent` persistence is injected (`initialParent` / `rememberParent` deps); `CloneService.dispose()` and `releaseOwner()` signal child processes synchronously (also runs from `process.on("exit")`); the window-close/quit cancellation fork is taken as authorized by this plan's expected fork.
- [ ] Core and UI independently pass their focused tests against the contract. Mock success proves UI behavior only, not Git or persistence.
- [ ] Integration connects the real Core service, host client and durable workspace callback; mounts the controller at window scope and wires both entry points. Re-run shared fixtures through the real IPC boundary.
- [x] ~~Run one isolated Electron instance for final verification.~~ Skipped by the owner on 2026-10-20 (E2E runs only on explicit request). Only the integration owner changes shared files or integrates commits; do not merge into `main` or push without authorization. UI commits wait for owner visual approval.

## Implementation

- [ ] **Host:** add the clone service under existing `electron/git/`, with typed IPC and a `src/host/` facade. Resolve Git in the packaged app environment; validate inputs in main; spawn with arguments, never shell interpolation. Stream bounded, redacted progress, identify jobs, and prevent concurrent writes to the same destination.
- [ ] **Lifecycle and recovery:** reject existing destinations without mutation. Support cancellation of Git and its children; inspect leftovers without automatic deletion or retry. Closing the form keeps the job accessible; closing its owning window or quitting cancels it. Handle missing Git, authentication/SSH interaction, network failure, permissions, disk-full, and interrupted checkout with actionable errors.
- [ ] **Workspace integration:** reuse [rail registration](../../src/ui/rail-add-folder.ts) and repository scanning. Extend the [workspace persistence path](../../src/open-board/workspaces-store.ts) to expose save completion without breaking existing callers. If cloning succeeds but saving fails, retain the path and offer “Retry adding workspace.” Deduplicate by canonical local path, not remote URL.
- [ ] **UI:** build a shared form in `src/open-board/`, following the [existing workspace form](../../src/open-board/create-workspace-form.tsx). Remember the last successful parent folder; display real progress stages, keyboard/focus behavior, retry, and completion. Warn when submodules remain uninitialized. Never launch an agent or project setup commands automatically.
- [ ] **Finish:** update relevant existing behavior documentation and `CHANGELOG.md`; review the change and run the gates below. Commit verified code only after owner visual approval.

Expected fork for implementation approval: clone-job cancellation at window close/app quit, using lifecycle hooks without changing pane ownership, tab materialization, or existing close confirmation policy. A new dependency or a broader lifecycle change requires a separate decision.

## Acceptance and verification

- [ ] Public and authorized private repositories clone successfully; the workspace appears once, is selected, and survives restart without starting an agent.
- [ ] Duplicate submission and competing windows cannot write to the same destination. Existing folders remain untouched.
- [ ] Cancellation/failure never registers a partial checkout; any leftovers are disclosed. Closing/reopening the form restores the current job state.
- [ ] A workspace-save failure preserves the completed clone; retry only saves the workspace. Missing Git/auth and uninitialized submodules produce clear guidance.
- [ ] Run focused host, persistence, UI, and IPC contract tests, changed-file lint/typecheck, and `scripts/` plus `src/styles/` policy suites. Cover paths with spaces and non-ASCII characters.
- [x] ~~Drive the affected flows in isolated Electron userData~~ ([test-deck-app](../../.claude/skills/test-deck-app/SKILL.md)). Skipped by the owner on 2026-10-20. Not run: live GitHub public/private clone, real-IPC cancellation and quit behaviour, restart persistence in the running app; only unit, component and policy tests cover them.
- [ ] Capture screenshots to scratch and obtain owner visual approval. Full-suite/build checks remain CI work unless requested; report every unrun gate.

## Handoff

Planning only. Updated for parallel Core/UI delivery with a shared contract checkpoint and one integration owner. Existing rail registration, write-behind persistence and IPC facade conventions were inspected; no implementation, runtime tests, worktrees or visual approval yet. Keep this local, gitignored plan in the primary checkout and update this checklist with evidence during implementation.

/goal Implement the Clone & Add Workspace MVP above; complete the acceptance checks, isolated Electron flow verification, and owner visual approval, then commit the verified change without pushing.

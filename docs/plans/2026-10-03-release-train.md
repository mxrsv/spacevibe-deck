# SpaceVibe Deck release train

Record: Active task plan — approved 2026-10-03; implementation and documentation committed, all five requested gates pass; primary-writer handoff, integration and first release observation pending.
Started: 2026-10-03
Base revision: `c24fa82b418142de17f5eff77f8edcb8307b625c` (`main`, package version `2.2.0`).
Canonical local path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-03-release-train.md`.

## Goal, evidence and scope

Release at least once per day when releasable changes exist, with a maximum normal gap of
two days. Make cutting a stable release one explicit command and remove source validation
from the release build's serial critical path. Let unfinished features merge behind release
switches without making them available to installed users.

Owner-supplied measurements from 2026-10-03, not independently remeasured in this session:

- `2.2.0` shipped after nine days, with 24 commits accumulated. Batching and unpushed local
  `main`, rather than a broken pipeline, caused the delay.
- Release run `37099613869` took about 13 minutes. `prepare` took 5m22s, dominated by menu
  generation checks, tests and renderer build already run in CI on the same SHA.
- macOS took about seven minutes, mostly notarization; Windows about six minutes. `npm ci`
  took about 30 seconds. Main CI took about six minutes. Waiting and tagging are manual.

Baseline checkout inspection confirmed that source checks preceded draft creation in
[`electron-release.yml`](../../.github/workflows/electron-release.yml), that
[`ci.yml`](../../.github/workflows/ci.yml) cancels superseded runs, and that
[`CHANGELOG.md`](../../CHANGELOG.md) started at `## 2.2.0`, without `## Unreleased`.
The existing switch precedent is [Live switches](../internals/traps.md#live-switches).

Included: release-cut CLI, release job dependency changes, narrowly scoped Ubuntu runner
pinning, a release-switch convention and shared resolver, regression tests, and updates to
the existing release runbook and switch documentation.

Excluded: beta/prerelease channels; Tauri feature development; signing, notarization,
updater or artifact-format changes; dependency upgrades; caching experiments; telemetry
policy changes; DL/gallery work; converting every legacy switch; enabling an unfinished
feature; automatic scheduled publication; changes to sibling repositories. No empty daily
release is required when there are no releasable changes.

## Authorization and checkout boundary

- The owner approved implementation on 2026-10-03 ("triển khai luôn plan đi"). Release
  configuration and the scoped switch/dispatch seams are approved as described here.
- The owner's subsequent "we do next" authorized the five proposed gates. "xử lý luôn đi"
  authorized the recommended follow-up: repair the reproduced baseline failures, commit
  the scoped living-doc drafts, integrate after primary-writer handoff and observe a real
  stable release. This supersedes the planning-only and verification-only restrictions
  recorded earlier; it does not authorize touching or discarding the peer's unfinished work.
- The updated AGENTS.md preserves existing combined records until a split is explicitly
  requested. Keep this canonical approved plan; do not create a duplicate spec or checklist.
- The primary checkout contains another session's DL/gallery changes. Do not edit, stage,
  commit, reset or move those files. This ignored plan is the sole authorized write here.
- After approval, implement in an isolated worktree using the repository's standing
  authorization: `git worktree add ../../spacevibe-deck-worktrees/release-train -b
  chore/release-train main`, then `npm install` there. Inspect existing worktrees first;
  keep at most three. Do not run another `electron:dev` while the owner's instance is live.
- Continue updating this plan at its absolute primary-checkout path; do not copy it into
  the worktree, force-add it, or change `.gitignore`.
- Integration onto `main` requires the primary writer to hand off the checkout. Rebase and
  fast-forward according to the repository convention; write the CHANGELOG entry on
  `main` at integration, not on the feature branch. The latest follow-up authorizes this
  integration and stable-release observation once handoff and fail-closed preconditions
  are satisfied. An unanswered handoff question is not permission to take the checkout.
- Tests/build/lint and native checks run only when requested under the standing repo rule.
  The commands below are the proposed verification, not claims of executed gates. Ask for
  the implementation verification scope with plan approval; never silently mark omitted
  checks successful. Living-document content needs approval before its commit.

## Part 1 — `npm run release:cut`

### Contract and approach

Add `scripts/release-cut.mjs` (new) and an npm script in `package.json`. Keep pure policy,
Git operations and GitHub observation in the new sibling modules `release-cut-model.mjs`,
`release-cut-git.mjs` and `release-cut-github.mjs`, imported by the CLI. Use Node built-ins,
`git`, and authenticated `gh`; no new dependency or additional release service. Execute
subprocesses with argument arrays, not interpolated shell commands. The CLI is a sequential
state machine; any failed command, invalid response or unmet condition stops later actions.

1. **Preflight without editing.** Require an attached local `main`, a completely clean index
   and tracked/untracked working tree, no merge/rebase in progress, the expected `origin`
   repository, working tools and authenticated GitHub access. Fetch remote main and tags;
   require a fast-forward push to be possible. A behind/diverged checkout must be updated
   explicitly; never pull, rebase, stash or reset automatically. Acquire one local cut lock
   in the shared git common directory, so another worktree cannot start a second cut.
   Refuse an unresolved release attempt/draft before creating a new one. Distinguish a
   confirmed API 404 from permission, network and rate-limit failures.
2. **Resolve baseline and bump.** Find the most recent promoted stable release through
   GitHub, resolve its `vX.Y.Z` tag to a commit reachable from the candidate, and require
   the current package version to match that published baseline for a fresh cut. Do not
   treat a failed `build/` tag or a draft as the previous release. Inspect all commits in
   the baseline-to-HEAD range, not just the latest commit. Conventional `feat` means minor;
   otherwise a range containing fixes means patch. Mixed feature/fix ranges mean minor.
   Hidden `feat` commits still count as features under this default. An activation commit
   exposing a feature uses `feat(release-switches): ...`, so it also selects minor.
   Breaking markers (`!` or `BREAKING CHANGE`) stop for a separately approved major-release
   decision. Non-conventional/ambiguous history or maintenance-only changes require explicit
   `--bump patch|minor`; the override cannot bypass other checks or breaking-change refusal.
   Refuse an empty range. Examples from `2.2.0`: fixes → `2.2.1`; any feature → `2.3.0`.
3. **Require reviewed notes and prepare exact files.** Require one nonempty `## Unreleased`
   section above the latest version heading. Rename only that heading to exact `## X.Y.Z`;
   never append a date, `v`, or other suffix. Reject duplicate/missing headings and an
   already-existing target section/tag/release. Keep the section body and older sections
   intact; do not generate user-facing notes from commit subjects or reuse the legacy
   Tauri note generator. A missing `Unreleased` section is an actionable stop, not license
   to relabel `2.2.0`. Contributors maintain pending notes on main at integration time.
   Use npm version bump with tagging/lifecycle scripts disabled
   (`--no-git-tag-version --ignore-scripts`) or its
   equivalent, updating `package.json` and both root version fields in `package-lock.json`.
   Do not bump frozen `src-tauri` metadata or regenerate unrelated files.
4. **Commit and capture source.** Confirm the diff is limited to `package.json`,
   `package-lock.json`, `CHANGELOG.md`, with exact version/notes consistency. Commit only
   these paths using `git commit -- <paths>`, with `chore(release): cut X.Y.Z`. Capture the
   full resulting commit SHA once. Hook failures stop; unexpected hook edits also stop.
   Recheck clean state and HEAD after the commit. Never use broad staging or commit flags.
5. **Push main and wait for that SHA's CI.** Push the captured commit explicitly to
   `refs/heads/main` without force. Read the remote ref back and require it to equal that SHA.
   Discover CI by workflow file `.github/workflows/ci.yml`, event `push`, branch `main`, and
   exact `head_sha`, paginating responses. Require the selected run's latest attempt to be
   completed successfully, with both automatic jobs `check` and `backend-check` successful;
   confirm Ubuntu `Test` and `Build frontend` actually ran successfully. PR checks, green
   checks on another SHA and manual `workflow_dispatch` do not authorize tagging. Only
   explicitly dispatch-only Windows jobs may be skipped. `cancel-in-progress` cancellation,
   failure, unexpected skip, missing run, malformed response or bounded timeout stops the
   cut; never fall back to an older green run or dispatch the Windows-heavy workflow.
6. **Tag only the validated SHA.** Immediately re-read remote main and local HEAD. Require
   both still equal the captured SHA and the checkout still clean. A main advancement
   before tagging stops this cut; rerun deliberately after reviewing the new candidate.
   Create a lightweight `build/vX.Y.Z` tag pointing explicitly to the captured commit,
   then push only that ref. Refuse existing refs; never force/move tags and never push the
   bare `vX.Y.Z` release tag. Read back and verify the remote trigger ref's commit.
7. **Watch through promotion.** Find `electron-release.yml` by workflow identity, exact SHA,
   trigger tag and push event, then watch the matching run/attempt with a finite timeout.
   A green platform build or existing draft is insufficient. Require `promote` and the
   release run to succeed, `vX.Y.Z` to be public and stable, its peeled tag to equal the
   captured SHA, and `releases/latest` to resolve to this release. Verify the served asset
   set including manifest-referenced payloads/blockmaps and final non-placeholder notes.
   Print version, SHA, CI/release run URLs, release URL and final outcome.

Use named constants for polling and timeouts: propose 10-second polling, 30-minute CI and
45-minute release limits. Unexpected read failures stop immediately; inspected retries use
the explicit resume path and never count as success without revalidation.
Before editing, `--dry-run` reports the baseline, range, bump, notes and intended actions;
it performs no version edit, commit, push, tag or workflow dispatch.
Dry-run also skips fetch and lock creation: use read-only remote queries and existing local
history, reporting missing history as a prerequisite instead of changing git metadata.

On failure, print the failed stage, captured version/SHA/run IDs and read-only inspection
commands. Keep completed local edits/commit/tag visible and report their state; do not
automatically undo commits, delete drafts, cancel workflows or recreate tags. After a
commit exists, refuse a fresh bump while that cut is incomplete. Add `--resume <SHA>` to
derive version/notes from the existing cut commit, revalidate remote refs and workflow
state, and continue monitoring or perform only the next missing authorized step. Resume
must never create another version commit, overwrite a tag, or rerun successful `prepare`.
Before a trigger is pushed, resume still requires main/HEAD equality with the captured SHA.
Once it is pushed, later main advancement does not retarget the release: resume may monitor
that existing attempt while rechecking its immutable tag and ancestry.
If source must change or refs collide, stop and use the guarded recovery procedure already
in [release.md](../operations/release.md#before-tagging-and-recovering-a-failed-run).

The command does not deploy the analytics Worker. If the release range changes the client
telemetry payload, stop until the owner confirms the existing backend compatibility
prerequisite in that runbook. The explicit `--backend-compatible` argument records that
acknowledgment; it does not check or deploy the Worker. Do not automate migrations/deployment.

### Acceptance criteria

- A clean eligible main checkout completes the specified bump → heading → scoped commit →
  main push → exact-SHA CI → trigger tag → observed promotion sequence with one invocation.
- Fix-only and feature-containing ranges select patch/minor respectively; breaking and
  ambiguous ranges cannot silently choose a version. Version fields stay consistent.
- Empty notes, wrong branch, dirty checkout, diverged history, wrong repository, CI failure,
  cancellation/timeout, main advancement, existing tags and any subprocess/API failure
  prevent all subsequent side effects.
- CI success is tied to the captured SHA and required executed jobs/steps, never a latest
  branch status. Tags point to that same SHA; no bare release tag is pushed locally.
- Dry-run is mutation-free; resume cannot double-bump or damage an existing release.
- Success is reported only after public promotion, notes and updater asset verification.

### Verification

Add `scripts/release-cut.test.ts` (new, follows current Vitest script tests). Use disposable
repositories and a local bare origin in the OS temp directory; fake `gh` responses rather
than dispatching or publishing. Test real git ref/ancestry/clean-state behavior, command
ordering, both bumps, breaking trailers, malformed/duplicate/empty notes, lockfile root
versions, hook/push failures, pagination, CI cancellation/skips/wrong SHA, remote advancement,
tag collision, workflow failure, draft-only outcomes, promotion/assets, and resume after
each completed mutation. Assert no downstream mutation occurs after each injected failure.
Fixture-only files are created and cleaned outside the repo.

Proposed commands after approval and a verification request:

- `npm test -- scripts/release-cut.test.ts` → all state-machine and real-git cases pass.
- `npm run release:cut -- --dry-run` → eligible candidate/actions or a precise preflight
  refusal, with no working-file/HEAD/tag/remote mutation; run in the implementation worktree
  to prove wrong-branch refusal, and an isolated main fixture to prove the eligible path.
- A separately authorized real cut → exact-SHA CI/run/release/asset evidence recorded here.
  Never create a fake production release solely to satisfy this check.

## Part 2 — Parallel source validation and runner stability

### Contract and approach

Keep the release workflow self-validating even though the cut CLI waits for main CI.
Parallelize the existing source checks; do not replace them with cached artifacts or remove
them on an assumption that every caller used `release:cut`.

Proposed dependency graph (five jobs):

`prepare` → (`source-check`, `mac`, `windows` in parallel) → `promote`.

- `prepare`: full-history exact-tag checkout; main ancestry; stable tag/package version and
  channel validation; create exactly one draft before any platform publisher runs. Removing
  npm installation is safe here because validation only reads `package.json` with Node and
  uses git/gh; retain Node setup without an unnecessary npm cache/install. Validate the
  nonempty exact-version CHANGELOG section early as well, retaining promote's independent
  extraction/refusal. Use the peeled checkout commit for the draft target, including when
  a manually pushed trigger is annotated; never rely on a tag-object SHA.
- `source-check`: `needs: prepare`, read-only permissions, exact-tag checkout, Node 22,
  `npm ci`, then the existing `generate:menu:check`, `npm test`, `npm run build` in a
  fail-fast shell (`set -euo pipefail`). It may fail while platforms upload into the draft;
  that spend is accepted to shorten the critical path without weakening publication.
- `mac` and `windows`: retain `needs: prepare` and their own renderer/main builds. No
  dependency on `source-check`; a build on Ubuntu does not provide either runner's `dist/`.
  Preserve signing preflight, notarization/stapling checks, Windows Git Bash fail-fast
  behavior, architecture and publish-to-draft configuration.
- `promote`: direct `needs: [prepare, source-check, mac, windows]`, with ordinary successful
  dependency semantics. No `always()` or `continue-on-error` workaround. Preserve nonempty
  TAG/CHANNEL guards, served-asset census, both manifests' exact payload/blockmap checks,
  tagged `## <version>` extraction and empty-section refusal, platform disclosures, final
  title, promotion and run summary. `prepare` stays a DIRECT dependency so outputs resolve.

Target release-workflow time is roughly seven minutes rather than the measured ~13 minutes
(~12 minutes rounded in the brief). Model: short prepare + max(source check, mac, Windows) +
promote. Queue time and Apple's service variability may exceed the target. This does not
make the full cut seven minutes: it also waits about six minutes for main CI before tagging.

**Recommended fork decision: pin Ubuntu release jobs and main CI to `ubuntu-24.04`.**
GitHub's [2026-09-17 announcement](https://github.blog/changelog/2026-09-17-ubuntu-26-generally-available-and-latest-migration/)
confirms the floating label migrates between 2026-10-19 and 2026-11-19. Pin `prepare`,
`source-check`, `promote`, CI `check` and `backend-check`; these directly participate in
this train. Keep Node 22 and immutable action SHAs. Pinning limits OS-major drift, not
every image/tool update; it provides no speed guarantee. Leave unrelated workflows and
macOS/Windows runner labels outside this task. Reconsider an explicit 26.04 migration after
the train is stable, with a nonpublishing CI comparison before adopting it.

Rejected alternatives: deleting release source checks entirely loses defense for manually
pushed tags; reusing Ubuntu build outputs risks platform coupling; optimizing npm install
does not address the measured bottleneck; allowing failed checks to promote breaks the
draft guarantee; adopting floating Ubuntu 26 during this change combines unrelated risks.

### Acceptance criteria

- Only lightweight release eligibility/draft preparation blocks platform start. All three
  validation/build jobs can overlap and upload only into the same pre-existing draft.
- Any failed/cancelled/skipped prerequisite prevents promotion. Ancestry, version, stable
  channel, asset, exact blockmap and nonempty notes guarantees remain intact.
- `promote` directly names `prepare` and `source-check`; missing outputs remain fatal.
- The five scoped Ubuntu jobs are explicitly pinned; no unrelated runner/config changes.
- A separately authorized representative release records overlapping job timestamps and
  targets ~7 minutes from workflow start to promotion; report actual queue/notarization
  delays rather than treating the estimate as a passed gate.

### Verification

Extend existing `scripts/electron-release-config.test.ts`; do not create a duplicate release
workflow test file. Its current direct-needs assertion expects the old three-job list and
must be updated. Scope assertions to actual job directives, not matching explanatory comments.
Cover the DAG, checks in `source-check` rather than `prepare`, draft-before-publish ordering,
pinning, version/ancestry checks, peeled target and absence of bypass conditions. Add local
shell fixture executions for wrong versions/ancestry, empty notes/outputs, missing platform
assets or a manifest-named blockmap, and failed source-check exit propagation. A text
assertion alone is not evidence that a failed Actions job cannot promote.

- `npm test -- scripts/electron-release-config.test.ts` → new DAG/pinning assertions and
  unchanged packaging/publication regressions pass.
- Offline graph fixtures → failed/cancelled/skipped prerequisites have no eligible promote
  path; use GitHub's real run job results for the successful-path confirmation.
- First separately authorized real release: inspect job `started_at`/`completed_at`, exact
  source/tag, direct outputs, final assets and promotion. Record critical path and total time
  beside the owner-supplied baseline. Do not deliberately break a production tag for testing.

## Part 3 — Release switches

### Contract and approach

Add one canonical `src/lib/release-switches.ts` (new): environment-independent definitions,
types and a pure resolver usable by the renderer, Electron CommonJS build and tests.
Each positively named switch has a clearly typed `boolean` release value and an absolute
`createdOn` date; record `enabledOn` when activated. Definitions are immutable; resolution
returns a new readonly snapshot. Preserve both feature paths while the switch exists;
verify this in build output instead of assuming a TypeScript annotation stops minification.
Do not add a dummy production switch merely to demonstrate the mechanism; use test fixtures.

- **Development:** every new release switch resolves to true. Electron main uses
  `!app.isPackaged`; the renderer uses the already validated `isDevelopment` from
  `desktop_environment` ([register-services.ts](../../electron/ipc/register-services.ts),
  [platform.ts](../../src/lib/platform.ts)). Resolve after environment initialization and
  before rendering; never capture an uninitialized snapshot at module import time.
  Browser-only Vite dev may use `import.meta.env.DEV`, restricted to the no-desktop-host
  case. Do not let a renderer/dev URL override a packaged host's decision.
- **Release:** main and renderer resolve to exactly the checked-in boolean values, including
  a packaged local build. Missing/invalid development identity defaults to release values
  with an explicit diagnostic. This covers `electron:dev:once`, whose renderer is a production
  Vite bundle but whose Electron executable is deliberately unpackaged. No new IPC channel,
  editable user setting, remote flag service or production override is necessary.
- **Frozen Tauri:** no new Rust service/feature implementation. Its shared renderer can use
  the existing environment response; Electron-only features also require their host facade's
  `available` flag. Its generated menu must omit actions requiring an unavailable Electron
  capability, independent of dev defaults. Do not introduce a second switch definition table.
- **Every entrance:** a switched feature must gate its UI/mount, click/direct action,
  keyboard and saved rebound chords, native menu and registry dispatch, renderer event,
  restore/background initiation and owning main-process IPC before side effects. A missing
  or unknown switch key fails closed. Disabled dedicated IPC handlers reject clearly;
  shared commands gate the feature-specific path without disabling established functionality.
  Renderer claims never enable a main-process handler. Add typed optional switch/capability
  metadata in `ActionDefinition`, and use the same predicate in menu construction, shortcut
  availability and central action dispatch. A hidden button alone is never sufficient.
- **Generated menu:** keep the full canonical registry and stable action IDs; filter usable
  actions at each consumer rather than deleting data according to the generator's environment.
  `generate:menu` must produce the same frozen-host output in dev and release and continue to
  match `generate:menu:check`. Change the generator, regenerate and review output when needed;
  never edit `src-tauri/src/menu_registry.rs` by hand.
- **Lifecycle:** when a feature is merged disabled, pending notes must not announce it as
  available. The activation commit changes its release value to true, records `enabledOn`,
  and writes the user-facing `## Unreleased` entry in CHANGELOG in that SAME commit. Turning
  it off after publication also records the changed behavior. After 14 consecutive days
  enabled in published stable builds, remove the switch, its metadata and superseded branch,
  retain the new path's regression tests, and update the Live switches documentation.
  Start the 14-day clock at first stable promotion carrying true, not only at local commit;
  a rollback restarts it. Removal is reviewed code work, not an automatic timed deletion.
  To satisfy the main-only CHANGELOG rule, make the small activation/rollback-and-notes
  commit on main after primary-writer handoff; worktree commits keep the feature disabled.
  Do not split the flag flip and its announcement into separate commits at integration.

Update [Live switches](../internals/traps.md#live-switches) with the new convention and its
canonical module reference. Explicitly distinguish these temporary positive feature gates
from existing safety, consent, migration and retirement controls. Do not mass-convert
`GRAB_PASTE_DISABLED`, `USAGE_CONSENT_ASKED`, `AGENT_BOARD_RETIRED`, etc. Dev-all-on and
14-day deletion would have different meanings for those controls and could violate frozen
host/DL/mandatory-analytics decisions. The first actual feature adoption is separate scope;
this task adds the reusable contract and proves entrance enforcement with test fixtures.

### Acceptance criteria

- One source module owns all new release switch definitions, typed booleans and creation/
  activation dates. Renderer/main import it; there is no orphan or second production table.
- Development resolves every new switch to true; packaged builds use file values. HMR dev,
  dev-once, browser preview and packaged identity cases cannot disagree about effective mode.
- Off means all feature entrances refuse without side effects; on means they reach the
  intended path. Direct IPC/event invocation and saved shortcuts cannot bypass the gates.
- No existing feature changes availability in this infrastructure task; legacy controls,
  Tauri freezing, R6 flat payloads and R7 gallery boundaries stay intact.
- Registry generation is deterministic; typed metadata cannot create an unavailable
  Electron action in Tauri's menu. Unknown/malformed switch definitions are rejected.
- Documented activation requires same-commit notes; cleanup is due after 14 enabled published
  days. This task's lifecycle test uses fixtures; it does not claim two weeks have elapsed.

### Verification

Add `src/lib/release-switches.test.ts` (new) with false/true definitions, boolean/date
validation, nonmutation, unknown keys, mode identity, activation and 14-day/rollback cases.
Extend existing `src/terminal/tab-manager.run-action.test.ts`, `electron/menu.test.ts` and
`src/ui/settings/shortcut-groups.test.ts`. The new `src/terminal/action-availability.test.ts`
owns the renderer identity, registry and App menu-callback matrix; the new
`electron/ipc/release-switch-guard.test.ts` owns direct IPC guard coverage. Existing registry,
performability, platform and IPC contract suites remain regression coverage. Use a fixture switched action and
mocked service to prove UI/action/chord/menu/direct IPC refusal and enabled side effects;
do not add a hidden real feature or production-only test channel. Place IPC guard coverage
with its owning registration tests, searching for an existing suite before adding one.
Feature adopters must supply the same two-state entrance matrix for their real feature.

- `npm test -- src/lib/release-switches.test.ts src/terminal/action-availability.test.ts
  electron/ipc/release-switch-guard.test.ts src/ui/settings/shortcut-groups.test.ts
  src/terminal/action-registry.test.ts
  src/terminal/action-performable.test.ts src/terminal/tab-manager.run-action.test.ts
  electron/menu.test.ts src/lib/platform.test.ts scripts/electron-ipc-contract.test.ts`
  → both switch states/modes and boundary regressions pass (also run owning IPC guard tests).
- `npm run generate:menu:check` → frozen-host output stays current/deterministic.
- `npm run build` and `npm run electron:build` → both module graphs compile; inspect emitted
  renderer and `.cjs` switch resolution to confirm release values and retained fallback paths.
- No native runtime/visual claim follows from these checks. If a real feature or visible
  surface is added later, apply its frontend IDEA/APPROACH/demo gate and eye approval there.

## Implementation tasks and order

- [x] **Task 1: Approve the fork.** The owner approved stable-only cut semantics, Ubuntu
  24.04 pinning and new-switch-only lifecycle on 2026-10-03. On continuation ("we do next"),
  the session proceeded with the five recommended gates. No external issue is required; resolved/rejected alternatives
  live here because this task has no owner-requested tracker.
- [x] **Task 2: Establish the isolated implementation checkout.** Inspect current primary
  status/worktrees; create the authorized worktree/branch and install dependencies. Read this
  plan by absolute path. Record actual base/branch and baseline evidence when checks are asked.
- [x] **Task 3: Parallelize release checks and pin scoped runners.** Files:
  `.github/workflows/electron-release.yml`, `.github/workflows/ci.yml`,
  `scripts/electron-release-config.test.ts`. Implement Part 2 and its regressions. Update the
  existing runbook's four-job description/recovery wording in place; source-check retries
  retain successful prepare/draft/assets. Code and shell/DAG regression fixtures pass;
  actual release duration remains Task 7.
- [x] **Task 4: Implement release cut.** Files: new `scripts/release-cut.mjs`, new
  `scripts/release-cut.test.ts`, `package.json`; a version cut later owns `package-lock.json`
  and `CHANGELOG.md`. Depends on Task 3's final job names. Implement Part 1, including
  dry-run/resume and diagnostics; the CLI imports the three new owning modules listed in
  Part 1. Update `docs/operations/release.md` with exact usage, eligibility, recovery and
  the manual fallback. Real temporary Git/state-machine and GitHub adapter fixtures pass;
  the approved runbook is committed. Actual publication remains Task 7.
- [x] **Task 5: Implement release-switch infrastructure and convention.** Files: new
  `src/lib/release-switches.ts` and its colocated test; new renderer
  `src/terminal/action-availability.ts` and IPC `electron/ipc/release-switch-guard.ts` with
  colocated tests; existing `src/lib/platform.ts` is reused without edits,
  `src/terminal/action-registry.ts`, `src/terminal/action-performable.ts`,
  `src/terminal/tab-manager.ts` (central action guard only), `electron/menu.ts`, owning IPC
  registration/guard modules and their existing tests, `scripts/generate-menu.ts` only as
  needed for capability filtering, `src/ui/app.tsx` and shortcut settings for entrance
  filtering. No boot changes are needed in `src/main.tsx`.
  `docs/internals/traps.md`. No PTY/window/layout/close refactor. Verify Part 3's complete
  entrance matrix and mode handling, preserving existing flat IPC contracts. Code and
  tests pass; builds compile both graphs and emitted resolvers retain mode/value branches.
  No real feature is enabled. The approved convention is committed.
- [ ] **Task 6: Review and integrate only the approved scope.** Keep conventional scoped
  commits per complete concern; do not commit this ignored plan. Present changed living-doc
  content for approval before committing it. Use the actual requested checks below; report
  failures against a baseline and omissions explicitly. Hand primary ownership back before
  fast-forward integration and CHANGELOG work on main; clean up the integrated worktree under
  the standing same-day convention, or record why it remains open.
- [ ] **Task 7: Observe the next authorized stable cut and cadence.** With explicit release
  authorization, use `release:cut` on clean main with reviewed pending notes. Record SHA,
  run URLs, job durations, public notes/assets and outcome here. On each day with releasable
  changes, cut after integration instead of waiting for a batch; if two days elapse, record
  the concrete stop and resolve it before accumulating more work. No cron or reminder service.

Scoped full checks proposed for implementation, only when requested: `npm run
generate:menu:check`, `npm test`, `npm run build`, `npm run electron:build`, `npm run lint`,
then `git diff --check`. Run only in the implementation checkout. CI remains authoritative
for the integrated Linux SHA; local passes do not replace it. Native installation, real
upgrade, Windows runtime and owner visual checks are not new release prerequisites.

## Verification evidence and latest handoff

Planning inspection only, 2026-10-03:

- `git rev-parse HEAD` → `c24fa82b418142de17f5eff77f8edcb8307b625c`; current branch `main`.
- `git status --porcelain` → peer-owned changes to `docs/DESIGN-LANGUAGE.md`,
  `src/gallery/section-registry.ts` and untracked gallery sections; these were not edited.
  The final status check also showed ongoing peer edits in `src/gallery/gallery.css`,
  `src/gallery/rail-worktree-cards.tsx` and `src/gallery/sections/navigation-section.tsx`.
- `git check-ignore -v docs/plans/2026-10-03-release-train.md` →
  `.gitignore:37:docs/plans/` matches the requested plan path.
- Inspected current workflows, release-config tests, runbook, Live switches, version/notes,
  Electron menu/IPC, renderer boot and validated desktop environment; proposed files are
  marked new above. No existing release-train/cut plan or CLI was found.
- Verified the Ubuntu migration window against GitHub's announcement linked in Part 2.
- Local plan validator checked all three acceptance/verification sections, relative links,
  anchors and named existing test paths; ignore verification confirmed the canonical plan
  stays local. These are plan checks, not implementation verification.
- No application tests, builds, lint, native runs, release timing remeasurement, remote
  mutation, implementation commit, merge or publication was performed.

Implementation evidence, 2026-10-03:

- Worktree: `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/release-train`,
  branch `chore/release-train`, based on `c24fa82b418142de17f5eff77f8edcb8307b625c`.
  The first implementation pass was uncommitted; package version remains `2.2.0`.
- `npm install` completed. Its incidental platform lockfile pruning was restored to HEAD;
  there are no dependency or lockfile changes. Install reported 17 audit vulnerabilities
  (5 moderate, 12 high); dependency remediation is outside this task.
- Part 2: draft-first `prepare`, read-only parallel `source-check`, unchanged platform
  packaging/signing and direct four-job `promote.needs`; all five scoped Ubuntu jobs use
  `ubuntu-24.04`. Early nonempty notes and peeled draft target are added.
- Part 1: stable cut, pure version/notes policy, exact-path commit, single canonical push
  destination, common-directory lock, exact-SHA/latest-attempt CI observation, explicit
  resume/dry-run, public promotion/notes/asset verification, staged error diagnostics.
  Tests use temporary real Git/bare repositories and fixture GitHub responses.
- Part 3: one empty typed production definition table (no dummy feature); shared resolver,
  development identity, registry/action/shortcut/App-menu/native-menu filtering and reusable
  main-owned IPC guard; two-state and cleanup fixtures. Legacy controls stay unchanged.
- Draft living-doc changes are in the worktree's `docs/operations/release.md` and
  `docs/internals/traps.md`; their content has not yet been approved for commit.
- The `review-change` correctness, tests/Preact and security lanes read the full dirty
  manifest, including untracked modules. Resolved findings: parameterized `select-tab-1..8`
  availability, monitoring a pushed cut from newer main, multiple effective push URLs,
  real GitHub promotion-adapter failure coverage, main advancement during CI, renderer
  mode/entrance coverage, and newer failed CI versus older green CI selection. Follow-up
  readers reported no outstanding findings. The final CLI dry-run output/test additions
  also received a correctness follow-up with no findings; final JavaScript/tests are
  unexecuted.
- The correctness reviewer ran `./node_modules/.bin/tsc --noEmit -p tsconfig.json` and
  `./node_modules/.bin/tsc --noEmit -p tsconfig.electron.json` each returned exit 0 with
  no output on the reviewed application revision. Subsequent source edits only affected
  the Node CLI's diagnostic output and its test fixtures, outside those TS project graphs.
  These reviewer typechecks ran before an answer to the gate-scope question: a process
  deviation from the standing request-only rule, not approval to run additional gates.
- Targeted formatting completed; `git diff --check` returned exit 0 with no output.
  A local structural check resolved 59 documentation/plan paths and anchors and found all
  11 new files under the 800-line limit. Canonical plan ignore status remains unchanged.
  No Vitest, menu-generation check, lint, renderer/Electron build, native runtime, real
  release cut, remote mutation, commit, merge or publication was performed.
- Final primary-checkout inspection found peer HEAD advanced to
  `96adce1588bfda6863f2241673c680cf038494c8`; its dirty paths still belong to DL/gallery.
  The implementation worktree was not rebased during their active writing session.
  Rebase on the handed-off main revision before integration and rerun applicable gates
  if the integrated graph changes.

Continuation verification and handoff, 2026-10-03:

- Ran the five recommended gates in the isolated worktree after the owner's instruction
  to continue. `npm run generate:menu:check` returned exit 0 with no stale output.
- `npm run build` returned exit 0, `8110 modules transformed`, `built in 41.88s`.
  Its existing large-chunk warning remains. `npm run electron:build` returned exit 0,
  `renamed 112 files to .cjs`, `copied electron/vendor -> dist-electron/electron/vendor`.
  Subsequent production changes only touched the Node release CLI, outside those build
  graphs; no application source changed after these successful builds.
- The initial full `npm test` returned exit 1: 25 failed / 5204 passed / 5 skipped. It
  exposed a real CLI defect: `git show-ref --verify --hash refs/tags/v2.2.1` returns 128
  for an absent ref, so `localRef` stopped instead of returning null. A disposable empty
  repo probe confirmed this; `git rev-parse --verify --quiet` returns 1 for absence and
  now preserves the existing fail-closed status/SHA validation. Existing real-Git cut,
  collision, failure and resume tests detect this regression.
- New workflow tests also exposed their own extraction bug: slicing from the leading
  newline and immediately splitting at a job key produced an empty job string. A probe
  measured old length 0 versus corrected length 4852 for `prepare`; skip that initial
  newline. The actual workflow shell/DAG tests then passed.
- Initial lint failed on new unqualified `toThrow()` assertions. Added specific expected
  messages, corrected promotion fixtures to return an older stable latest release while
  the target is draft/prerelease, and asserted the source-check job failure explicitly.
- Focused command: `npm test -- scripts/release-cut.test.ts
  scripts/electron-release-config.test.ts src/lib/release-switches.test.ts
  src/terminal/action-availability.test.ts electron/ipc/release-switch-guard.test.ts
  electron/menu.test.ts src/ui/settings/shortcut-groups.test.ts
  src/terminal/tab-manager.run-action.test.ts` → exit 0, **8 files / 134 tests passed**.
- Final `npm run lint` → exit 0, `All matched files use Prettier code style!`.
  Full log is in scratchpad:
  `/var/folders/nt/zj7xhw255_l3wqq14hw4109w0000gn/T/deck-release-train-lint-eore3c9j/lint-final.log`.
- Final full `npm test` → exit 1, **3 files failed / 388 passed / 1 skipped**;
  **8 tests failed / 5221 passed / 5 skipped** (133.10s). Every remaining failure also
  reproduced in a temporary archive of baseline `c24fa82` with the same installed
  dependencies: one DL radius test (`.space-bar__run: border-radius: 6px`), six launch-page
  tests (`CHROME_ICON` missing from their mock), and one tab-strip capsule test (only
  `alpha`, expected `alpha` and `beta`). These are out of scope, not changed here.
  The Electron dev compiler timeout seen initially also reproduced on the baseline;
  it passed in the final full run. Its intermittent cause was not investigated or fixed.
- Full-suite log:
  `/var/folders/nt/zj7xhw255_l3wqq14hw4109w0000gn/T/deck-release-train-tests-pfwuu3nf/test.log`.
  Baseline comparison (four files, 9 failed / 48 passed) log:
  `/private/var/folders/nt/zj7xhw255_l3wqq14hw4109w0000gn/T/deck-release-baseline-qm1g2w8u-test.log`.
  The temporary baseline checkout is removed after comparison; logs stay in scratchpad.
- Inspected shipping output: renderer `dist/assets/index-ZRjRwX1Q.js` retains definition
  validation, development-or-file boolean resolution and validated desktop host identity;
  Electron `release-switches.cjs` retains both values, and the IPC guard still resolves
  `!app.isPackaged` before invoking a handler. This is bundle inspection, not native proof.
- Correctness, tests/Preact and security reviewers read the final ref/test fixes and found
  no remaining confirmed issues. No scanners/native runs or production cut were performed.
- Created exact-path scoped local code commits (no push):
  `dfdd68672515f348db33c09a1133f0354392d99b` — parallel workflow source checks;
  `c2ac142b7b5e8a7d779707c0ae07e47d56966f39` — stable release-cut CLI;
  `07bf0ae63abe2c3009f147eeef7f7bf9879d698c` — release-switch entrance guards.
  HEAD is `07bf0ae63abe2c3009f147eeef7f7bf9879d698c`. Only `docs/operations/release.md`
  and `docs/internals/traps.md` remain modified in this worktree, pending content approval.
- Working-tree and committed-range `git diff --check` both returned exit 0 with no output;
  committed `package-lock.json` and `CHANGELOG.md` match the base. No version cut occurred.
  Primary stays at peer HEAD `96adce1588bfda6863f2241673c680cf038494c8`, with ongoing
  DL/gallery edits; those were not staged, edited or committed. The canonical plan remains
  ignored at `.gitignore:37`, only in the primary checkout.

Latest authorized follow-up, 2026-10-03 (supersedes earlier pending-gate/doc status):

- Reproduced the eight remaining failures before editing: the three affected files reported
  **8 failed / 43 passed**. Fixed their concrete causes without weakening production guards:
  `.space-bar__run` now uses the existing `--radius-tab` (still 6px); the launch-page partial
  icon mock preserves actual exports including `CHROME_ICON`; the capsule test explicitly
  checks both unscoped and repository-scoped behavior and changes the active repository.
  No visible output or production tab filtering changed. The same three-file command then
  reported **3 files / 52 tests passed**, exit 0. The additional case covers the second scope.
- Correctness and tests/Preact follow-up readers found no remaining issues in these three
  fixes and the two approved living docs. Security review was skipped for this follow-up
  because it changes only test context, an equivalent CSS token and documentation; the
  release CLI, workflows and switch boundaries were already reviewed in the earlier pass.
  The correctness reviewer also ran the renderer TypeScript check, exit 0.
- Committed the scoped fixes and approved release runbook/switch convention. Rebasing onto
  primary main `96adce1588bfda6863f2241673c680cf038494c8` completed without conflicts. Added
  the required DL ledger closure in the isolated worktree only; it records existing
  DL-20.1 compliance and does not amend a design rule or the peer's unfinished DL content.
- Current branch: `chore/release-train`; current HEAD:
  `4a81c08d5a8000a2833132302c21a685270a2cde`. Six local scoped commits after the rebase:
  `6afd634` — parallel source checks; `5cbf3fb` — stable cut CLI;
  `d8a291e` — switch guards; `9ef82ba` — baseline gate repairs;
  `3bc9168` — approved runbook and switch convention; `4a81c08` — radius ledger closure.
  Earlier implementation commit hashes above are historical and were superseded by rebase.
- All five requested gates ran on rebased implementation HEAD `3bc9168` and returned exit 0:
  `npm run generate:menu:check` (no stale output); `npm test` (**391 files passed / 1 skipped;
  5230 tests passed / 5 skipped**, 180.40s); `npm run lint` (`All matched files use Prettier
  code style!`); `npm run build` (`built in 1m 28s`); `npm run electron:build`
  (`renamed 112 files to .cjs`, `copied electron/vendor -> dist-electron/electron/vendor`).
  Logs are retained in scratchpad:
  `/var/folders/nt/zj7xhw255_l3wqq14hw4109w0000gn/T/deck-release-final-gates-ogdbxlnd/`
  (`test.log`, `lint.log`, `build.log`, `electron-build.log`). After the five-line ledger-only
  addition, `npm test -- scripts/design-language.test.ts` returned exit 0, **18 tests passed**.
  No executable source changed after the five successful gates.
- `git diff --check` returned exit 0; the isolated worktree is clean. Version remains
  `2.2.0`; no pending release notes or version bump have been written on the branch.
- Read-only remote checks found origin/main at
  `4295957fcc2ca432b875d0afd113ad542e61e25c`; latest public stable release is
  [v2.2.0](https://github.com/mxrsv/spacevibe-deck/releases/tag/v2.2.0), published
  `2026-10-03T05:35:26Z`. These are snapshots, not exact-SHA CI or publication evidence
  for the new implementation. No push, trigger tag or new release has occurred.
- Primary still contains the peer's modified DL/gallery files and untracked gallery
  sections. The required asynchronous handoff question remains unanswered. None of those
  files was edited, staged, committed, moved or discarded by this session. Only this
  ignored canonical plan was updated in primary.

Current state: Tasks 3–5 and the review/documentation portion of Task 6 are complete.
Integration is blocked solely on primary-writer handoff. Keep this clean worktree open
until that handoff; do not remove an unintegrated implementation. Once ownership is
confirmed, recheck main/status, rebase again if main advanced, integrate without losing
peer changes and write the reviewed nonempty `## Unreleased` section on main. If main
remains dirty, the release CLI must refuse it; do not bypass that guard or stash/reset
someone else's work. Run the authorized stable cut only from a qualifying clean main,
observe its exact-SHA CI and full promotion checks, then record run URLs, assets and
measured durations here and clean up the integrated worktree. Native/manual upgrade
checks remain unrequested and are not closure prerequisites under the repository policy.
Task 7's first actual release, seven-minute target and daily cadence remain unobserved.
Do not mark this plan historical on local tests or implementation merge alone.

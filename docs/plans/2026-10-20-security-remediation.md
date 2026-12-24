# Verified remediation execution

- Started: 2026-10-20
- Status: Historical implementation record, completed 2026-10-20 in the remediation branch; merged and pushed to origin/main on 2026-10-20; primary checkout retained its unrelated WIP.
- Requirements: [security remediation spec](/tmp/deck-security-remediation-20261020/docs/specs/2026-10-20-security-remediation.md).
- Checkout: `/tmp/deck-security-remediation-20261020`
- Branch: `fix/security-remediation-20261020`; implementation base `1d6aa7cc`. Primary acquired foreign clone changes after the clean audit baseline `1fc50042`; none were overwritten.
- One writer per checkout. Accounts, local/Git/process, and lifecycle workers use their own `/tmp/deck-security-{accounts,local,lifecycle}-20261020` worktrees from the same base. Root imports reviewed diffs; no merges or pushes are authorized.

## Approach and recovery

Implement isolated, reviewable commits. Add focused regressions and observe the failure
before editing production code. Then run the affected suites with
`--exclude '.claude/worktrees/**'`, typechecks and changed-file lint/format.
No user files or production services are used in reproduction. Each completed group can
be reverted independently; no stored-data migration is planned.

The user approved correcting the demonstrated ownership, classification, transfer and
global update-consent failures. Preserve the existing flow rather than introducing a new
trust UI or broad architectural replacement.

## Execution checklist

- [x] S5–S7: account storage generation, durable logout failure, callback parsing.
- [x] S1–S2: Git observation callback isolation and bounded metadata reads.
- [x] S3–S4: programmatic paste controls and Mermaid resource loading.
- [x] S8: transfer source/destination authorization, including all reservation callers.
- [x] S11–S12: process ancestry and busy classification.
- [x] S9: authoritative application-wide update consent.
- [x] S10: atomic journal index registration/removal.
- [x] Update affected living docs and validate links. Changelog publication is deferred to an authorized main merge, as required by the repository branching rule.
- [x] Independent correctness, test-quality and security review; resolve confirmed findings.
- [x] Typecheck, targeted tests, changed-file lint/format and relevant policy checks.
- [x] Commit verified changes with exact paths; report remaining verification limits.

## Evidence and handoff

Runtime findings were rechecked at the reviewed baseline. The additional `1d6aa7cc` clone wiring is preserved.

- S3 red: metadata/formatter admitted C0/C1 controls; real xterm paste emitted two terminators. After the shared paste boundary fix, 76 focused tests passed (5 files).
- S5-S7 worker red: 4 failures reproduced cancelled exchange/profile cleanup, swallowed logout deletion failure, and malformed callback exception; then 43 focused tests passed. Independent review pending.
- S1/S2/S11/S12 worker red: 11 failures/98 tests (Git callbacks, FIFO/oversize metadata, Windows ancestry and shell workload classification).
- S8-S10 worker red: claim from wrong destination, journal index loss/staleness and missing global census demonstrated before fixes.

Initial source and tests match the reviewed baseline. Accounts UI is being developed in
another checkout; its existing plan remains separate. This remediation does not edit that
worktree or its UI. Record red/green evidence and implementation commits below as each
group completes.

## Completed evidence — 2026-10-20

| Criteria | Implementation commit |
| --- | --- |
| S5–S7 | `63d98dbe` |
| S1–S2 | `c9672199` |
| S11–S12 | `859cd75e` |
| S3 | `b8c3fc3b` |
| S4, S8–S9 | `7d1d2ed4` |
| S10 | `2523e251` |

- Integrated targeted verification (affected suites plus `scripts/` and `src/styles/`):
  `Test Files 63 passed (63)`, `Tests 1078 passed (1078)`, 25.43 seconds.
  Vitest used `--exclude '.claude/worktrees/**' --maxWorkers=2 --reporter=dot`.
- Renderer `tsc --noEmit` and Electron `tsc --noEmit -p tsconfig.electron.json`: exit 0.
- Changed-code Prettier, oxlint and `git diff --check`: exit 0.
- 155 local Markdown links in changed/new documents resolve. The full `docs-anchors.sh`
  scan reports only the inherited `AGENTS.md -> ../AGENTS.md` link, which has no parent
  workspace document in the isolated `/tmp` layout; repository content was not changed to
  conceal that environment limitation.
- First integrated run: 1075 passed, one environment failure for node-pty helper permissions.
  Running existing `scripts/fix-spawn-helper-permissions.mjs` repaired the fresh install;
  the failed test and then the complete targeted set passed. No production code was changed
  for this setup issue.
- Independent TypeScript/correctness review found the additional stdin-script form `bash -s`:
  two new PTY/census regressions failed before correction; reviewer verified 70 related tests
  passing after the `-s`/`-ls` guard. No actionable finding remained in reviewed paths.
- Independent React/test review: no actionable findings, 46 boundary tests passed, lint passed.
- Independent security review: 0 confirmed findings. Gitleaks redacted changed-path scan:
  637,678 bytes, zero leaks. Semgrep `p/default`: exit 0, no scanner errors; both format-string
  hits were refuted by fixed-literal callers. Final small classifier delta was manually reviewed.
- S4 test exercises installed Mermaid: its unprotected strict-mode image attempts a request;
  the app-session interceptor cancels it. Wiring is checked before first window creation.
  Browser transport/native behavior was not exercised. Development retains Vite-origin assets.
- S1 refuses executable filters assigned to tracked paths and skips dirty submodule traversal;
  unused global LFS config remains supported. This is not a sandbox against concurrent config
  or attribute mutation. No Git configuration on disk is changed.
- Implementation-phase local checks did not run the native app, Windows taskkill, actual update, full suite, production build, PostgreSQL/RLS deployment or production services. Subsequent main CI coverage is recorded below.

## Handoff / authorized merge boundary

The primary checkout acquired unrelated clone work and was not edited. Documentation completion commit: `fb517441`. All implementation
commits are on `fix/security-remediation-20261020` in
`/tmp/deck-security-remediation-20261020`. The owner authorized the branch push on 2026-10-20; the owner subsequently authorized merging into main on 2026-10-20. Release remains unrequested. The three worker scratch worktrees were removed after their owned diffs were verified in the committed integration branch; the integration worktree is clean and retained.
The existing Accounts UI worktree was inspected read-only for error-copy compatibility;
its files and plan were not changed. The logout warning does not promise an absent retry button.

Push completed to `origin/fix/security-remediation-20261020` on
`https://github.com/mxrsv/spacevibe-deck`. Local and remote both resolve to
`fb517441993c5037975fda878235fdafd79deca6`; ahead/behind is `0/0`, and the worktree is clean.
The normal pre-push hook passed lint/format and 823 tests in 49 files. No bypass was used.
`gh run list` returned no workflow runs for this branch immediately after the push; CI is
not reported as passed. The published branch retains its Accounts/clone base history;
`origin/main` was not changed or merged. No new commit was needed for the clean worktree.

Main merge completed from the clean integration worktree. It includes both the prior local
main `a0947148` and prior remote main `a961441b`, without modifying the primary checkout's
uncommitted workspace-drop work. Remote main is
`6da89979e996aaf14c32b4b291b184221fe3036a`; remediation `fb517441` is an ancestor.
Merge commits: `114d21f8` (local main), `1f5e90ad` (remote main).
Changelog and user-guide commit: `6da89979`; EN/VI guides rendered successfully and
all four Vietnamese translation stamps are current. Both TypeScript configurations passed.
The normal pre-push hook passed 823 tests in 49 files plus lint/format.

CI run [39400143559](https://github.com/mxrsv/spacevibe-deck/actions/runs/39400143559)
and Landing run [39400143500](https://github.com/mxrsv/spacevibe-deck/actions/runs/39400143500)
both completed successfully for exact SHA `6da89979e996aaf14c32b4b291b184221fe3036a`.
CI passed backend tests, lint, full root tests (502 files passed, 1 skipped), frontend build,
and Electron typecheck/bundle. Windows jobs were skipped by the workflow; native Windows
behavior is still unverified. Remote main was re-read and matched this exact SHA. The integration
worktree stays available because the primary main checkout still has active foreign WIP;
its local branch was deliberately not fast-forwarded underneath that work.

The following user-facing changelog substance was added to Unreleased:

- Cancelled sign-ins no longer replace later accounts; saved-credential removal failures are reported.
- Terminal paste rejects control bytes; Markdown diagrams cannot load external HTTP(S) images.
- Transfers validate their destination; updates check all windows before closing; concurrent
  session records remain discoverable for restore.
- Git observation avoids configured callbacks and special-file blocking; process classification
  preserves busy-work confirmation and rejects stale Windows ancestry.

/goal Fix S1–S12 in docs/specs/2026-10-20-security-remediation.md with verified pre-fix failures, passing focused regressions, appropriate static checks and independent review; commit only the authorized changes and report unrun native/production checks.

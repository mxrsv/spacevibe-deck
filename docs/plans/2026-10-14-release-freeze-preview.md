# Release freeze and preview build

Record: Active task plan — approach approved by the owner 2026-10-14 ("approve và viết plan"); no code written yet.
Started: 2026-10-14
Base revision: `9bea3ab5` (`main`, package version `2.9.0`, latest tag `v2.10.0`).
Canonical local path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-14-release-freeze-preview.md`.
Depends on: [2026-10-03-release-train.md](2026-10-03-release-train.md) — its branch `chore/release-train`
(6 commits ahead of `main`) is not integrated yet. No spec; requirements are the conversation's
summary below.

## Goal and evidence

Everything lands on `main`, so a release ships whatever is there. Two gaps remain after the
release train:

1. **No way to run the real signed build on a commit that is not yet released**, without
   creating a release the updater can see.
2. **No guard that the commit cut is the commit someone verified.** `release:cut` cuts clean
   `main` HEAD; if `main` moved after verification, the cut ships unverified commits.

Reference findings (scout 2026-10-14, digest `/tmp/scout-t3code-digest.md`, ideas only, both MIT):

- **t3code** freezes by building the commit of the latest *verified* nightly, not `main` HEAD
  (`docs/operations/release.md` "What the workflow does"), and has a `preview` train that builds
  any branch with no update feed. Verified by reading the file and `resolve-nightly-release.ts:95-96`.
- **Orca** cuts from an explicit `ref` and publishes dev builds to a **separate repo** so the main
  `releases.atom` (10 newest entries) is not evicted (`release-channel.ts`, `adhoc-mac-build.yml`
  header). Verified by reading both.

Already covered by the release train branch, so **not repeated here**: `release:cut`
(bump, freeze `## Unreleased`, push, wait for CI on the exact SHA, tag), the release-switch
convention (`src/lib/release-switches.ts`), draft validation in parallel with platform builds.
Unfinished features stay hidden by release switches, not by this plan.

Gaps closed 2026-10-14: the switch module and its convention were read on the branch (they cover
"feature lands before it is ready": guard mount, shortcuts, menu, IPC, restore; activation is one
commit with its `## Unreleased` note; cleanup after 14 enabled days). Orca's draft handling was
read (`publish-complete-draft-releases.mjs`, `release-policy.mjs`): it only publishes a
bot-authored RC draft with a complete asset set built from the current ref, which Deck's
`promote` already does for stable; its policy workflow deletes unauthorized releases after the
fact, which Deck's fail-closed draft makes unnecessary. No change to the tasks.

Why a prerelease is not published for previews: builds through 1.2.0 still read `releases.atom`
and take its first entry, so a published prerelease would 404 their manifest check
([release.md](../operations/release.md#what-a-release-is), DECK-103).

## Scope

Included:

- `electron-preview.yml` (new): `workflow_dispatch` with a `ref` input; builds mac (arm64) and
  Windows (x64) with the release config and `--publish never`; uploads artifacts. No draft, no
  release, no tag, no manifest published.
- `release:cut --expect-sha <sha>`: refuses unless clean `main` HEAD equals `<sha>`.
- Runbook section: verify a candidate with the preview build, then cut with `--expect-sha`.

Excluded (decided 2026-10-14, revisit only on a stated need): nightly/cron channel; Orca-style
cut from an arbitrary ref with a detached bump commit (breaks the "tag is an ancestor of
`origin/main`" rule — a fork); separate adhoc release repo and its GitHub App token; any change
to updater, signing identity or the stable tag shape.

## Tasks

| # | Task | Files | Check |
| - | ---- | ----- | ----- |
| 1 | Preview workflow, `ref` input, artifacts retained 7 days. Reuse the signing preflight and the `mac`/`windows` build steps of `electron-release.yml`; do not fork them — extract a reusable workflow only if copying would exceed one screen of steps. | `.github/workflows/electron-preview.yml` | dispatch on a scratch branch; artifacts present |
| 2 | `--expect-sha` flag and refusal message that tells the operator to re-verify. | `scripts/release-cut.mjs`, its test | unit test: HEAD equal passes, unequal refuses before any edit |
| 3 | Runbook: "Verify a candidate" section; switch-or-wait rule for commits merged during verification. | `docs/operations/release.md` | docs-compliance + docs-anchors scripts |

Task 1 and 2 are independent; 3 follows both.

## Open items and risks

- **Signing secrets on a non-`main` ref.** The Developer ID certificate would run beside code
  from the dispatched ref. Mitigation to decide in task 1: dispatch only from `main`'s workflow
  file, restrict `ref` to a branch of this repository or a SHA reachable from `origin/main`
  (no fork refs), maintainers-only write access. Hypothesis — unverified: secrets are exposed to
  `workflow_dispatch` runs whatever `ref` is checked out; the discriminating check is one real
  dispatch. If the owner does not accept this exposure, fall back to unsigned artifacts
  (`electron-builder.yml` style), which proves less about notarization.
- **Branch state.** Until `chore/release-train` lands, `release-cut.mjs` and the runbook sections
  this plan edits exist only there. Start the worktree from that branch or wait for integration;
  do not recreate them on `main`.
- **Worktree budget.** `git worktree list` shows 11 worktrees against the repo's limit of three.
  Prune finished ones (with the owner) before adding another.
- **A preview build has every release switch at its file value.** The packaged app uses
  `!app.isPackaged` to decide development, and only development turns all switches on
  ([switch convention](../internals/traps.md#release-switch-convention) on `chore/release-train`,
  `src/lib/release-switches.ts` `resolveReleaseSwitches`). A preview of a branch therefore shows a
  gated feature only if that branch carries its activation commit. Say so in the runbook section.
- **Freeze is weak by design.** `--expect-sha` only stops an unverified commit riding along;
  it does not select features. Selection is the release switches' job.

## Verification

- Task 2: the test beside `release-cut.mjs`; lint on changed files; the `scripts/` and
  `src/styles/` policy suites per [AGENTS.md](../../AGENTS.md).
- Task 1: one real `workflow_dispatch` on a scratch branch. Evidence required: artifact list;
  `gh release list -R mxrsv/spacevibe-deck --limit 3` and `releases/latest` unchanged before and
  after; `git ls-remote --tags origin` shows no new tag.
- Task 3: `bash ~/.claude/scripts/docs-compliance.sh` and `bash ~/.claude/scripts/docs-anchors.sh`.
- E2E gate does not apply (no user-facing feature or UI flow).

## Handoff

Nothing implemented. Owner decisions, 2026-10-14:

- **Signing exposure: approved.** The Developer ID certificate may run beside code from the
  dispatched `ref`, under these limits: dispatch only from the workflow file on `main`; `ref` is a
  branch of this repository or a SHA reachable from `origin/main`; no fork refs. Task 1 confirms
  with one real dispatch that secrets reach a run whose `ref` is not `main`. If they do not,
  fall back to unsigned artifacts and state in the runbook that notarization is not exercised.
- **Sequencing: wait for `chore/release-train` to land on `main`.** Tasks 2 and 3 edit
  `scripts/release-cut.mjs` and runbook sections that exist only on that branch. The primary
  checkout's writer must hand it off first, and finished worktrees must be pruned with the owner
  (11 exist, limit three) before a new one is added.

Release train integrated 2026-10-15: rebased onto local `main` and fast-forwarded as
`956507dc..bdeb5780` (5 commits; the radius-gate docs commit was dropped because the literal
`6px` no longer exists on main). Adaptations: `generate:menu*` and `scripts/generate-menu.ts`
no longer exist on main, so `source-check` runs `npm run lint`, `npm test`, `npm run build`; the
switch-gating tests observe `onOpenTaskLauncher`. **Not pushed:** local `main` is ahead of and
diverged from `origin/main`; pushing is the owner's call.

Implemented 2026-10-15 and fast-forwarded into local `main` as `c610c25c..7bec55c2`
(not pushed): `--expect-sha` in `release:cut` (task 2), `electron-preview.yml` (task 1),
runbook section "Verify the commit before cutting it" (task 3). Observed: `release-cut` and
`electron-release-config` suites pass (41 and 46 tests), `scripts/` + `src/styles/` 328 pass,
prettier clean, oxlint only the pre-existing max-lines warnings.

**Shipped 2026-10-15:** the owner chose cherry-pick, because local `main` (128 ahead, 56 behind)
had diverged from `origin/main` with real conflicts. Nine commits were cherry-picked onto
`origin/main` in a detached worktree and pushed as `9d754e19..d65b1886`. One conflict: origin
already keeps project skills at `.claude/skills/<name>/` (`landing-sync`), so `test-deck-app`
moved there and the `.agents/` plus symlink layout was dropped. The pre-push hook failed once
on `scripts/electron-dev-build.test.ts` under load (36 on the box), passed alone and on retry
(31 files, 495 tests); no bypass. Local `main` still holds the original SHAs of these commits and
stays diverged; reconcile it before the next push from it.

**Dispatch evidence (run 38611484940, `ref=main`, `d65b1886`):** resolve, mac and windows jobs
succeeded, so the signing secrets do reach a run dispatched from `main` with `ref` set to a
branch; the mac job's `codesign`, `spctl`, `stapler` and notarized-requirement checks passed.
Artifacts `deck-preview-macos` (264 MB) and `deck-preview-windows` (126 MB), expiring
2026-10-21. `releases/latest` is still `v2.10.0`, the release list is unchanged, and
`git ls-remote --tags origin` still shows 58 refs. Not exercised: a `ref` that is a bare SHA,
a refused fork SHA, and `release:cut --expect-sha` against the real remote.

Status: tasks 1-3 done. Remaining owner items: whether to mark this plan historical.

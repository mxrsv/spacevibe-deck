# Release of the Windows parity work (via the release train)

Started 2026-10-03. Status: historical — shipped as 2.3.0 on 2026-10-03 (7b3cecb).
Companion records: [2026-09-29-windows-parity.md](2026-09-29-windows-parity.md),
[2026-09-30-windows-parity-doubts.md](2026-09-30-windows-parity-doubts.md), and the other session's
[2026-10-03-release-train.md](2026-10-03-release-train.md) (approved by the owner the same day; implementation in
progress in worktree `release-train`). The manual runbook is [operations/release.md](../operations/release.md).

## Decisions (owner, 2026-10-03, in conversation)

- The four `docs(dl)` commits are approved as written.
- The released `## 2.2.0` section is restored to its tagged text (another session edited it after the tag).
- **Path A (chosen):** follow the release train. This branch carries NO version bump and its notes live under
  `## Unreleased`; `npm run release:cut` will pick the version, rename the heading, bump, push, wait for CI and tag.
  Reason: `release:cut` refuses a fresh cut when `package.json` already differs from the published baseline, and it
  requires a non-empty `## Unreleased` section above the latest version heading. The version the owner picked
  earlier, 2.3.0, is also what `release:cut` selects (a range from `v2.2.0` containing `feat` commits is a minor bump).
- Local preparation only: nothing is pushed, merged or tagged.

## The candidate

- Branch `feat/windows-parity` (worktree `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/windows-parity`),
  HEAD `32c47e9`, 41 commits on local `main` `96adce1`; pushed to `origin/feat/windows-parity` and open as
  https://github.com/mxrsv/spacevibe-deck/pull/37 (owner said "làm đi" after the list of next steps).
- Release-related content: the last commit, `docs(changelog): collect the Windows and Quick Launch notes under
  Unreleased`, restores `## 2.2.0` byte-for-byte to `v2.2.0` and adds `## Unreleased` (49 non-empty lines, every line
  at most 80 columns, 11 link targets verified). `package.json` and the lock root stay `2.2.0`, identical to `main`.
- **It ships everything on `main`**: local `main` is 8 commits ahead of `origin/main` (`4295957` = `v2.2.0`), all from
  another session (spaces by project, launcher, rail styling). Whoever pushes carries them.
- `src/telemetry/payload.ts` and `backend/` are unchanged since v2.2.0: no Worker deploy needed first.
- Opus review of the notes (written under the heading `## 2.3.0`; renaming the heading does not change the content):
  the frozen section, the workflow-style extraction and the links PASS; one false claim (Quick Launch `Ctrl ↵`) and two
  misleading ones were fixed; the scoped re-review found no new breakage.

## Evidence at `32c47e9` (run locally on macOS, 2026-10-03)

| Gate | Result |
| --- | --- |
| `npm run generate:menu:check` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run build` | exit 0 |
| `npm run electron:build` | exit 0 |
| `npm test` | **exit 0**: 402 files passed, 5494 tests passed, 5 skipped, 0 failed |
| `npx tsc --noEmit` | exit 0 |
| CI on PR #37 (run 37114512247, Ubuntu `check`, 3m44s) | **success**: Lint, Test, Build frontend, Typecheck and bundle the Electron main process all passed; `backend-check` and Vercel passed; the three Windows jobs are dispatch-only and were skipped |

Before this PR `main` carried 9 red tests from the spaces/launcher session. They were repaired here, each in its own
commit and reviewed by Opus (Approved): the launcher test mock (`9d2aeab`), the strip capsule's radius spelled with
`--radius-tab`, same 6px (`026e245`), the capsule test mount, which did not match how `App` mounts the strip
(`12ab753`, no product bug: reviewer traced the grouping), and a wait in `electron-dev-build.test.ts` (`dee17e4`;
the cause of that one flake is not proven) plus a comment fix (`32c47e9`).

## What has to happen, in order

1. **Red tests: done in this PR** (see above). CI on PR #37 decides: `release:cut` waits for green Ubuntu `Test` and
   `Build frontend` on the exact SHA it pushes, and the current `prepare` job runs `npm test`.
2. **Let the release train land** (`chore/release-train`: the `release:cut` CLI, release job dependency changes, a
   release-switch convention). Its worktree also edits `src/terminal/action-performable.ts`, `src/ui/app.tsx` and
   `src/terminal/tab-manager.ts`, which this branch touches too: agree who merges first and rebase the other.
3. **Land this branch on `main`** (needs the owner's go to push and open a PR, or a clean checkout to fast-forward;
   the primary checkout holds another session's uncommitted `docs/DESIGN-LANGUAGE.md` and gallery work).
   Rebase onto the newest `main` first (it moves daily).
4. **Cut from a clean `main` checkout**: `npm run release:cut -- --dry-run` (mutation-free: baseline, range, bump,
   notes, intended actions), then `npm run release:cut`. Invoking it is the explicit authorization for its
   documented actions (bump commit, push `main`, CI wait, `build/vX.Y.Z` tag, watch to promotion).
5. **Clean up**: remove the worktree; delete `feat/windows-parity` and the `backup/windows-parity-*` branches.
6. After promotion do not delete the release or move a tag; fix forward with a new version.

## Unverified (carry into the PR text)

No Windows device has run any of the Windows work: the native caption buttons and `env(titlebar-area-*)`, Segoe UI
weights, Ctrl+S with Monaco focused, the `noLink` dialog look, the dimmed settings rows and hooks end to end. The
release notes' fixed header already says Windows is unsigned and not runtime-verified.

## Handoff

Completed 2026-10-03 (historical). The owner chose to ship PR #37 ahead of the release train,
by the manual runbook. The branch was rebased onto `679b64c`, a focused-row/focused-pane note
was added, `## Unreleased` became `## 2.3.0`, and `package.json` plus the lock root were bumped
(`7b3cecb chore(release): 2.3.0`). That SHA was fast-forwarded onto `origin/main` (PR #37 shows
MERGED). CI run 37115360369 on it was green (Lint, Test, Build frontend, Electron bundle).
`build/v2.3.0` was pushed, and release run 37115691553 had prepare, mac, windows and promote all
succeed. `releases/latest` = `v2.3.0` with all 8 assets, and `latest-mac.yml` reads
`version: 2.3.0`. The worktree, `feat/windows-parity` (local and remote) and the four
`backup/windows-parity-*` branches were removed.
Left open: local `main` in the primary checkout is still `679b64c`, because a fast-forward would
overwrite a peer's uncommitted `docs/DESIGN-LANGUAGE.md`. `chore/release-train` must rebase onto
`7b3cecb` and resolve `agent-launch-page.test.tsx` and `tab-strip.test.tsx`.

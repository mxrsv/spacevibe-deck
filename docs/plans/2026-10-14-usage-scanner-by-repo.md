# Usage scanner: usage by repository

- **Started:** 2026-10-14
- **Status:** **Historical — completed 2026-10-15.** Implemented as `d239773c` (feature) and
  `f1586609` (CHANGELOG) on local `main`; not pushed. Released together with the details page,
  not on its own (owner, 2026-10-15). Reviewed in three `/review` iterations (final: Yes).
- **Spec:** [usage details page](../specs/2026-10-14-usage-details-page.md), R5–R6 and the
  acceptance criterion "per-repository totals sum to the machine-wide total".
- **Checkout:** worktree and branch `feat/usage-scanner-by-repo`, removed after merge.

## Approach

Each usage contribution carries the raw working directory it was recorded in. After the file
pass, the scanner resolves every cwd it has not seen before to a repository, asynchronously, and
persists the answer in the cache. The snapshot's buckets gain a `repo` dimension; everything that
sums buckets today keeps summing to the same totals.

Scope of the invariant: the scanner reads Claude and Codex only (`UsageAgent`,
`electron/usage/model.ts:95`). No new agent rows; per-repo totals over those two agents sum to
the machine-wide total.

## Verified (answers to the former tasks 1–2)

Counted key names and positions only; no message content was read.

- **Claude:** top-level `cwd` on 100% of usage lines (32,152 of 32,152 over the 300 newest
  transcripts). 115 of 984 files hold more than one distinct cwd (a mid-session `cd` into a
  worktree is common), so cwd is **per line**, not per file. The fixtures carry no `cwd`.
- **Codex:** cwd appears only on `session_meta` (`payload.cwd`, first line, sometimes repeated
  on fork/resume) and `turn_context` (`payload.cwd`), never on `token_count`. 0 of 1,886 files
  have a `token_count` before the first cwd-bearing line; 4 files have more than one cwd. The
  fixtures carry `payload.cwd`, all redacted to `"[redacted]"`.
- **Distinct cwds (real corpus):** 202. 32 are a checkout's own root, 11 a linked worktree
  root, 63 a subdirectory of their own repo, 6 inside the ancestor `~/Documents/Development`
  repo, 40 exist but are not a repo, 50 no longer exist (9 removed worktrees, 14 temp dirs).
  30 distinct common dirs.
- **Git cost:** `git rev-parse --path-format=absolute --git-common-dir` ≈ 14 ms per call;
  serially ≈ 2.1 s for every cwd.
- **Real cache:** 2.85 MB, version 1001, 2,872 files, 2,765 compacted (96%), 3,766 live
  entries, 5,372 totals.
- **Snapshot today:** 2,179 buckets, 421 KB JSON. Warm scan 67 ms; cold scan 11.5 s (tsx).
  Splitting by raw cwd: 2,397 → 3,691 transcript-derived buckets (×1.54); folding to repo lowers
  it. Estimated 650–850 KB per 5 s poll.
- **Renderer consumers are additive:** `groupByModel` (`src/lib/usage-aggregate.ts`) sums
  counters per model before `estimateCostUsd` (linear per token); `buildUsageTimeline`
  partitions by `bucketStartMs` only. Splitting a bucket by repo changes no total and no cost.
- **Telemetry:** nothing under `src/telemetry`, `electron/telemetry` or
  `electron/crash-reporting` reads the usage snapshot; telemetry counts only that the usage
  surface opened.
- **IPC:** `usage_snapshot` takes no arguments; `scripts/electron-ipc-contract.test.ts` pins
  only that. The reply shape is not guarded by any test today (the Rust serde test is gone).
- **Electron tests are not typechecked** (`tsconfig.electron.json` excludes
  `electron/**/*.test.ts`), so a type-equality test there would check nothing.

## Decisions

1. **Grouping key — fold worktrees into the repo root (owner, 2026-10-14).**
   Resolve with `git -C <cwd> rev-parse --path-format=absolute --git-common-dir`. The shipped
   string is the **repository root**: the common dir's parent when its basename is `.git`
   (normal repo and every linked worktree of it), otherwise the common dir itself (bare repo,
   submodule's `.git/modules/<name>`).
2. **Ancestor repo — climb (owner, 2026-10-14).** A subdirectory folds into the repo that
   contains it, including the ancestor case: usage in `spacevibe-workspace/` lands under the
   `Development` repo, which really tracks that directory's files. Accepted, written here so
   nobody "fixes" it into the rail's own-root rule (`electron/worktrees.ts:244-251`), which
   answers a different question.
3. **Resolution persists (review H3, N1, N2).** The cache keeps `cwd → repo root | null`. A
   stored answer is never recomputed, so removing a worktree does not move its history to a
   raw-path row. Because a stored answer is permanent, `null` ("definitively not a repo") is
   narrow: `stat(cwd)` fails with `ENOENT`/`ENOTDIR`, or git exits 128 with stderr starting
   `fatal: not a git repository`. Exit 128 alone proves nothing (a missing dir, an unknown flag
   on git < 2.31, `safe.directory` and the macOS `xcrun` shim all exit non-zero), so everything
   else — timeout, kill, spawn failure, any other stderr — is **transient**: not stored, retried
   after an in-memory backoff (`REPO_RETRY_BACKOFF_MS`, 10 min) so a broken git costs one spawn
   per cwd per window, not one per 5 s poll. The child runs with `LC_ALL=C` (stderr unlocalized)
   and without inherited `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR`, `GIT_INDEX_FILE`.
   Timeout `REPO_RESOLVE_TIMEOUT_MS` = 4 s, matching `worktrees.ts`. Accepted limitations: cwds
   already deleted before the first scan with this build stay raw forever, and so does a cwd on
   a volume that happened to be unmounted when it was first seen.
4. **What ships for an unresolved cwd.** `repo` is the raw cwd when the answer is `null` or
   still pending; `repo` is `null` only for a contribution whose line carried no cwd (none
   observed, but the type allows it). A content session labels a row with `basename(repo)`,
   minus a trailing `.git`, and must handle three consequences (review N4): a raw home-dir cwd
   labels as the username; two clones with the same basename collide (show the full path in a
   tooltip, disambiguate duplicates); a pending cwd shows as its raw path until its answer
   lands, then moves under its repo.
5. **Payload — per bucket per repo, no interning.** ×1.54 at worst over today's 421 KB. The
   poll stays 5 s while any usage surface is open. Revisit only if the measured payload exceeds
   1 MB.
6. **Privacy (owner, 2026-10-14).** Repo paths may enter the cache and IPC; they never reach
   telemetry, the backend, an error message or a `console.warn`. Rewrite the privacy header in
   `electron/usage/model.ts` and the matching sentence in `electron/sessions/list.ts:11-13`.
   Sentry scrubs only the home prefix, which is why paths must stay out of error text.
7. **Cache — bump `USAGE_CACHE_VERSION` to 1002.** First launch after the upgrade does one
   full cold scan (≈ 12 s on this machine, plus ≈ 0.5 s of git resolution at concurrency 4)
   with the dock in its loading state until the first snapshot. The cache grows by one cwd
   string per entry and total (≈ +0.5 MB on 2.85 MB); the after-measurement reports cache bytes.
8. **Golden fixture stays byte-for-byte (review C1).** It came from the Rust scanner, which no
   longer exists, so it cannot be regenerated. The parity test collapses the new snapshot back
   to `(bucketStartMs, agent, model)` by summing over `repo` and deep-equals the golden: today's
   totals are proved unchanged with Rust-derived numbers. Repo-specific behaviour is tested with
   hand-computed expectations in `scan.test.ts` / `ingest.test.ts`.

## Data shape

| Where | Field | Meaning |
| --- | --- | --- |
| `Contribution` (`model.ts:135`) | `cwd: string \| null` | Raw cwd of the Claude line, or Codex `lastCwd` at the delta |
| `FileRecord` (`model.ts:154`) | `lastCwd: string \| null` | Codex only, beside `lastModel`; survives an offset resume |
| `UsageCache` (`model.ts:188`) | `repos: Map<string, string \| null>` | Persisted resolution; holds only cwds some record still references |
| `UsageBucket` (`model.ts:113`, `src/lib/usage-snapshot.ts:33`) | `repo: string \| null` | Decision 4 |

Payload sort order becomes `(bucketStartMs, agent, model, repo)`, `null` first.

## Tasks

1. **Worktree.** `git worktree add ../../spacevibe-deck-worktrees/usage-scanner-by-repo -b
   feat/usage-scanner-by-repo main`, `npm install`. This plan is gitignored and lives only in
   the primary checkout: update it there by absolute path. Capture the "before" measurement (scratch
   script, `cachePath: null`, real home): cold ms, bucket count, JSON bytes.
2. **Model + ingest.** Add the fields above. Claude reads `line.cwd`. Codex sets `lastCwd` from
   `turn_context` always and from `session_meta` only while `lastCwd` is null (a fork/resume
   repeats the parent's `session_meta`). `addTotal` and `sortTotals` key on `(bucket, model, cwd)`;
   update all four callers: `compacted()` (`scan.ts:62`), `backfillUnknownModel`
   (`codex.ts:52`, keeps each entry's cwd), `ingestCodexLine` (`codex.ts:157`), and
   `sortTotals`. `cloneRecord` copies `lastCwd`.
   Verify: `npx vitest run electron/usage`.
3. **Resolver.** New `electron/usage/repo-resolver.ts`: async `execFile` (argv, no shell,
   timeout, `windowsHide`, scrubbed env), returns `{kind:"repo", root} | {kind:"none"} |
   {kind:"retry"}` per Decision 3; a factory holds the per-cwd backoff in memory.
   It does not reuse `worktrees.ts`'s `git()`, which folds every failure into `null` and so
   cannot separate a timeout from "not a repo". `scanAll` takes the resolver as a parameter;
   after the file pass it collects referenced cwds, carries known answers forward, resolves the
   new ones with concurrency 4, and returns the new map. A new entry sets `changed`; the
   equality check covers the map. `UsageServiceDeps` gains an optional `resolveRepo`, defaulting
   to the git one, so tests inject a stub and never spawn git.
4. **Aggregation.** `aggregateBuckets` maps each contribution's cwd through `cache.repos` and
   keys slots with `DEDUPE_SEPARATOR` between fields (review M1: paths contain spaces), then
   sorts by tuple.
5. **Cache.** Serialize `repos` as a sorted object; `fromStored` defaults `cwd`, `lastCwd` and
   `repos`. Bump to 1002.
6. **Renderer mirror.** `src/lib/usage-snapshot.ts` gains `repo`; update bucket literals in
   `src/` tests. No UI change. `electron/usage/model.ts` imports the wire types
   (`import type … from "../../src/lib/usage-snapshot"`, precedent `electron/agents.ts:16`) and
   declares a compile-time assertion that its bucket and snapshot keys equal the wire ones and
   that its snapshot is assignable to the wire snapshot; `electron:build` catches drift
   (review M2/N3). R8 forbids only renderer → main imports.
7. **Tests.** Parity: collapse-and-compare; the stub answers only `repo`/`none`, so the warm
   test still sees `changed === false`. Scan/ingest: two cwds in one Claude file stay two after
   compaction; Codex offset resume restores `lastCwd`; a repeated `session_meta` does not
   overwrite it; `backfillUnknownModel` keeps cwd; a path with spaces survives aggregation;
   resolver called once per new cwd and never on a warm poll when every referenced cwd has a
   stored answer; a transient answer is not persisted; a persisted answer survives the directory
   disappearing. Resolver: missing dir → `none`; real non-repo temp dir → `none`; real repo and
   linked worktree → the main root; unknown stderr / timeout → `retry`; a `retry` cwd is not
   re-spawned inside its backoff window; inherited `GIT_DIR` is ignored. Renderer: a bucket
   split across two repos yields the same `groupByModel` totals.
   Add `"cwd"` to the Claude fixture usage lines; the golden file is untouched.
8. **Docs and comments.** Rewrite the Rust-parity wording in `parity.test.ts`, `model.ts`
   header, `src/lib/usage-snapshot.ts` header, `docs/internals/traps.md` ("held equal by a
   golden fixture"), `docs/internals/overview.md` usage row; privacy text per Decision 6.
9. **After measurement** (same scratch script, `cachePath: null`, so no 1002 cache lands in real
   userData) and the sum-to-total check on the real corpus.

## Verification

- `npx vitest run electron/usage src/lib src/ui/usage src/usage`
- `npm run lint`
- Pre-push set from `AGENTS.md` (`scripts/`, `src/styles/`, tests beside changed files), run
  from the worktree.
- Real corpus: per-repo totals summed equal the collapsed totals; before/after cold ms, bucket
  count, JSON bytes reported.
- No E2E gate: data only, no UI flow changes.

## Review

- Iteration 3 (2026-10-14): EXECUTABLE Yes, no blockers; L1 met by the code, L2 fixed here.
- Iteration 2 (2026-10-14): Partial. N1 failure classes → Decision 3 + Task 7. N2 retry cost →
  backoff, named timeout. N3 → compile-time wire assertion (Task 6). N4 → Decision 4. N5
  `session_meta` fork → Task 2. N6 unmounted volume → accepted in Decision 3. N7 → Decision 5
  reworded. N8 → Task 1. N9 → Decision 7.
- Iteration 1 (2026-10-14): EXECUTABLE No. C1 golden regeneration impossible → Decision 8.
  H1 data shape → Data shape table. H2 resolution mechanics → Task 3. H3 removed worktrees →
  Decision 3. H4 ancestor repo → Decision 2 (owner). H5 `addTotal` callers → Task 2. M1 key
  parse → Task 4. M2 IPC test irrelevant → compile-time wire assertion in Task 6 (revised in
  iteration 2; electron tests are not typechecked). M3 privacy text → Decision 6. M4/M5 → Verified section, Decisions 5 and 7.
  L1–L3 → Approach, Task 7, Verification.

## Handoff

**2026-10-15 — merged to local `main`** as `d239773c` (feature, rebased onto `76ef8798`) and
`f1586609` (entry). Worktree and branch removed. Not pushed. History below.

**2026-10-14 — implemented, committed on the branch, not merged.**

- Checkout: `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/usage-scanner-by-repo`,
  branch `feat/usage-scanner-by-repo`, commit `088a4989` on top of `9bea3ab5`. Not pushed;
  `main` not fast-forwarded (primary checkout holds another session's uncommitted work).
- Deviation from Task 3: the cwd → repo pass (`resolveRepos`, `reposEqual`) lives in
  `repo-resolver.ts` beside the resolver, not in `scan.ts`; the `REPO_*` constants live there too.
- Review M1 was a misread: the old `aggregateBuckets` key was NUL-separated, not
  space-separated (the file reads as binary to grep). Rewritten anyway to carry `repo`.
- Verified: `npx vitest run electron/usage` 63/63; renderer usage tests green; `tsc -p
  tsconfig.electron.json` and `tsc -p tsconfig.json` clean; the wire assertion fails the main
  typecheck when a field is added to the wire bucket (mutation check); the `GIT_DIR` scrub test
  fails when the scrub is removed. `scripts/` + `src/styles/`: 275/275 on one run, a different
  timing test (`verify-electron-monaco-smoke-package`, `updater smoke CLI`) failed on two other
  runs under load; both pass alone and on a pristine `main` worktree.
- Real corpus, back to back with `cachePath: null`: total tokens identical before/after
  (13,208,921,010); buckets 2,180 → 3,145 (collapsed back: 2,180); payload 421 KB → 839 KB;
  cache 2.79 MB → 3.70 MB; 98 repo rows from 171 stored cwds; cold scan 11.6 s → 12.5–15.8 s
  (noisy, live corpus).
- Renderer over the real corpus: old and new snapshots through `agentTotals` (every range) and
  `buildUsageTimeline` (every range) are identical — integers exact, dollars within 1e-9 —
  for buckets older than two hours (newer ones grow between the two scans). No bucket has a
  `null` repo: every usage line on this machine names a cwd.
- Review: iteration 3 EXECUTABLE Yes, no blockers. L1 (one resolver for the service's life,
  so the backoff survives polls) is met: `service.ts` builds it once in the closure. L2 fixed.
- Merge held: AGENTS.md wants the `CHANGELOG.md` entry written on `main` at merge time, and the
  primary checkout holds another session's uncommitted `CHANGELOG.md` edits. Needs the owner.
- Not run: full `npm test`, `npm run build`, `electron:build` packaging, E2E (no UI flow).
- Remaining: merge (rebase, fast-forward `main`, CHANGELOG entry at merge, remove the
  worktree); the content session consumes `UsageBucket.repo` per Decision 4.

# Ignore-aware Explorer and Changes watch

Record: **Draft — awaiting owner approval.** Once the owner approves this plan, its Operating
contract is the implementing agent's authorization.
Spec: [Ignore-aware Explorer and Changes watch](../specs/2026-10-19-ignore-aware-explorer-and-changes.md)
— IGN1–IGN20, its edge cases and open questions 1–4. The spec is committed on the branch
`feat/ignore-aware-explorer`; until it merges, read it in the worktree:
`/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/ignore-aware-explorer/docs/specs/2026-10-19-ignore-aware-explorer-and-changes.md`.
Base revision: `main` `247dfc0e`.
Canonical path: this file, in the primary checkout only (`docs/plans/` is gitignored). A session
in the worktree reads and updates it by absolute path.
Host: Electron only. One new channel; the browser preview falls back to the fixed list.
Not in this plan: everything under the spec's Non-goals; the `CHANGELOG.md` entry, which is
written on `main` at merge time.

## Problem

The Changes watch announces every write under the root, ignored or not, so installs and builds
make Deck run `git status` about once a second. The tree hides four fixed names instead of what
the repository ignores. One read-only classifier built on `git check-ignore` fixes both.

## Facts this plan starts from (code at `247dfc0e`)

- **What `touch()` does today.** The recursive root watch keeps every non-`.git` filename
  ([`changes-watch.ts:214-221`](../../electron/git/changes-watch.ts), `return true` at `:219`).
  Under `.git` it keeps only what `keepsRootGitPath` (`:79-89`) keeps, which drops
  `info/exclude`. A null filename touches (`:192-194`). `touch()` (`:169-179`) arms one
  100 ms timer on the first kept event, ignores later events while it is armed, and emits once
  when it fires. No path is classified. The git-dir watch (`:222-228`) keeps `index` and `HEAD`.
  `findGitDir` lives at `:93-116`; its test is `changes-watch.test.ts:244-249`.
- **Spawning git.** `runnerFor` ([`changes.ts:120-159`](../../electron/git/changes.ts)) gives
  argv, `--no-optional-locks`, `-C`, the cleaned environment (`:86-114`), 10 s and 16 MiB, with
  stdin input. Its callback (`:135-153`) folds every non-zero exit without a known cause into
  `failed` and drops stdout. For `check-ignore`, exit 1 means "none ignored".
- **Channels.** Explorer channels are registered in
  [`register-explorer.ts:25-43`](../../electron/ipc/register-explorer.ts) and named in
  [`channels.ts:118-134`](../../electron/ipc/channels.ts). The preload allowlist is
  `INVOKABLE_CHANNELS` (`channels.ts:275-278`, read by `preload.ts:11-36`), so a `CHANNELS`
  entry is enough. The contract test pins payloads per channel, as
  `scripts/electron-ipc-contract.test.ts:219` (`create_entry`) and `:235` (`git_changes`) do.
  `registerChanges()` and `registerExplorer()` are called at `electron/main.ts:524,530`.
- **Guards.** `assertInsideRoot` and `resolveRoot`
  ([`path-guard.ts:74-135`](../../electron/fs/path-guard.ts)) use `fs.realpathSync`.
  `listDir` builds row paths from `assertInsideRoot`'s answer
  ([`read.ts:136,152`](../../electron/fs/read.ts)); `stat_files` rejects a malformed or oversized
  batch with typed errors (`read.ts:30-44,200-208`).
- **Renderer.** [`FileClient`](../../src/files/file-client.ts) (`:57-75`) is faked in about 20
  test and gallery files, so a required method breaks `tsc` across them. The tree model's
  `EXCLUDED_NAMES`, `isVisible`, `visibleEntries`, `TreeRow` and `flattenTree` are at
  [`file-tree.ts:34-39,53-58,89-91,99-106,129-181`](../../src/files/file-tree.ts); `flattenTree`
  has about 12 positional call sites in `file-tree.test.ts`. The store's `FileSurfaceState`,
  `EMPTY_SURFACE`, `setShowHidden`, `setListing` and `treeRows` are at
  [`file-surface-store.ts:44-70,327-329,351-362,374-386`](../../src/files/file-surface-store.ts).
  The controller's `loadListing` is `:225-243` and its create-time hidden-filter block `:508-517`
  ([`file-surface-controller.ts`](../../src/files/file-surface-controller.ts), 768 lines).
  `handleTreeChange` is [`tree-refresh.ts:89-100`](../../src/files/tree-refresh.ts), which has no
  test file yet. The reveal filter is [`tree-reveal.ts:78-80`](../../src/files/tree-reveal.ts)
  and its re-arm [`use-reveal-active-document.ts:46-54`](../../src/files/ui/use-reveal-active-document.ts).
  The toggle wiring is `file-tree-view.tsx:206-212,363-376` and the cluster
  `tree-root-actions.tsx:106-151`.
- **Styles.** Tree rows are [`14-dock.css:256-320`](../../src/styles/14-dock.css): base
  `:256-276`, hover `:280-283`, `.is-active` `:294-297`, `.file-tree__name` `:312-320`. The file
  is 779 lines. The policy suites in `src/styles/` and `scripts/` constrain a new rule like
  this: a colour must be a token (DL-2.1), a radius must sit on the DL-20.1 scale, and any new
  `font-weight` needs a Windows ledger entry in `21-windows-weights.css`, which
  `windows-weights.test.ts` enforces. A colour-only rule needs no ledger entry.
  `design-language.test.ts` resolves every `DL-N.M` cited in code and docs.
- **Icons.** `FunnelSimple`, `FunnelSimpleX`, `FolderDashed` and `EyeClosed` exist in the
  installed `@phosphor-icons/react`; none is in `icon-system.test.ts`'s retired list.
- **Git behaviour** is measured in the spec's Background (git 2.51.0): exit codes, index
  awareness, batch poisoning by a submodule or `../` path, `core.ignorecase`, an ignored working
  directory, and the index left untouched.
- **Docs that will be wrong after this change.**
  [`file-surface.md:37-41,69-83,113-122,156-160`](../../docs/internals/file-surface.md); DL-19.9
  and DL-19.10 ([`DESIGN-LANGUAGE.md:812-841`](../../docs/DESIGN-LANGUAGE.md));
  [`getting-started.md:111-112`](../../docs/user/getting-started.md) says `node_modules` stays
  hidden; [`traps.md:178-180`](../../docs/internals/traps.md) still says hidden files cannot be
  hidden again, which has been stale since the Show hidden toggle shipped; the comment at
  `file-tree.ts:27-33`. The parent spec's EXP6 (`:127-129`), slice 7 row (`:155`) and open
  decision 5 (`:191-193`) need to point at the new spec.
- **Checkout.** The worktree exists at
  `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/ignore-aware-explorer` on
  `feat/ignore-aware-explorer`, at `247dfc0e`, clean, with `node_modules` installed. The primary
  checkout holds another session's uncommitted work and is not edited, except for this plan's
  handoff.

## Operating contract

**Decided — do not re-ask.** The spec's decisions 1–5, IGN1–IGN20, the open questions as the
owner answers them at approval (the recommendation where the owner does not say), and every
item ticked below.

**Decide alone, then record** one line each, with the reason, under "Decided alone" in the
handoff: function and type names; the classifier's internal structure; the Show ignored files
glyph pair (proposed `FunnelSimple` while ignored entries are hidden, `FunnelSimpleX` while they
are shown); the exact status-line wording beyond IGN17's example; test shapes; how the E2E
fixture becomes a tab; deleting code left without callers. Never write "Needs owner decision"
for these.

**Hard stops — the only reasons to stop and ask:**

1. A Fork from [AGENTS.md](../../AGENTS.md#forks): PTY ownership, process classification, the
   window coordinator, tab materialization, layout or close/quit coordination; bundle, signing,
   release channel, updater or version configuration; a sibling repository.
2. A new dependency of any kind.
3. A change to a DESIGN-LANGUAGE Part I invariant, beyond text the owner approved with spec open
   question 1. Rewriting the Part II patterns DL-19.9 and DL-19.10 is not a stop (T5). Never
   delete a `**DL-N.M**` marker.
4. A failing gate that cannot be attributed. First rerun it on a pristine checkout of
   `247dfc0e`; a failure there belongs to someone else and is recorded, not fixed. Known flakes:
   `search-bar`, `prompt-popover` teardown, `codex-integration` EPIPE, and `scripts/` timing
   tests under load.

On a hard stop: commit what is green, write the blocker and two or three options with a
recommendation in the handoff, and end the session.

**Eye review is a merge condition, not a stop.** DL-19.9 and DL-19.10 are patterns, and AGENTS.md
rewrites a pattern once the owner has seen the result. T6 saves screenshots to scratch and lists
them in the handoff. T5 writes the pattern text on the branch, and the owner reviews it with the
screenshots before merging. A rejection means another pass, not a stop.

**Where it runs.** Only in the worktree above, by absolute path; never in the primary checkout.
Implementing agents run on Sonnet. One Electron instance at a time, always with an isolated
`userData`; never a plain `npm run electron:dev`, which writes the owner's real `workspaces.json`.

**Commits.** One per task, conventional with a scope, for example
`feat(ignore-classifier): …`, `feat(changes-watch): …`, `feat(explorer): …`,
`docs(file-surface): …`. Stage a new file with `git add -- <new>`, then commit with
`git commit -- <paths>`. Never `git add -A`, `git commit -a`, `stash`, `reset` or `clean`.
**Never push and never merge into `main`;** the owner merges. End each message with the
implementing session's attribution line.

**Gates.** Exact commands, all run in the worktree. Report each as passed, failed or unrun,
with its last output lines.

- After every task, on that task's files: `scripts/check-changed.sh <files>`. It runs prettier
  (writing), `tsc --noEmit` over the project, oxlint and the test file beside each changed
  source file.
- Before reporting the branch ready, the pre-push set that will run on the owner's push:
  `npx oxlint --quiet <changed sources>`,
  `npx prettier --check --ignore-unknown <changed files>`, and
  `npm test -- scripts/ src/styles/ <sibling tests>`. Prefix them with
  `unset $(git rev-parse --local-env-vars)`, as the hook does, so temp-repo tests cannot inherit
  `GIT_DIR`.
- E2E (T6): `npm run build && npm run electron:build`, then the
  [`test-deck-app`](../../.claude/skills/test-deck-app/SKILL.md) recipe.
- The full `npm test` is CI's job. Report it unrun unless the owner asks for it.

**Done.** T0–T6 ticked; gates reported; E2E walks recorded; screenshots listed; spec status
updated; the parent spec repointed; handoff written with the proposed `CHANGELOG.md` Unreleased
line. The branch is not merged.

## Approve with this plan (one batch)

- [ ] **Spec open questions 1–4**, as recommended: `--text-faint` read as DL-3.4's "hint" with no
  invariant edit; the fallback list counts as ignored; a watch window holding a submodule path
  fails open; dimmed rows carry a short "Ignored" description.
- [ ] **P1. Budgets.** The watch waits 500 ms for a verdict and the tree 300 ms, each a named
  constant in its own process. The tree is the shorter one because a user is waiting on a
  click; the watch sits inside the scheduler's 1 s max wait. Turned down: no budget, where a
  hung git delays a listing by up to 10 s.
- [ ] **P2. Channel shape.** `ignored_paths { root, directory, names }`, with names relative to
  `directory`. That is one realpath per call instead of one per entry, and containment holds by
  construction. Turned down: (b) absolute paths, which need a realpath each and turn a 10,000-entry
  directory into 10,000 synchronous calls; (c) an `ignored` field on `list_dir`, which would
  make every listing wait on git and fail when git does.
- [ ] **P3. One process-wide classifier**, created lazily inside `ignore-classifier.ts` and used by
  both registrations, so `main.ts` is untouched. Tests construct their own.

## Tasks

### T0. Commit the spec (docs(specs))

- [ ] Fold the owner's open-question answers into the spec, then commit it alone with
  `git add -- docs/specs/2026-10-19-ignore-aware-explorer-and-changes.md` and
  `git commit -- docs/specs/2026-10-19-ignore-aware-explorer-and-changes.md`.

### T1. Classifier (feat(ignore-classifier))

- [ ] Create `electron/git/git-dir.ts`. Move `findGitDir` there from `changes-watch.ts:93-116`
  unchanged, and add `findCheckout(directory)`, which returns `{ top, gitDir, commonDir }` or
  null. `commonDir` follows `<gitDir>/commondir` when that file exists. Point `changes-watch.ts`
  at the new module. Move the `findGitDir` test to `electron/git/git-dir.test.ts` and add
  linked-worktree and submodule `.git`-file cases.
- [ ] Make `runnerFor`'s failure arm carry the exit code as an optional field, with nothing else
  changed: `failure()` ignores it, `readChanges` behaves byte-identically, and
  `electron/git/changes.test.ts` stays green unmodified.
- [ ] Create `electron/git/ignore-classifier.ts` with `createIgnoreClassifier(deps)` and a lazy
  shared instance. Its answer is `classified` (a set of ignored inputs) or `unavailable` (with a
  reason), and it never rejects. It takes a root, a canonical working directory and relative
  paths. Behaviour per IGN1–IGN4:
  - input validation, and `/` separators on Windows;
  - exit 1 read as none ignored, any other non-zero exit as `unavailable`;
  - the stamp generation over the `.gitignore` chain, `commonDir/info/exclude` and
    `gitDir/index`, with no verdicts cached when `findCheckout` finds nothing;
  - the 20,000-path cache and the 256-directory memo, each cleared wholesale;
  - the ancestor directories of each input added to the batch, so the ignored directories are
    learned;
  - an ignored root checked with `.` from `-C root` and cached under the same stamps.
- [ ] Create `electron/git/ignore-classifier.test.ts`. Use temp repositories made with `fs` and
  `git init`, an environment free of `GIT_*`, and no network. Cover every IGN1–IGN4 acceptance
  item, a submodule batch failing with `unavailable`, and an injected runner for the timeout and
  overflow cases.
- Acceptance: IGN1–IGN4. `git diff --stat 247dfc0e -- electron/` shows only these files.

### T2. Changes watch (feat(changes-watch))

- [ ] `electron/git/changes-watch.ts`:
  - `ChangesWatchOptions` gains an optional classifier. Without one the behaviour is today's,
    except that `.git/info/exclude` now emits;
  - each window collects canonical-relative paths and sets a force flag for always-emit paths
    (IGN5). A `.gitignore` path is classified by its directory, and a path with a nested `.git`
    segment by the directory holding it (IGN1);
  - `keepsRootGitPath` keeps `info/exclude`. No existing test covers `info/`
    (`changes-watch.test.ts:237-241`), so add one assertion there;
  - when the timer fires, the window classifies, racing a 500 ms budget, and emits per IGN5–IGN6
    (fail open, the 10,000-path cap, at most one classification in flight per sender);
  - after the await it re-checks `senders.get(sender) === state`;
  - the header comment is updated.
- [ ] `electron/ipc/register-changes.ts` passes the shared classifier.
- [ ] Extend `electron/git/changes-watch.test.ts`, using a fake `io.watch`, a fake classifier and
  fake timers, with every IGN5–IGN7 acceptance item. Include `info/exclude` emitting, a released
  sender dropping a late answer, and the 600 ms emit when the classifier never answers.
- Acceptance: IGN5–IGN7. The existing `changes-watch` tests pass unmodified apart from the added
  `info/exclude` assertion.

### T3. Channel (feat(explorer))

- [ ] In `electron/ipc/channels.ts`, add `ignoredPaths: "ignored_paths"` to the explorer block,
  with an Electron-only comment like `createEntry`'s that states the flat payload (R6).
- [ ] Create `electron/fs/ignored-names.ts` and its test. It does the guard (`assertInsideRoot`
  for `directory`), the names validation and the 10,000 cap, throwing typed errors like
  `stat_files`. It calls the classifier with the canonical directory as the working directory
  and maps the answer to `{ kind: "classified", ignored }` or `{ kind: "unavailable", reason }`.
- [ ] In `electron/ipc/register-explorer.ts`, add one handler that destructures
  `{ root, directory, names }`.
- [ ] In `src/files/file-client.ts`, add the mirrored reply type and an **optional**
  `ignoredNames?(root, directory, names)` on `FileClient`. A client without it is a host
  without it. `defaultFileClient` implements it with
  `invoke<…>("ignored_paths", { root, directory, names })`. No `FileClient` fake changes, and
  `tsc --noEmit` is the proof.
- [ ] In `scripts/electron-ipc-contract.test.ts`, pin `["root", "directory", "names"]` on both
  sides, beside the `git_changes` case.
- Acceptance: IGN19; `npm test -- scripts/electron-ipc-contract.test.ts` passes.

### T4. Tree, toggle and dim (feat(explorer))

- [ ] `src/files/file-tree.ts`:
  - `EXCLUDED_NAMES` splits into `ALWAYS_HIDDEN` (`.git`) and `FALLBACK_IGNORED` (`node_modules`,
    `dist`, `target`);
  - `isVisible` and `flattenTree` take an optional trailing ignore view: the per-directory
    verdict sets plus `showIgnored`. Without it, every listing uses the fallback, so the existing
    positional call sites keep their meaning;
  - `TreeRow` gains `ignored`;
  - the comment at `:27-33` is rewritten.
  Update `file-tree.test.ts` and the comment at `src/files/ui/file-icons.ts:10`.
- [ ] `src/files/file-surface-store.ts` gains `showIgnored` (default false), per-directory verdict
  sets beside `listings`, `setShowIgnored`, an optional verdict argument on `setListing`, a
  `setIgnored` for a late answer, and `treeRows` passing the view.
- [ ] Create `src/files/listing-ignore.ts`. It asks `client.ignoredNames` for one listing's names
  (excluding `.git`), races 300 ms, returns the set or null, and hands a late answer to a
  callback (IGN11, IGN15).
- [ ] Create `src/files/created-entry-filters.ts`. After the parent's re-list it turns on
  whichever filters hide a created entry and writes one status line (IGN17). The controller's
  hidden block at `:508-517` moves into it.
- [ ] `src/files/file-surface-controller.ts`: `loadListing` calls `listing-ignore` and writes the
  listing and its verdict together; a late answer applies only while the listing generation
  matches. `createEntry` calls `created-entry-filters`. The file stays under 800 lines; if it
  would not, move `loadListing` into its own module.
- [ ] `src/files/tree-refresh.ts`: a changed `.gitignore` schedules every visible directory at or
  under its parent (IGN16). Create `src/files/tree-refresh.test.ts`.
- [ ] `src/files/tree-reveal.ts` and `src/files/ui/use-reveal-active-document.ts` use the same
  visibility and re-arm when `showIgnored` turns on (IGN18).
- [ ] `src/files/ui/tree-root-actions.tsx` adds the sixth `ClusterButton`
  (`id="file-tree-show-ignored"`, label "Show ignored files", `pressed`, the glyph pair)
  between Show hidden files and Refresh. `src/files/ui/file-tree-view.tsx` adds `toggleIgnored`
  (`setShowIgnored`, then `refreshTree`, like `toggleHidden`), the props, the `is-ignored` row
  class and, per open question 4, the row's description.
- [ ] `src/styles/14-dock.css`: one rule, `.file-tree__row.is-ignored { color: var(--text-faint); }`,
  with a one-line comment citing DL-19.9. Place it after the base rule (`:276`) and **before**
  the hover rule (`:280`): at equal specificity the later hover and `.is-active` rules then
  raise an ignored row like any other. The name inherits the row's colour, so no
  `.file-tree__name` rule is needed. No weight, radius or token is added, so no ledger entry is
  needed.
- [ ] Tests beside each change: `file-tree.test.ts` (IGN9–IGN12), `file-surface-store.test.ts`
  (per-workspace default), `file-surface-controller.test.ts` (IGN15, IGN17, fallback on a
  rejected call and on a fake client without `ignoredNames`), `tree-reveal.test.ts` and
  `ui/file-tree-reveal.test.tsx` (IGN18), `ui/tree-root-actions.test.tsx` and
  `ui/file-tree-view.test.tsx` (IGN13, IGN14).
- Acceptance: IGN9–IGN18; `npm test -- src/styles/ scripts/design-language.test.ts` passes.

### T5. Docs (docs(file-surface), docs(design-language), docs(specs))

- [ ] Rewrite in place:
  - [`docs/internals/file-surface.md`](../../docs/internals/file-surface.md): the tree bullet
    (git's verdict, the fallback list, `.git`, why the canonical directory is git's working
    directory); the root-row bullet (six controls, Show ignored files and `refreshTree`); the
    reveal bullet; the Changes-watch bullet (classified windows, fail open, the stamped cache);
    the guards bullet (`ignored_paths` and its cap).
  - DL-19.9: six controls, 107px, the toggle, and the dimmed tone named.
  - DL-19.10: an ignored entry while Show ignored files is off.
  - [`getting-started.md:111-112`](../../docs/user/getting-started.md) (D12).
- [ ] Delete the stale [`traps.md:178-180`](../../docs/internals/traps.md) limitation (in-scope
  drift: the toggle family this change extends).
- [ ] In the parent spec, mark EXP6 superseded with a link, point the slice 7 row at the new
  spec, and close open decision 5 with the owner's 2026-10-19 decision. In the new spec, set the
  status to Built, pending the owner's eye review and merge.
- [ ] Leave `CHANGELOG.md` untouched on the branch. Put the proposed Unreleased line in the
  handoff.
- Acceptance: `npm test -- scripts/design-language.test.ts` passes; no living-doc sentence still
  claims the fixed list.

### T6. Gates and E2E (no commit; evidence in scratch)

- [ ] Run the gates above on every changed file.
- [ ] E2E per [`test-deck-app`](../../.claude/skills/test-deck-app/SKILL.md), on macOS (the
  recursive watch only exists there and on Windows):
  - scratch `userData`, `CLAUDE_CONFIG_DIR` and stub agents outside the repo;
  - a scratch `git` shim first on `PATH` that logs each argv and execs the real git;
  - a scripted fixture repository:
    - `.gitignore`: `node_modules/`, `*.log`, `coverage/` and `!keep.log`;
    - tracked `dist/out.js` and `target/x`;
    - `build/`, ignored, with one force-added file;
    - a nested `src/` with its own `.gitignore`;
  - a plain folder holding `node_modules/`.
  Walk and record:
  1. Defaults: ignored entries are hidden, `dist/` and `target/` are shown, and `.git` is
     absent (IGN9, IGN10).
  2. The toggle on: ignored rows appear dimmed and the button reads `aria-pressed="true"`. A
     second workspace is unaffected, and the toggle is off after a relaunch (IGN13, IGN14).
  3. Keyboard: Tab reaches the root row and then its cluster, and Enter on Show ignored files
     toggles it without collapsing the root (IGN13).
  4. Creating `debug.log` with the toggle off turns it on, shows the status line and focuses the
     row (IGN17).
  5. Adding `src/gen/` to `src/.gitignore` while `src/` is expanded hides `gen/` without a
     Refresh (IGN16).
  6. With Changes shown and no focus change, 5,000 files written under `node_modules/` produce
     no `status` line in the shim log and a bounded number of `check-ignore` lines (IGN8). The
     burst includes a `node_modules/dep/.gitignore` and a `node_modules/dep/.git/HEAD`.
  7. An edit to a tracked file is listed within 1 s, and so is an edit to the force-added file
     under `build/` (IGN7, IGN8).
  8. In the plain folder, `node_modules` is hidden and shown dimmed with the toggle on (IGN11).
  9. With the shim exiting 127 for `check-ignore`, the tree uses the fixed list and the status
     line stays clear (IGN11).
  10. Screenshots at a 360px dock with no document and with a document open (a 144px list). For
      each, record whether the root row's `scrollWidth` exceeds its `clientWidth` (IGN20).
  Save screenshots and the shim log to scratch and list them in the handoff.
- [ ] Report the full `npm test` unrun unless asked.

## Handoff

- 2026-10-19 (T0-T3 done by the Sonnet implementing agent): branch `feat/ignore-aware-explorer` in
  `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/ignore-aware-explorer`, base
  `247dfc0e`, not pushed, not merged. Commits: `c940b94f` docs(specs) (status Approved, questions
  1-4 answered as recommended), `beffbf29` feat(ignore-classifier), `9a2b5407`
  feat(changes-watch), `429fa9c6` feat(explorer) (channel). **Remaining: T4 (tree, toggle, dim),
  T5 (docs), T6 (gates, E2E).**
- Interface for T4: channel `ignored_paths`, flat `{ root, directory, names }`; facade
  `FileClient.ignoredNames?(root, directory, names): Promise<IgnoredNamesResult>` (optional, in
  `src/files/file-client.ts`); reply `{ kind: "classified"; ignored: readonly string[] } |
  { kind: "unavailable"; reason: string }`. `names` are single segments of `directory` (at most
  10,000, no separator); `ignored` holds the names git ignores, spelled as sent. A bad directory
  or malformed/oversized names reject (typed errors); a git failure never rejects.
- 2026-10-19 review fixes: `d6b1e327` fix(ignore-classifier) and `aeeb6318` docs(specs). (1) A
  generation counter bumps on every reset; a call whose generation moved while git ran discards its
  answer and retries (3 tries, then `unavailable: changing`), so no late verdict is cached.
  (2) Paths go to git as `./name` and the prefix is stripped from answers (`./:secret` and
  `./:(glob)x` verified with git 2.51); a backslash and a drive letter are separators/absolute
  only on win32. (3) Verdicts and remembered directories are keyed by the governing git dir.
  (4) Spec states the linked-worktree `info/exclude` limit (stamp catches it, the watch does not
  emit); stamps and roots maps are now bounded (8,192 files / 256 roots, wholesale clear). Gates:
  oxlint, prettier, tsc clean; `npm test -- electron/git electron/fs electron/ipc
  scripts/electron-ipc-contract.test.ts` 21 files, 348 tests passed.
- Decided alone: `runnerFor`'s failure arm gained optional `exitCode` (set for `failed` and
  `not-repository`). The classifier is `classify(root, directory, paths)`: `root` and `directory`
  are canonical, `paths` relative to `directory`. A path that is unsafe (absolute, `..`, NUL, empty,
  or starting with `.git`) is never sent and reads as not ignored; a nested `.git` takes its
  owner's verdict. Stamps are taken before the spawn; a path under a remembered ignored directory
  stamps only the chain above that directory. The root check skips the spawn when the root is
  the checkout top; no checkout found means spawn, no cache. The watch routes a root-level
  `.gitignore` as always-emit, a nested one by its directory. A capped window emits at once and is
  still classified for the cache. `findGitDir` moved to `electron/git/git-dir.ts` with its test,
  which was removed from `changes-watch.test.ts`. `ignored-names.ts` treats `\` as a separator
  only on Windows. The shared classifier is `sharedIgnoreClassifier()`; `register-changes.ts`
  uses it, `main.ts` untouched.
- Found: none contradicting the plan. `check-changed.sh` ran the sibling `changes.test.ts`
  unmodified and green.
- Gates (worktree, `GIT_*` unset): `scripts/check-changed.sh` per task, passed (last: 2 files, 24
  tests). Pre-push set: `npx oxlint --quiet <changed .ts>` passed (no output); `npx prettier
  --check --ignore-unknown <15 files>` "All matched files use Prettier code style!"; `npx tsc
  --noEmit` clean; `npm test -- scripts/ src/styles/ electron/git/ electron/fs/ electron/ipc/`
  "Test Files 42 passed (42), Tests 656 passed (656)". Full `npm test`, build, Electron: unrun.
- 2026-10-19 (T4-T5 done by the Sonnet implementing agent): commits `585e8953` feat(explorer)
  (tree, toggle, dim), `954c53c9` docs(file-surface), `f60876a9` docs(design-language),
  `5fa2c95d` docs(specs). Not pushed, not merged. **Remaining: T6 (E2E per the flow list in the
  plan, screenshots) and the owner's eye review of DL-19.9/DL-19.10 text.** CHANGELOG.md untouched.
- T4 Decided alone: `FALLBACK_IGNORED` / `ALWAYS_HIDDEN` replace `EXCLUDED_NAMES`; `IgnoreFilter`
  (per directory) and `IgnoreView` (verdicts + `showIgnored`) are the optional trailing arguments
  of `isVisible`/`visibleEntries`/`flattenTree`, and `RevealState.ignore` is optional too, so old
  call sites keep their meaning. `TreeRow.ignored` is required (two test row literals updated).
  Store: `showIgnored`, `verdicts` (Map dir -> Set of names), `setShowIgnored`, `setIgnored`, and
  `setListing(..., verdict?)` where a Set records, `null` drops (fallback) and `undefined` keeps
  the previous verdict. `listing-ignore.ts` (`listingVerdict`) races 300 ms, returns `undefined`
  for "late"; a rejected call logs `console.debug` only. Names exclude `.git`; an empty name list
  gets an empty verdict without a call. A late verdict also calls `refreshWatch()`. Glyphs
  `FunnelSimpleX` (off) / `FunnelSimple` (on), already in the installed Phosphor package. Row
  description is `aria-description="Ignored"`. CSS is one colour rule in `14-dock.css` (785/800
  lines), no ledger entry. `created-entry-filters.ts` (`showCreatedEntry`) now runs AFTER the
  parent's re-list (the verdict is in that listing), so the hidden-name status is set after the
  expand/re-list rather than before; one message names both filters. Controller tests are in a
  new file `file-surface-controller-ignore.test.ts` because `file-surface-controller.test.ts` is
  already 1018 lines; the existing createEntry tests pass unmodified. Controller is 770 lines.
- Known limit: if a created name's verdict is still in flight (past 300 ms) the check uses the
  fallback list, so a late "ignored" verdict can hide the new row after focus lands; the toggle
  is not turned on in that case.
- Gates (worktree, `GIT_*` unset): `scripts/check-changed.sh` on all changed files passed (12
  files, 232 tests); `npx oxlint --quiet <changed .ts/.tsx>` passed; `npx prettier --check
  --ignore-unknown <all changed files>` "All matched files use Prettier code style!"; `npx tsc
  --noEmit` exit 0; `npm test -- scripts/ src/styles/ src/files/ src/gallery electron/git/
  electron/fs/ electron/ipc/` "Test Files 80 passed (80), Tests 1315 passed (1315)". One earlier
  run of the wider set had `scripts/electron-dev-build.test.ts` time out under load; it passes
  alone (6/6) and in the final run (known scripts/ timing flake). `docs-anchors.sh` in the
  worktree reports only `AGENTS.md:4 [../AGENTS.md]` (the worktree has no workspace parent;
  pre-existing). Full `npm test`, build, electron:build, Electron, E2E: unrun.
- E2E: unrun (T6). Flows to walk: plan T6 items 1-10 (defaults, toggle + per-workspace + relaunch,
  keyboard Enter without collapsing root, create `debug.log`, `.gitignore` edit re-list, 5,000
  ignored writes with the git shim, tracked + force-added edits within 1 s, plain folder fallback,
  shim exit 127, 360px overflow with and without a document).
- Screenshots for eye review: none yet.
- Proposed `CHANGELOG.md` Unreleased line: "Explorer hides what your repository's .gitignore
  ignores (a tracked `dist/` is now shown), with a new Show ignored files button that lists
  those entries dimmed; the Changes list no longer refreshes while installs or builds write only
  ignored files."
- Remaining / blockers: T6 and the owner's eye review; no blockers.

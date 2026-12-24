# Windows parity: names, not paths

Started 2026-09-29. Status: implemented and reviewed 2026-09-30, corrected 2026-10-03, on branch `feat/windows-parity` (not merged). Wave 1 of the `windows-parity` spec
(`2026-09-29-windows-parity.md`), findings F3 and F4.

## Goal

On Windows the rail, the recents lists, the launcher and quick launch show `deck`, not
`C:\Users\me\code\deck`, and the create-worktree form suggests a usable Windows path.

## Tasks

### 1. `workspaceLabel` cuts on both separators. Size S, renderer.

- `src/lib/workspace-label.ts:18-32`: strip trailing `/` and `\`, cut at the last of either
  (the pattern `src/lib/path-name.ts:15` already uses). A drive root (`C:\`) displays as `C:\`.
- Do NOT touch `normalizeWorkspacePath` in the same file: it is the tab and journal identity key.
- Callers need no change: `src/ui/agent-rail-model.ts` (634, 682, 717-718, 822, 954-967),
  `src/launcher/*`, `src/open-board/*`.
- Tests: pin every existing POSIX case unchanged; add `C:\Users\me\code\deck` → `deck`,
  `C:\Users\me\code\deck\` → `deck`, `C:\` → `C:\`, UNC `\\server\share\deck` → `deck`.

### 2. `suggestWorktreeDest` keeps the input's separator. Size S, renderer.

- `src/lib/worktree-path.ts:10-23`: find the parent at the last of `/` or `\`, and join with
  the separator the repo path uses. POSIX output stays byte-identical.
- Tests: pin the POSIX cases; add `C:\code\deck` + `feat/x` → `C:\code\deck-worktrees\feat/x`
  (the branch keeps its own slashes; git accepts both on Windows).

## macOS guarantee

Both functions return the same string for any input without `\`. The pinned POSIX tests are
the proof.

## Verification (when asked)

`npx vitest run src/lib/workspace-label.test.ts src/lib/worktree-path.test.ts` and
`npx tsc --noEmit`.

## Handoff

2026-09-30. Implemented by Sonnet 5.5, reviewed by Opus 5.5: approved, 0 Critical, 0 Important.
Worktree `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/windows-parity`, branch
`feat/windows-parity`, commits `7f4c37c` (`workspaceLabel`) and `450632f` (`suggestWorktreeDest`).

Observed: `npx vitest run src/lib/workspace-label.test.ts src/lib/worktree-path.test.ts` 23/23
(implementer, reviewer and controller each ran it); `npx tsc --noEmit` exit 0. macOS guarantee:
the old (`a22f420`) and new functions agree on 299,593 backslash-free inputs (reviewer's own
run). Not run: full `npm test`, `npm run build`.

Unverified (no Windows device): the host delivers backslash paths to every label surface;
`git worktree add` accepts `C:\code\deck-worktrees\feat/x`; how the labels look on Windows.

Known, accepted: a repo at a drive root (`C:\`) or a share root gets an unusable destination
suggestion (was equally broken before); `C:\` labels `C:\` but `C:/` labels `C:` (fixing it would
change output for a backslash-free input). Minor comment nits deferred to the final review.

SHAs above were rewritten on 2026-10-03 when the branch was rebased onto `main` (`f11d896`); the pre-rebase SHAs are in `2026-09-30-windows-parity-doubts.md`.

Final-review correction 2026-10-03 (`20a75e2`): the whole-branch Opus review found that the two
functions changed macOS output for a path containing a literal backslash (`/Users/me/a\b` labelled
`b`; a different worktree destination), because the first proof covered only inputs WITHOUT a
backslash. Both now apply the Windows logic only to Windows-shaped input — `isWindowsPath`
(`src/lib/path-name.ts`, `/^(?:[A-Za-z]:|\\\\)/` on the trimmed path) — and run the original `main` logic
byte for byte otherwise. Two macOS pins added. Observed: the implementer's old-vs-new run over
137,257 inputs from `/ \ a C . : space` (127,456 non-Windows-shaped) `bad: 0` (negative control
`bad: 187248`); the Opus re-reviewer's own run over 597,881 inputs (559,954 non-Windows-shaped)
`bad: 0` (negative control `bad: 244,991`); 25/25 focused tests; `npx tsc --noEmit` exit 0.

Note 2026-10-03: the shipped Quick Launch (`AgentLaunchPage`) already splits paths on `[\\/]` itself and does not call `workspaceLabel`; the sidebar, recent folders and the start screen do (`agent-rail-model.ts`, `workspace-picker.tsx`, `board-composer.tsx`, `launcher-fields.tsx`, `last-session-store.ts`).

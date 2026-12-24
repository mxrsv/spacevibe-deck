# Settings Studio integration

Record: Active task plan
Base revision: 154585c

## Requirements reference and delivery scope

Approved in conversation on 2026-10-04: fix the reviewed Settings persistence
and inaccurate descriptions, then integrate the selected B — Studio direction
into Appearance and Agents using existing functionality. Work only in
`/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`, on `main`.
Other settings pages retain their behavior. No host commands, dependency changes,
PTY/layout/coordinator changes, commit, release or deployment are included.
The selected Studio direction authorizes its scoped DL amendments; other dirty
gallery and design-language edits remain untouched.

Acceptance: disjoint window patches preserve both edits, quit flush waits for
pending patches, failures remain visible, Appearance previews real preferences
without launching a PTY, Agents retains all existing commands/model/signal/custom
agent controls, and keyboard/compact layouts remain usable. Owner eye review of
the integrated screen remains required.

## Approach

Remove renderer whole-object writes and rely on the existing saving host patch
command and authoritative broadcast. Track pending patch promises for flush.
Reuse ConfigRow, FontRow, LogoRow, ThemeModeSelector and LaunchProfileEditor.
Appearance gets scoped groups and a read-only live terminal specimen; Agents gets
scoped groups and a visible installed-agent configuration surface. Preserve
theme-conversion confirmation, settings load guards, focus ownership and all
launch contracts. Keep shipping imports independent from the gallery.

## Tasks

- [x] Patch-only persistence and flush regression checks.
  - Existing: src/settings/settings-store.ts and settings-store.test.ts.
  - Verify: targeted Vitest regressions, including load-error and merged-broadcast behavior.
- [x] Studio rendering and accurate descriptions.
  - Existing: src/ui/settings/sections/appearance-section.tsx, agents-section.tsx,
    settings-screen.tsx, settings-categories.ts, theme-mode-selector.tsx.
  - New: scoped settings group/preview and stylesheet modules under the existing
    src/ui/settings/ and src/styles/ domains, imported by shipping components.
  - Verify: targeted settings tests and rendered Chromium interaction checks.
- [x] Update relevant existing docs and scoped DL rules.
  - Existing: docs/DESIGN-LANGUAGE.md, docs/user/settings.md, CHANGELOG.md.
  - Verify resolving relative anchors and preserve prior dirty changes.
- [x] Review the authored diff for correctness, tests and security.
  - Use review-change reviewer contracts; React and TypeScript reviewers cover UI changes.

## Verification evidence

- Red: targeted settings-store regressions fail: expected fontSize 14, observed 13;
  flush saves the store before the patch promise finishes.
- Green: six targeted Vitest files, 102 tests (including 22 store tests).
- TypeScript reviewer ran `tsc --noEmit -p tsconfig.json`: exit 0, no output.
- Prettier check of all authored code files passed; `git diff --check` passed.
- Local Markdown target check of edited docs returned no missing targets.
- Chromium checked Light/Dark at 1600x1100 and compact 480x900: no page errors;
  both compact panels had clientWidth = scrollWidth = 348. Font size, tab position,
  pane/status bar, Codex disclosure, custom-agent add/remove and Escape worked.
- Evidence screenshots: `/tmp/deck-settings-style-review/studio-integrated-dark.png`,
  `studio-integrated-light.png`, `studio-agents-light.png`,
  `studio-appearance-compact.png`, `studio-agents-compact.png`.
- Three read-only reviewers found no new production correctness/security defects.
  Two test coverage findings were fixed and re-reviewed: load-state patch guard,
  multiple pending flushes and rejected saves. gitleaks and semgrep exit 0; semgrep
  partially parsed old generic test mocks, production boundaries parsed fully.
- Full test/build/lint gates and native Electron acceptance were not run.

## Handoff

2026-10-04 (owner asked "commit, push now"): shipped to `origin/main` as `1da4b41`
(patch-only persistence) and `b3f1213` (Studio layout, docs, DL amendments, gallery
review harness), built directly on `origin/main` 8e85e8f with a temporary index so the
primary checkout's dirty tree was not touched. Merged against origin: `CHANGELOG.md`
(new Unreleased section above 2.3.0), `src/styles.css` (one import),
`docs/DESIGN-LANGUAGE.md` (the two Studio amendments plus the ledger row, which now
sits inside the drift table). Every other Studio file was byte-identical between local
HEAD and origin, so the working-tree files were taken whole. No gates were run on the
merged tree; CI on the push is the first run. Owner acceptance (eye review) is still
open, so the DL ledger row stays `building`. The primary checkout still shows these files
as modified because local `main` (154585c, unpushed, another session) is behind origin.

Earlier: implementation was ready for owner eye review in the primary checkout.
Open `http://127.0.0.1:5175/gallery.html?section=launch-profiles` for the integrated
Settings screen (gallery memory only). Production data is untouched by review.
Plan remains active until owner acceptance. Existing gallery changes,
including six style variants authored in another session, must be preserved.
No files are staged and no commit is authorized or created.

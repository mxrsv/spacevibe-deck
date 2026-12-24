# Settings Command shell (slice C1)

Status updated 2026-10-21: **Superseded execution proposal, not an active checklist.**
The Command direction remains selected. The owner chose whole-app shadcn/Base UI migration
with preset `b1a09kDGF`; its wave 3 now owns this implementation in
[the migration plan](2026-10-19-tailwind-strangler-migration.md).
The older Deck-density controls and 18px field treatment below are reference history, not
visual requirements. Do not resume this proposal independently or interpret its unchecked
tasks as a second work queue. It has not been implemented or accepted.

Spec: [settings-theme-overhaul](../specs/2026-10-17-settings-theme-overhaul.md), decision 14 and
the Command fork approval (2026-10-20). Base components: [tailwind strangler
migration](2026-10-19-tailwind-strangler-migration.md) (Switch, row, pill, field done on
`feat/tailwind-step-0`). Reference build: `src/gallery/sections/settings-explore/command/` (about
2,700 lines on in-memory demo data).

Original status (2026-10-20): **Proposed, awaiting owner approval of the approach below.**

## Approach

Command is a new home and search layer over the Settings that exist. It does not rewrite the
pages: an area view keeps rendering the real section components, which already wear the new
controls. What is new is the screen around them.

1. **C1a. Hit model on real data (no UI).** Port `command-hits`, `command-search`,
   `command-sources` and `command-options` to read the real stores: `SETTINGS_REGISTRY` and
   `searchSettings` for settings, the real agent list and launch profiles for agent and
   agent-field hits, the real keybinding table and `shortcutConflicts` for shortcuts, and one
   "open area" hit per `SETTINGS_PAGES`. Pure functions with unit tests; the exploration's
   ranking and the `MIN_FIELD_QUERY` rule carry over. The exploration's `model.ts` stays gallery-only.
2. **C1b. A row for every key.** Command renders a hit as a live row, so a registry key needs a
   standalone row, not JSX buried in a section. Extract one component per key that has a page
   (about 22), reusing `ConfigRow`, `ToggleRow` and the existing value controls; sections then
   call the same components, so there is one definition per setting. Compound editors
   (`customAgents`, `launchProfiles`, `keybindings`) stay as agent and shortcut hits, not rows.
3. **C1c. The shell.** The 18px field with a scope chip, page chips, the Frequent group, the
   Changed scope, per-row reset (S1's `resetSettingsKeys`), the keyboard model of
   `command-keys` (arrows, Enter, Esc, scope backspace) with combobox and listbox roles, the
   narrow layouts, and the settings-file loading, error and save-failure states. It replaces
   `SettingsScreen`'s rail in one commit. `openSettingsAt(page, key)` keeps working: a deep link
   opens that area scope and flashes the row (S2's `settingsTarget`).
4. **C1d. Retire the rail.** Delete `settings-nav`, the category rail CSS and any rule only the rail
   used, rewrite DL §11 (and the DL-4.5 field exception to name the real class), update
   `docs/user/settings.md` and `CHANGELOG.md`.

Each step is its own commit with its own checks. C1a and C1b change no screen. Only C1c changes
what the owner sees, so it needs a gallery specimen built from the real components (not the
demo model) and the owner's eye before it lands.

## Decisions I need

- **Replace, not flag.** C1c replaces the rail rather than shipping both behind a switch. The
  exploration's thesis is replacement and a flag doubles the surface to test. Cost: the owner
  sees Command for the first time in the real app. Mitigation: the C1c specimen and the Electron
  walk come first.
- **Order against T1.** T1 (explicit theme tokens) is independent of this slice. Proposed order:
  C1a, C1b, then T1 in parallel with C1c if two sessions are available, otherwise C1 first.

## Verification

- Policy suites (`scripts/`, `src/styles/`), tests beside each changed file, `tsc`, oxlint.
- C1a: ranking tests against the exploration's cases (copy them as fixtures).
- C1c: the `test-deck-app` walk in Electron with isolated `userData`: open with ⌘,, type, arrow
  and Enter, scope chips, Changed, reset a row, deep link from a toast, Esc and Back; plus the
  loading, error and save-failure states, light and dark, narrow width, keyboard-only pass.
- Not covered by anything yet: IME in the search field (the composition keys of Enter and arrows).

## Progress

- [ ] C1a
- [ ] C1b
- [ ] C1c
- [ ] C1d

## Handoff

None yet. Plan written 2026-10-20; nothing implemented.

/goal Implement slice C1 of docs/plans/2026-10-20-settings-command.md (C1a hit model on real data, C1b a row per registry key, C1c the Command shell replacing the Settings rail, C1d rail retirement) in a worktree off origin/main, one commit per step, each passing scripts/check-changed.sh plus the scripts/ and src/styles/ suites; stop before C1c for the owner's eye on a gallery specimen built from the real components, and finish with the test-deck-app Electron walk of open, type, arrow and Enter, scope chips, Changed, row reset, deep link, Esc and Back.

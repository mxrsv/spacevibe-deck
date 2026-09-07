# Changelog

User-facing release notes. The release workflow's `promote` job publishes the
`## <version>` section matching a stable tag verbatim (under the fixed
platform-limitations header), so each section is written for users, reviewed in
the release PR, and frozen at the tag — never an auto-generated commit list.

## 1.1.0

This update makes starting new work more deliberate and improves terminal
startup on Windows.

### Highlights

- ⚡ **Faster Windows terminal startup.** Deck no longer starts a PowerShell/WMI
  process census in front of a new shell, split or docked pane. Background
  inspection stays paused through shell startup and resumes on its normal
  interval after the prompt is ready.
- 📝 **Markdown opens rendered.** Markdown files now open as formatted
  documents; ⌘⇧V switches between the rendered view and source.
- 🎯 **A clearer agent rail.** The rail keeps each row paired with its own
  session, groups each checkout into a card without losing shell tabs, marks
  the pane holding the keyboard, and lets you reorder or close project groups.
- ➕ **One `+` per checkout, and it always asks which agent.** Every checkout
  card carries exactly one create control — the `+` on its strip, or its
  `New agent` row when the card is open — and pressing it lists the agents you
  can run there instead of silently opening a shell. The project header's `+`
  and the tab strip's `+` are gone; `⌘T` (`Ctrl+Shift+T`) opens the same list
  for the checkout you are working in, names that checkout at the top, and
  ends with `Open another project…`. A plain shell is `New split here`.
- 🧹 **The sidebar banner is gone.** The decorative artwork at the foot of the
  sidebar and its Appearance setting have been removed. The sidebar's action
  footer now closes the column, and any banner image you had chosen is no
  longer read.
- 📁 **The file explorer names its folder, and that row acts.** The tree now
  shows the folder it is rooted at as its first row, carrying New File, New
  Folder, Refresh and Collapse All. A new file or folder is created in the
  focused directory, falling back to the workspace root.
- 📊 **Usage analytics are on by default.** Deck reports limited daily usage
  counts — never code, paths, prompts or agent output. Turn it off at any time
  in Settings → Privacy.
- 🔍 **The rail asks the agents instead of guessing, and says when it guessed.**
  A Claude pane's session and its "waiting for permission" now come from
  Claude's own session list and from hooks Deck installs for that pane alone
  (never in your `~/.claude`); an opencode pane reports busy, idle, errors and
  permission prompts from its own server; Codex rings its notification whether
  or not the pane is focused. A mark Deck only inferred from output timing is
  drawn hollow, an agent whose process ended shows a small square instead of
  reading as a finished run, and Cursor panes finally count as agents. Each
  adapter can be switched off per agent under Settings → Agents.

### Upgrading

- The Windows installer remains unsigned, and Windows runtime behaviour still
  requires owner verification before this release is promoted.
- Intel Macs are not served by this build (Apple Silicon only).

## 1.0.0

**SpaceVibe Deck 1.0 is here.** The terminal built for running many AI agents
at once — now stable, self-updating, on macOS (Apple Silicon) and Windows
(x64).

One window, every agent. Claude Code, Codex, Gemini, opencode, cursor-agent or
any CLI you throw at it — each in its own pane, each in its own worktree, all
visible at a glance.

### Highlights

- 🧠 **See your agents think.** The agent rail shows every pane's live state —
  working, asking, failed — and for Claude Code, Codex and opencode, the
  agent's own latest words. You always know who needs you next.
- ⚡ **An agent in one keystroke.** ⌘T opens the quick picker: pick an agent,
  pick a worktree, it's running. Split panes, drag an agent onto any pane to
  dock it, jump anywhere by number.
- 🔁 **Close Deck, not your conversations.** Relaunching reopens your tabs and
  resumes your agents' sessions — exact for Claude Code, Codex and opencode,
  best-effort for the rest.
- 📁 **The whole project on one stage.** File explorer with a real editor, a
  browser tab beside your terminals, and ⌘+click on any path an agent prints
  jumps straight to that file and line.
- 📊 **Know what you burn.** The token-usage dashboard reads your agents' own
  local session logs. No accounts, no telemetry — nothing ever leaves your
  machine.
- 🌗 **Light and Dark, one switch.** On dark, the terminal is the deepest
  surface in the window — your work sits below the chrome, where it belongs.
- 🚀 **It keeps itself current.** Auto-update ships with 1.0: Deck tells you
  when a release is out, and you choose when to download, install and
  relaunch.

### Upgrading

- Windows preview installs (`Deck Electron`) are a separate app: this release
  installs as `SpaceVibe Deck` alongside it with fresh settings. Uninstall the
  preview manually after moving over.
- Tauri-era installs of SpaceVibe Deck do not migrate settings or workspaces;
  this is a clean install by design.

## Chưa khớp thực tế

_(reality-drift ledger — heading text mandated by the global docs convention.
Only `## <version>` sections are published as release notes, so this one never
reaches a user.)_

Empty: each version section above is frozen at its tag and describes what that
release shipped.
